import fs from 'node:fs';
import path from 'node:path';

export type AeoIssueSeverity = 'critical' | 'high' | 'medium' | 'info';

export interface AeoIssue {
  code: string;
  severity: AeoIssueSeverity;
  message: string;
  recommendation: string;
}

export interface AeoCheckDetail {
  id: string;
  label: string;
  passed: boolean;
  score: number;
  max_score: number;
  detail: string;
}

export interface AeoFaqItem {
  question: string;
  answer: string;
  word_count: number;
}

export interface AuditAeoReadinessInput {
  html?: string;
  file_path?: string;
  max_snippet_check?: boolean;
  suggest_faq_schema?: boolean;
}

export interface AuditAeoReadinessResult {
  score: number;
  grade: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  source: 'html' | 'file_path';
  visible_chars_no_js: number;
  first_paragraph_words: number;
  headings: {
    h1_count: number;
    h2_count: number;
    h3_count: number;
    hierarchy_skips: string[];
  };
  tables_3x3_count: number;
  orphan_entity_warnings: string[];
  faq_schema: {
    blocks_found: number;
    questions_count: number;
    duplicate_blocks: boolean;
  };
  checks: AeoCheckDetail[];
  issues: AeoIssue[];
  suggested_faq_schema?: Record<string, unknown>;
}

const ORPHAN_START_RE = /^(?:este|esta|estos|estas|eso|esa|esos|esas|ello|dicho|dicha|como\s+vimos|como\s+se\s+indic[oó]|this|these|that|those|it|as\s+mentioned)\b/i;
const QUESTION_HEADING_RE = /(?:^¿.+\?$|^(?:what|how|why|when|where|which|who|can|does|is|are)\b.+\?$|^(?:qu[eé]|c[oó]mo|por\s+qu[eé]|cu[aá]ndo|d[oó]nde|cu[aá]l|qui[eé]n)\b)/i;

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function stripTags(html: string): string {
  return decodeBasicEntities(
    html
      .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

function gradeFromScore(score: number): 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' {
  if (score >= 85) return 'EXCELLENT';
  if (score >= 70) return 'GOOD';
  if (score >= 50) return 'FAIR';
  return 'POOR';
}

function countJsonLdFaq(html: string): { blocks: number; questions: number; duplicate: boolean } {
  const scriptRe = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let blocks = 0;
  let questions = 0;
  let m: RegExpExecArray | null;

  while ((m = scriptRe.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(m[1].trim()) as Record<string, unknown>;
      const nodes: Array<Record<string, unknown>> = Array.isArray(parsed['@graph'])
        ? (parsed['@graph'] as Array<Record<string, unknown>>)
        : [parsed];
      for (const node of nodes) {
        const typeVal = node['@type'];
        const isFaq = typeVal === 'FAQPage' || (Array.isArray(typeVal) && typeVal.includes('FAQPage'));
        if (isFaq) {
          blocks++;
          const mainEntity = node['mainEntity'];
          if (Array.isArray(mainEntity)) {
            questions += mainEntity.length;
          } else if (mainEntity && typeof mainEntity === 'object') {
            questions += 1;
          }
        }
      }
    } catch {
      // Invalid JSON-LD is reported by the scanner/auditor tools
    }
  }

  return { blocks, questions, duplicate: blocks > 1 };
}

function extractHeadings(html: string): Array<{ level: number; text: string; index: number; endIndex: number }> {
  const cleanHtml = html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, (match) => ' '.repeat(match.length));
  const headingRe = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
  const out: Array<{ level: number; text: string; index: number; endIndex: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = headingRe.exec(cleanHtml)) !== null) {
    const level = Number(m[1]);
    const text = stripTags(m[2]);
    if (text) {
      out.push({
        level,
        text,
        index: m.index,
        endIndex: m.index + m[0].length,
      });
    }
  }
  return out;
}

function countAtomicTables(html: string): number {
  const tableRe = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
  let count = 0;
  let m: RegExpExecArray | null;
  while ((m = tableRe.exec(html)) !== null) {
    const inner = m[1];
    const rowRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let rows = 0;
    let maxCols = 0;
    let rm: RegExpExecArray | null;
    while ((rm = rowRe.exec(inner)) !== null) {
      rows++;
      const cols = (rm[1].match(/<(?:td|th)\b/gi) || []).length;
      if (cols > maxCols) maxCols = cols;
    }
    if (rows >= 3 && maxCols >= 3) {
      count++;
    }
  }
  return count;
}

function extractFirstParagraphAfter(html: string, startIndex: number): string {
  const slice = html.slice(startIndex, startIndex + 2500);
  const pMatch = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(slice);
  if (!pMatch) return '';
  return stripTags(pMatch[1]);
}

function detectSnippetBlocking(html: string): { hasNosnippet: boolean; hasRestrictiveMaxSnippet: boolean } {
  const metaRobotsRe = /<meta\b[^>]*name=["'](?:robots|googlebot)["'][^>]*>/gi;
  let hasNosnippet = false;
  let hasRestrictiveMaxSnippet = false;
  let m: RegExpExecArray | null;
  while ((m = metaRobotsRe.exec(html)) !== null) {
    const tag = m[0];
    if (/nosnippet/i.test(tag) && !/max-snippet\s*:\s*-1/i.test(tag)) {
      hasNosnippet = true;
    }
    const maxMatch = /max-snippet\s*:\s*(\d+)/i.exec(tag);
    if (maxMatch && Number(maxMatch[1]) >= 0 && Number(maxMatch[1]) < 120) {
      hasRestrictiveMaxSnippet = true;
    }
  }
  if (/data-nosnippet/i.test(html)) {
    hasNosnippet = true;
  }
  return { hasNosnippet, hasRestrictiveMaxSnippet };
}

export function auditAeoReadiness(input: AuditAeoReadinessInput): AuditAeoReadinessResult {
  let rawHtml = '';
  let source: 'html' | 'file_path' = 'html';

  if (typeof input.html === 'string' && input.html.trim().length > 0) {
    rawHtml = input.html;
    source = 'html';
  } else if (typeof input.file_path === 'string' && input.file_path.trim().length > 0) {
    const resolved = path.resolve(input.file_path);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      throw new Error(`No existe el archivo HTML local: ${resolved}`);
    }
    rawHtml = fs.readFileSync(resolved, 'utf-8');
    source = 'file_path';
  } else {
    throw new Error('Debes proporcionar "html" o "file_path" para ejecutar audit_aeo_readiness.');
  }

  const maxSnippetCheck = input.max_snippet_check !== false;
  const suggestFaq = input.suggest_faq_schema === true;

  // Include <noscript> content in non-JS text extraction (valid W3C fallback for non-JS clients)
  const rawWithoutScripts = rawHtml
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const visibleText = decodeBasicEntities(rawWithoutScripts.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
  const visibleChars = visibleText.length;

  const headings = extractHeadings(rawHtml);
  const h1Count = headings.filter((h) => h.level === 1).length;
  const h2Count = headings.filter((h) => h.level === 2).length;
  const h3Count = headings.filter((h) => h.level === 3).length;

  const hierarchySkips: string[] = [];
  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1].level;
    const curr = headings[i].level;
    if (curr > prev + 1) {
      hierarchySkips.push(`H${prev} -> H${curr} ("${headings[i].text.slice(0, 48)}")`);
    }
  }

  const firstH1 = headings.find((h) => h.level === 1);
  const firstParagraph = firstH1
    ? extractFirstParagraphAfter(rawHtml, firstH1.endIndex)
    : (() => {
        const pm = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(rawHtml);
        return pm ? stripTags(pm[1]) : '';
      })();
  const firstParagraphWords = countWords(firstParagraph);

  const tables3x3Count = countAtomicTables(rawHtml);

  const orphanEntityWarnings: string[] = [];
  const faqCandidates: AeoFaqItem[] = [];

  for (const h of headings) {
    if (h.level === 2 || h.level === 3) {
      const pText = extractFirstParagraphAfter(rawHtml, h.endIndex);
      if (pText && ORPHAN_START_RE.test(pText)) {
        orphanEntityWarnings.push(`"${h.text.slice(0, 50)}" -> "${pText.slice(0, 60)}..."`);
      }
      if (QUESTION_HEADING_RE.test(h.text) && pText) {
        const wc = countWords(pText);
        if (wc >= 10) {
          faqCandidates.push({
            question: h.text,
            answer: pText,
            word_count: wc,
          });
        }
      }
    }
  }

  const faqSchema = countJsonLdFaq(rawHtml);
  const snippetFlags = detectSnippetBlocking(rawHtml);

  const checks: AeoCheckDetail[] = [];
  const issues: AeoIssue[] = [];

  // 1. Visible text without JS (20 pts)
  const csrPassed = visibleChars >= 500;
  checks.push({
    id: 'no_js_content',
    label: 'Contenido visible sin JavaScript (>= 500 chars)',
    passed: csrPassed,
    score: csrPassed ? 20 : visibleChars >= 250 ? 10 : 0,
    max_score: 20,
    detail: `${visibleChars} caracteres visibles sin ejecutar JS.`,
  });
  if (!csrPassed) {
    issues.push({
      code: 'AEO_CSR_THIN_HTML',
      severity: visibleChars < 250 ? 'critical' : 'high',
      message: `Solo se detectaron ${visibleChars} caracteres visibles sin JavaScript.`,
      recommendation: 'Sirve el contenido principal en HTML SSR/SSG (o añade un bloque <noscript> semántico fiel para clientes sin JS).',
    });
  }

  // 2. Answer-first opening paragraph (20 pts)
  const answerFirstIdeal = firstParagraphWords >= 35 && firstParagraphWords <= 75;
  const answerFirstPartial = firstParagraphWords >= 20 && firstParagraphWords <= 100;
  checks.push({
    id: 'answer_first_intro',
    label: 'Párrafo de respuesta directa (answer-first 35–75 palabras)',
    passed: answerFirstIdeal,
    score: answerFirstIdeal ? 20 : answerFirstPartial ? 12 : 0,
    max_score: 20,
    detail: firstParagraphWords > 0
      ? `Primer párrafo: ${firstParagraphWords} palabras.`
      : 'No se encontró un párrafo <p> tras el H1.',
  });
  if (!answerFirstIdeal) {
    issues.push({
      code: 'AEO_ANSWER_FIRST',
      severity: firstParagraphWords === 0 ? 'high' : 'medium',
      message: firstParagraphWords === 0
        ? 'Falta un párrafo definicional tras el H1.'
        : `El primer párrafo tiene ${firstParagraphWords} palabras (óptimo AEO: 35–75).`,
      recommendation: 'Abre con una definición directa ("X es Y que hace Z") de 40–60 palabras en el primer 30 % del documento.',
    });
  }

  // 3. Heading hierarchy H1 -> H2 -> H3 (15 pts)
  const hierarchyPassed = h1Count === 1 && hierarchySkips.length === 0;
  const hierarchyScore =
    (h1Count === 1 ? 8 : h1Count > 1 ? 4 : 0) +
    (hierarchySkips.length === 0 ? 7 : Math.max(0, 7 - hierarchySkips.length * 3));
  checks.push({
    id: 'heading_hierarchy',
    label: 'Jerarquía limpia H1 → H2 → H3',
    passed: hierarchyPassed,
    score: hierarchyScore,
    max_score: 15,
    detail: `H1=${h1Count}, H2=${h2Count}, H3=${h3Count}, saltos=${hierarchySkips.length}.`,
  });
  if (h1Count === 0) {
    issues.push({
      code: 'AEO_MISSING_H1',
      severity: 'high',
      message: 'El documento no contiene ningún encabezado <h1>.',
      recommendation: 'Incluye exactamente un <h1> descriptivo con la entidad o tema principal.',
    });
  } else if (h1Count > 1) {
    issues.push({
      code: 'AEO_MULTIPLE_H1',
      severity: 'medium',
      message: `Se detectaron ${h1Count} encabezados <h1>.`,
      recommendation: 'Mantén un único <h1> principal y usa <h2>/<h3> para secciones subordinadas.',
    });
  }
  if (hierarchySkips.length > 0) {
    issues.push({
      code: 'AEO_HEADING_SKIP',
      severity: 'medium',
      message: `Saltos de jerarquía detectados: ${hierarchySkips.slice(0, 3).join('; ')}.`,
      recommendation: 'Evita saltar de H1 a H3 o de H2 a H4 para mejorar el chunking RAG y la extracción AEO.',
    });
  }

  // 4. Atomic comparison table >= 3x3 (10 pts)
  const tablePassed = tables3x3Count >= 1;
  checks.push({
    id: 'atomic_tables',
    label: 'Tablas comparativas atómicas (≥ 3×3)',
    passed: tablePassed,
    score: tablePassed ? 10 : 0,
    max_score: 10,
    detail: `${tables3x3Count} tabla(s) de al menos 3 columnas y 3 filas detectada(s).`,
  });
  if (!tablePassed) {
    issues.push({
      code: 'AEO_NO_COMPARISON_TABLE',
      severity: 'info',
      message: 'No se detectaron tablas comparativas atómicas (≥ 3×3).',
      recommendation: 'Añade una tabla compacta con datos concretos (valores, specs, comparativas) para facilitar la extracción por celdas.',
    });
  }

  // 5. Snippet eligibility (max-snippet / nosnippet) (15 pts)
  const snippetPassed = !maxSnippetCheck || (!snippetFlags.hasNosnippet && !snippetFlags.hasRestrictiveMaxSnippet);
  checks.push({
    id: 'snippet_eligibility',
    label: 'Elegibilidad de snippet (sin nosnippet restrictivo)',
    passed: snippetPassed,
    score: snippetPassed ? 15 : 0,
    max_score: 15,
    detail: snippetPassed
      ? 'No se detectaron directivas nosnippet ni max-snippet restrictivo.'
      : `nosnippet=${snippetFlags.hasNosnippet}, max_snippet_restrictivo=${snippetFlags.hasRestrictiveMaxSnippet}.`,
  });
  if (!snippetPassed) {
    issues.push({
      code: 'AEO_SNIPPET_BLOCKED',
      severity: 'critical',
      message: 'El HTML contiene nosnippet, data-nosnippet o un max-snippet < 120.',
      recommendation: 'Usa max-snippet:-1 en meta robots y retira nosnippet de los bloques clave si quieres citación en AI Overviews y AEO.',
    });
  }

  // 6. Orphan entities check (10 pts)
  const orphanPassed = orphanEntityWarnings.length === 0;
  checks.push({
    id: 'no_orphan_entities',
    label: 'Bloques autocontenidos (sin entidades huérfanas)',
    passed: orphanPassed,
    score: orphanPassed ? 10 : Math.max(0, 10 - orphanEntityWarnings.length * 4),
    max_score: 10,
    detail: orphanPassed
      ? 'Ningún bloque H2/H3 arranca con pronombres ambiguos.'
      : `${orphanEntityWarnings.length} posible(s) entidad(es) huérfana(s).`,
  });
  if (!orphanPassed) {
    issues.push({
      code: 'AEO_ORPHAN_ENTITIES',
      severity: 'medium',
      message: `Bloques que arrancan con referencia ambigua: ${orphanEntityWarnings.slice(0, 3).join('; ')}.`,
      recommendation: 'Nombra explícitamente el producto, concepto o entidad al inicio de cada sección bajo H2/H3.',
    });
  }

  // 7. FAQPage JSON-LD cleanliness (10 pts)
  const faqClean = !faqSchema.duplicate && (faqSchema.blocks === 0 || faqSchema.questions > 0);
  const faqScore = faqSchema.duplicate ? 0 : faqSchema.blocks === 1 && faqSchema.questions > 0 ? 10 : 5;
  checks.push({
    id: 'faq_schema_integrity',
    label: 'Integridad de FAQPage JSON-LD (único bloque mainEntity)',
    passed: faqSchema.blocks === 1 && faqSchema.questions > 0,
    score: faqScore,
    max_score: 10,
    detail:
      faqSchema.blocks === 0
        ? `Sin FAQPage JSON-LD (${faqCandidates.length} heading(s) en formato pregunta detectados).`
        : `${faqSchema.blocks} bloque(s) FAQPage, ${faqSchema.questions} pregunta(s).`,
  });
  if (faqSchema.duplicate) {
    issues.push({
      code: 'AEO_DUPLICATE_FAQ_SCHEMA',
      severity: 'high',
      message: `Se encontraron ${faqSchema.blocks} bloques FAQPage duplicados.`,
      recommendation: 'Consolida todas las preguntas en un único nodo FAQPage con un solo array mainEntity.',
    });
  } else if (faqSchema.blocks === 0 && faqCandidates.length > 0) {
    issues.push({
      code: 'AEO_FAQ_SCHEMA_OPPORTUNITY',
      severity: 'info',
      message: `Hay ${faqCandidates.length} encabezado(s) en formato pregunta sin FAQPage JSON-LD.`,
      recommendation: 'Opcionalmente añade un único bloque FAQPage alineado textualmente con esos encabezados visibles (30–80 palabras).',
    });
  }

  const totalScore = Math.max(
    0,
    Math.min(
      100,
      checks.reduce((acc, c) => acc + c.score, 0)
    )
  );

  const result: AuditAeoReadinessResult = {
    score: totalScore,
    grade: gradeFromScore(totalScore),
    source,
    visible_chars_no_js: visibleChars,
    first_paragraph_words: firstParagraphWords,
    headings: {
      h1_count: h1Count,
      h2_count: h2Count,
      h3_count: h3Count,
      hierarchy_skips: hierarchySkips,
    },
    tables_3x3_count: tables3x3Count,
    orphan_entity_warnings: orphanEntityWarnings,
    faq_schema: {
      blocks_found: faqSchema.blocks,
      questions_count: faqSchema.questions,
      duplicate_blocks: faqSchema.duplicate,
    },
    checks,
    issues,
  };

  if (suggestFaq) {
    const items = faqCandidates.length > 0 ? faqCandidates : [];
    result.suggested_faq_schema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: items.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    };
  }

  return result;
}
