import fs from 'node:fs';
import path from 'node:path';
import { checkRobotsMatrix, type CheckRobotsMatrixResult } from './robots.js';

export type SupportedStack =
  | 'github_pages'
  | 'astro'
  | 'nextjs'
  | 'vercel'
  | 'netlify'
  | 'nginx'
  | 'caddy'
  | 'wordpress'
  | 'shopify'
  | 'static_html';

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface ScanIssue {
  id: string;
  severity: IssueSeverity;
  file: string;
  message: string;
  fix: string;
}

export interface ArtifactScoreDetail {
  present: boolean;
  valid: boolean;
  path: string | null;
  weight: number;
  earned: number;
  details: string;
}

export interface ScanLocalRepoInput {
  repo_path: string;
}

export interface ScanLocalRepoResult {
  repo_path: string;
  detected_stacks: SupportedStack[];
  public_root_candidates: string[];
  score: number;
  status: 'PASS' | 'WARN' | 'FAIL';
  critical_issues: number;
  high_issues: number;
  artifacts: {
    robots_txt: ArtifactScoreDetail;
    sitemap_xml: ArtifactScoreDetail;
    llms_txt: ArtifactScoreDetail;
    llms_full_txt: ArtifactScoreDetail;
    agent_json: ArtifactScoreDetail;
    github_pages_wellknown_visibility: ArtifactScoreDetail;
    html_metadata: ArtifactScoreDetail & {
      canonical: boolean;
      json_ld_valid: boolean;
      og_image: boolean;
      alternate_llms: boolean;
      visible_text_chars: number;
    };
  };
  robots_summary: CheckRobotsMatrixResult | null;
  issues: ScanIssue[];
  privacy_guarantee: '100% local (0 bytes out)';
}

function isInsideRoot(realRoot: string, candidatePath: string): boolean {
  try {
    const lstat = fs.lstatSync(candidatePath);
    const realTarget = lstat.isSymbolicLink()
      ? fs.realpathSync(candidatePath)
      : fs.realpathSync(candidatePath);
    return realTarget === realRoot || realTarget.startsWith(realRoot + path.sep);
  } catch {
    return false;
  }
}

function isDirSafe(realRoot: string, relPath: string): boolean {
  const full = path.join(realRoot, relPath);
  if (!fs.existsSync(full) || !isInsideRoot(realRoot, full)) return false;
  try {
    return fs.statSync(full).isDirectory();
  } catch {
    return false;
  }
}

function isFileSafe(realRoot: string, relPath: string): boolean {
  const full = path.join(realRoot, relPath);
  if (!fs.existsSync(full) || !isInsideRoot(realRoot, full)) return false;
  try {
    return fs.statSync(full).isFile();
  } catch {
    return false;
  }
}

function readFileSafe(realRoot: string, relPath: string): string | null {
  const full = path.join(realRoot, relPath);
  if (!isFileSafe(realRoot, relPath)) return null;
  try {
    return fs.readFileSync(full, 'utf-8');
  } catch {
    return null;
  }
}

function listDirSafe(realRoot: string, relDir = '.'): string[] {
  const full = path.join(realRoot, relDir);
  if (!isDirSafe(realRoot, relDir)) return [];
  try {
    return fs.readdirSync(full).filter((entry) => isInsideRoot(realRoot, path.join(full, entry)));
  } catch {
    return [];
  }
}

function findFirstExistingFile(realRoot: string, candidates: string[]): string | null {
  for (const rel of candidates) {
    if (isFileSafe(realRoot, rel)) return rel;
  }
  return null;
}

function parseAttributes(tagStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(tagStr)) !== null) {
    const key = match[1].toLowerCase();
    const val = (match[2] ?? match[3] ?? match[4] ?? '').trim();
    attrs[key] = val;
  }
  return attrs;
}

function extractVisibleTextLength(html: string): number {
  const withoutBlocks = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const stripped = withoutBlocks.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return stripped.length;
}

function inspectHtmlOrLayout(content: string, isTemplatedLayout: boolean) {
  let canonical = false;
  let alternateLlms = false;
  let ogImage = false;
  let jsonLdValid = false;

  const linkTags = content.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const attrs = parseAttributes(tag);
    const rel = (attrs['rel'] ?? '').toLowerCase().split(/\s+/);
    const href = attrs['href'] ?? '';
    const type = (attrs['type'] ?? '').toLowerCase();
    if (rel.includes('canonical') && href.length > 0) {
      canonical = true;
    }
    if (
      rel.includes('alternate') &&
      (type.includes('text/plain') || type.includes('text/markdown') || /llms(?:-full)?\.txt/i.test(href))
    ) {
      alternateLlms = true;
    }
  }

  const metaTags = content.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const attrs = parseAttributes(tag);
    const prop = (attrs['property'] ?? '').toLowerCase();
    const name = (attrs['name'] ?? '').toLowerCase();
    const contentAttr = attrs['content'] ?? '';
    if ((prop === 'og:image' || name === 'og:image') && contentAttr.length > 0) {
      ogImage = true;
    }
  }

  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let scriptMatch: RegExpExecArray | null;
  while ((scriptMatch = scriptRegex.exec(content)) !== null) {
    const attrs = parseAttributes(`<script ${scriptMatch[1]}>`);
    const type = (attrs['type'] ?? '').toLowerCase();
    if (type !== 'application/ld+json') continue;
    const body = scriptMatch[2].trim();
    if (!body) continue;
    try {
      const parsed = JSON.parse(body);
      if (parsed && typeof parsed === 'object') {
        jsonLdValid = true;
      }
    } catch {
      if (isTemplatedLayout && (/\{\{[\s\S]*\}\}/.test(body) || /\{[\s\S]*\}/.test(body))) {
        jsonLdValid = /@context/.test(body) && /@type|@graph/.test(body);
      }
    }
  }

  const visibleTextChars = extractVisibleTextLength(content);

  return {
    canonical,
    alternateLlms,
    ogImage,
    jsonLdValid,
    visibleTextChars,
  };
}

function yamlHasWellKnownInclude(configContent: string): boolean {
  const withoutComments = configContent
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, ''))
    .join('\n');

  // Inline array: include: [".well-known", ...]
  const inlineMatch = withoutComments.match(/^\s*include\s*:\s*\[([^\]]*)\]/m);
  if (inlineMatch?.[1] && /["']?\.well-known["']?/.test(inlineMatch[1])) {
    return true;
  }

  // Block list:
  // include:
  //   - ".well-known"
  const lines = withoutComments.split('\n');
  let inIncludeBlock = false;
  for (const line of lines) {
    if (/^\s*include\s*:\s*$/.test(line)) {
      inIncludeBlock = true;
      continue;
    }
    if (inIncludeBlock) {
      if (/^\s*-\s*["']?\.well-known["']?\s*$/.test(line)) {
        return true;
      }
      if (/^\S/.test(line) && line.trim().length > 0) {
        inIncludeBlock = false;
      }
    }
  }

  return false;
}

function yamlHasExcludeEntries(configContent: string): boolean {
  const withoutComments = configContent
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, ''))
    .join('\n');
  return /^\s*exclude\s*:/m.test(withoutComments);
}

function detectStacks(realRoot: string): SupportedStack[] {
  const stacks: SupportedStack[] = [];
  const rootFiles = listDirSafe(realRoot, '.');
  const pkgRaw = readFileSafe(realRoot, 'package.json');
  let pkgDeps: Record<string, unknown> = {};
  if (pkgRaw) {
    try {
      const parsed = JSON.parse(pkgRaw) as {
        dependencies?: Record<string, unknown>;
        devDependencies?: Record<string, unknown>;
      };
      pkgDeps = { ...(parsed.dependencies ?? {}), ...(parsed.devDependencies ?? {}) };
    } catch {
      // ignore malformed package.json during stack detection
    }
  }

  // 1. github_pages
  const workflowFiles = listDirSafe(realRoot, '.github/workflows');
  const hasPagesWorkflow = workflowFiles.some((f) => /pages/i.test(f));
  if (
    isFileSafe(realRoot, 'CNAME') ||
    isFileSafe(realRoot, '_config.yml') ||
    isFileSafe(realRoot, '.nojekyll') ||
    hasPagesWorkflow
  ) {
    stacks.push('github_pages');
  }

  // 2. astro
  if (
    rootFiles.some((f) => /^astro\.config\.(mjs|ts|js|cjs)$/i.test(f)) ||
    Object.prototype.hasOwnProperty.call(pkgDeps, 'astro')
  ) {
    stacks.push('astro');
  }

  // 3. nextjs
  if (
    rootFiles.some((f) => /^next\.config\.(mjs|ts|js|cjs)$/i.test(f)) ||
    Object.prototype.hasOwnProperty.call(pkgDeps, 'next')
  ) {
    stacks.push('nextjs');
  }

  // 4. vercel
  if (isFileSafe(realRoot, 'vercel.json') || isDirSafe(realRoot, '.vercel')) {
    stacks.push('vercel');
  }

  // 5. netlify
  if (
    isFileSafe(realRoot, 'netlify.toml') ||
    isFileSafe(realRoot, '_headers') ||
    isFileSafe(realRoot, '_redirects') ||
    isFileSafe(realRoot, 'public/_headers') ||
    isFileSafe(realRoot, 'public/_redirects')
  ) {
    stacks.push('netlify');
  }

  // 6. nginx
  const confDFiles = listDirSafe(realRoot, 'conf.d');
  const sitesAvailFiles = listDirSafe(realRoot, 'sites-available');
  const dockerfile = readFileSafe(realRoot, 'Dockerfile') ?? '';
  if (
    isFileSafe(realRoot, 'nginx.conf') ||
    rootFiles.some((f) => /\.nginx\.conf$/i.test(f)) ||
    confDFiles.some((f) => /\.conf$/i.test(f)) ||
    sitesAvailFiles.length > 0 ||
    /\bnginx\b/i.test(dockerfile)
  ) {
    stacks.push('nginx');
  }

  // 7. caddy
  if (
    isFileSafe(realRoot, 'Caddyfile') ||
    rootFiles.some((f) => /\.caddy$/i.test(f))
  ) {
    stacks.push('caddy');
  }

  // 8. wordpress
  const styleCss = readFileSafe(realRoot, 'style.css') ?? '';
  if (
    isFileSafe(realRoot, 'wp-config.php') ||
    isDirSafe(realRoot, 'wp-content') ||
    isDirSafe(realRoot, 'wp-includes') ||
    /Theme Name\s*:/i.test(styleCss)
  ) {
    stacks.push('wordpress');
  }

  // 9. shopify
  if (
    isFileSafe(realRoot, 'templates/robots.txt.liquid') ||
    isFileSafe(realRoot, 'layout/theme.liquid') ||
    isFileSafe(realRoot, 'shopify.app.toml') ||
    isFileSafe(realRoot, 'shopify.theme.toml') ||
    (isDirSafe(realRoot, 'sections') && isFileSafe(realRoot, 'config/settings_schema.json'))
  ) {
    stacks.push('shopify');
  }

  // Fallback static_html if index.html exists without a JS/PHP/Liquid framework
  const hasFramework = stacks.some((s) =>
    ['astro', 'nextjs', 'wordpress', 'shopify'].includes(s)
  );
  if (
    !hasFramework &&
    stacks.length === 0 &&
    (isFileSafe(realRoot, 'index.html') || isFileSafe(realRoot, 'public/index.html'))
  ) {
    stacks.push('static_html');
  }

  return stacks;
}

export function scanLocalRepo(input: ScanLocalRepoInput): ScanLocalRepoResult {
  const resolved = path.resolve(input.repo_path);
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
    throw new Error(`La ruta del repositorio no existe o no es un directorio válido: ${resolved}`);
  }

  const realRoot = fs.realpathSync(resolved);
  const detectedStacks = detectStacks(realRoot);
  const hasPublicDir = isDirSafe(realRoot, 'public');
  const publicRootCandidates = hasPublicDir ? ['public', '.'] : ['.'];
  const issues: ScanIssue[] = [];

  // Helper to resolve public/ first, then root .
  const resolvePublicFile = (relPath: string): string | null =>
    findFirstExistingFile(realRoot, [path.posix.join('public', relPath), relPath]);

  // 1. robots.txt (16 pts)
  let robotsPath = resolvePublicFile('robots.txt');
  let robotsContent = robotsPath ? readFileSafe(realRoot, robotsPath) : null;
  let robotsSummary: CheckRobotsMatrixResult | null = null;
  let robotsEarned = 0;
  let robotsValid = false;
  let robotsDetails = 'No se encontró robots.txt.';

  if (!robotsPath && detectedStacks.includes('shopify')) {
    const liquidRobots = findFirstExistingFile(realRoot, ['templates/robots.txt.liquid']);
    if (liquidRobots) {
      robotsPath = liquidRobots;
      robotsContent = readFileSafe(realRoot, liquidRobots);
    }
  }

  if (!robotsPath && detectedStacks.includes('wordpress')) {
    const wpFiles = [
      'wp-content/mu-plugins/ai-discovery.php',
      'functions.php',
      ...listDirSafe(realRoot, 'wp-content/mu-plugins').map((f) =>
        path.posix.join('wp-content/mu-plugins', f)
      ),
    ];
    for (const wpFile of wpFiles) {
      const php = readFileSafe(realRoot, wpFile);
      if (php && /robots_txt/.test(php)) {
        robotsPath = wpFile;
        robotsContent = php;
        break;
      }
    }
  }

  if (robotsPath && robotsContent && robotsContent.trim().length > 0) {
    if (robotsPath.endsWith('.liquid') || robotsPath.endsWith('.php')) {
      robotsValid = true;
      robotsEarned = 16;
      robotsDetails = `Reglas dinámicas detectadas en ${robotsPath}.`;
    } else {
      robotsSummary = checkRobotsMatrix({ robots_txt: robotsContent, target_path: '/' });
      const coreSearchFetch = ['OAI-SearchBot', 'ChatGPT-User', 'Claude-User', 'PerplexityBot'];
      const blockedCore = robotsSummary.bots.filter(
        (b) => coreSearchFetch.includes(b.user_agent) && !b.allowed
      );
      if (blockedCore.length === 0) {
        robotsValid = true;
        robotsEarned = 16;
        robotsDetails = `robots.txt válido (${robotsSummary.allowed_count}/14 bots permitidos, estrategia ${robotsSummary.strategy_detected}).`;
      } else {
        robotsValid = false;
        robotsEarned = 10;
        const blockedNames = blockedCore.map((b) => b.user_agent).join(', ');
        robotsDetails = `robots.txt bloquea bots clave de búsqueda/fetch (${blockedNames}).`;
        issues.push({
          id: 'robots_blocks_search_or_fetch_bots',
          severity: 'high',
          file: robotsPath,
          message: `robots.txt bloquea bots críticos de búsqueda y citas bajo demanda: ${blockedNames}.`,
          fix: `Añade "Allow: /" explícito para ${blockedNames} en ${robotsPath}.`,
        });
      }
    }
  } else {
    issues.push({
      id: 'missing_robots_txt',
      severity: 'high',
      file: hasPublicDir ? 'public/robots.txt' : 'robots.txt',
      message: 'Falta robots.txt (o está vacío) en la raíz pública del repositorio.',
      fix: 'Crea robots.txt con directivas explícitas Allow: / para búsqueda e IA y referencia a Sitemap + llms.txt.',
    });
  }

  // 2. sitemap.xml (12 pts)
  let sitemapPath = resolvePublicFile('sitemap.xml');
  let sitemapValid = false;
  let sitemapEarned = 0;
  let sitemapDetails = 'No se encontró sitemap.xml.';

  if (sitemapPath) {
    const xml = readFileSafe(realRoot, sitemapPath) ?? '';
    if (/<(urlset|sitemapindex)\b/i.test(xml)) {
      sitemapValid = true;
      sitemapEarned = 12;
      sitemapDetails = `Sitemap XML válido en ${sitemapPath}.`;
    } else {
      sitemapDetails = `Archivo ${sitemapPath} sin elemento raíz <urlset> o <sitemapindex>.`;
      issues.push({
        id: 'invalid_sitemap_xml',
        severity: 'high',
        file: sitemapPath,
        message: `${sitemapPath} no contiene una estructura XML válida (<urlset> o <sitemapindex>).`,
        fix: `Regenera ${sitemapPath} como XML UTF-8 válido con <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">.`,
      });
    }
  } else {
    const dynamicSitemap = findFirstExistingFile(realRoot, [
      'app/sitemap.ts',
      'app/sitemap.js',
      'src/app/sitemap.ts',
      'src/app/sitemap.js',
      'src/pages/sitemap.xml.ts',
      'src/pages/sitemap.xml.js',
    ]);
    const pkgRaw = readFileSafe(realRoot, 'package.json') ?? '';
    const astroConfig =
      readFileSafe(realRoot, 'astro.config.mjs') ??
      readFileSafe(realRoot, 'astro.config.ts') ??
      '';
    const hasAstroSitemap =
      /@astrojs\/sitemap/.test(pkgRaw) || /sitemap\s*\(/.test(astroConfig);

    if (dynamicSitemap || hasAstroSitemap) {
      sitemapPath = dynamicSitemap ?? 'astro.config';
      sitemapValid = true;
      sitemapEarned = 12;
      sitemapDetails = `Generación dinámica de sitemap detectada (${sitemapPath}).`;
    } else {
      issues.push({
        id: 'missing_sitemap_xml',
        severity: 'high',
        file: hasPublicDir ? 'public/sitemap.xml' : 'sitemap.xml',
        message: 'Falta sitemap.xml (o integración dinámica equivalente) en el repositorio.',
        fix: 'Genera sitemap.xml UTF-8 válido y decláralo en robots.txt con Sitemap: https://tu-dominio/sitemap.xml.',
      });
    }
  }

  // 3. llms.txt (16 pts)
  const llmsPath = resolvePublicFile('llms.txt');
  const llmsContent = llmsPath ? readFileSafe(realRoot, llmsPath) : null;
  let llmsValid = false;
  let llmsEarned = 0;
  let llmsDetails = 'No se encontró llms.txt.';

  if (llmsPath && llmsContent && llmsContent.trim().length > 0) {
    if (/^#\s+\S+/m.test(llmsContent)) {
      llmsValid = true;
      llmsEarned = 16;
      llmsDetails = `llms.txt válido con encabezado Markdown en ${llmsPath}.`;
    } else {
      llmsEarned = 10;
      llmsDetails = `${llmsPath} existe pero carece de encabezado principal Markdown (# Título).`;
      issues.push({
        id: 'llms_txt_missing_heading',
        severity: 'medium',
        file: llmsPath,
        message: `${llmsPath} no sigue la convención llmstxt.org (# Título al inicio).`,
        fix: `Añade un encabezado "# Nombre del Sitio" y resumen "> ..." al inicio de ${llmsPath}.`,
      });
    }
  } else {
    issues.push({
      id: 'missing_llms_txt',
      severity: 'high',
      file: hasPublicDir ? 'public/llms.txt' : 'llms.txt',
      message: 'Falta llms.txt en la raíz pública del proyecto.',
      fix: 'Crea llms.txt siguiendo llmstxt.org con título, resumen, enlaces clave y criterios de citación.',
    });
  }

  // 4. llms-full.txt (12 pts)
  const llmsFullPath = resolvePublicFile('llms-full.txt');
  const llmsFullContent = llmsFullPath ? readFileSafe(realRoot, llmsFullPath) : null;
  let llmsFullValid = false;
  let llmsFullEarned = 0;
  let llmsFullDetails = 'No se encontró llms-full.txt.';

  if (llmsFullPath && llmsFullContent && llmsFullContent.trim().length > 0) {
    llmsFullValid = true;
    llmsFullEarned = 12;
    llmsFullDetails = `Dossier completo presente en ${llmsFullPath}.`;
  } else {
    issues.push({
      id: 'missing_llms_full_txt',
      severity: 'medium',
      file: hasPublicDir ? 'public/llms-full.txt' : 'llms-full.txt',
      message: 'Falta llms-full.txt (dossier técnico autosuficiente para pipelines RAG).',
      fix: 'Genera llms-full.txt con la documentación técnica íntegra en Markdown.',
    });
  }

  // 5. .well-known/agent.json (16 pts)
  const agentPath = resolvePublicFile('.well-known/agent.json');
  const agentContent = agentPath ? readFileSafe(realRoot, agentPath) : null;
  let agentValid = false;
  let agentEarned = 0;
  let agentDetails = 'No se encontró .well-known/agent.json.';

  if (agentPath && agentContent !== null) {
    try {
      const parsed = JSON.parse(agentContent) as Record<string, unknown>;
      const hasIdentity =
        (typeof parsed.name === 'string' && parsed.name.trim().length > 0) ||
        (typeof parsed.description === 'string' && parsed.description.trim().length > 0) ||
        (typeof parsed.schema_version === 'string' && parsed.schema_version.trim().length > 0);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && hasIdentity) {
        agentValid = true;
        agentEarned = 16;
        agentDetails = `Manifiesto JSON válido en ${agentPath}.`;
      } else {
        agentEarned = 4;
        agentDetails = `${agentPath} es JSON válido pero carece de campos mínimos (name/description/schema_version).`;
        issues.push({
          id: 'invalid_agent_json',
          severity: 'critical',
          file: agentPath,
          message: `${agentPath} no incluye campos mínimos (schema_version, name, description).`,
          fix: `Completa ${agentPath} con schema_version "1.0", name, description y enlaces a llms.txt.`,
        });
      }
    } catch {
      agentEarned = 4;
      agentDetails = `${agentPath} contiene JSON inválido o malformado.`;
      issues.push({
        id: 'invalid_agent_json',
        severity: 'critical',
        file: agentPath,
        message: `${agentPath} contiene JSON malformado (error de sintaxis).`,
        fix: `Corrige la sintaxis JSON en ${agentPath} y valida con python3 -m json.tool.`,
      });
    }
  } else {
    issues.push({
      id: 'missing_agent_json',
      severity: 'high',
      file: hasPublicDir ? 'public/.well-known/agent.json' : '.well-known/agent.json',
      message: 'Falta .well-known/agent.json para descubrimiento agéntico estructurado.',
      fix: 'Crea .well-known/agent.json con schema_version "1.0", name, description, llms_txt y ecosystem.',
    });
  }

  // 6. GitHub Pages .well-known visibility (12 pts)
  const hasWellKnownDir =
    isDirSafe(realRoot, '.well-known') || isDirSafe(realRoot, 'public/.well-known');
  const hasNojekyll =
    isFileSafe(realRoot, '.nojekyll') || isFileSafe(realRoot, 'public/.nojekyll');
  const configYml = readFileSafe(realRoot, '_config.yml');
  const isGhPages = detectedStacks.includes('github_pages');

  let ghVisEarned = 12;
  let ghVisValid = true;
  let ghVisPath: string | null = hasNojekyll
    ? '.nojekyll'
    : configYml !== null
      ? '_config.yml'
      : null;
  let ghVisDetails = 'Sin riesgo de ocultación Jekyll para .well-known/.';

  if (isGhPages && hasWellKnownDir) {
    const hasIncludeWellKnown = configYml !== null && yamlHasWellKnownInclude(configYml);
    if (hasNojekyll || hasIncludeWellKnown) {
      ghVisEarned = 12;
      ghVisValid = true;
      ghVisDetails = hasIncludeWellKnown
        ? '_config.yml incluye ".well-known" explícitamente para Jekyll.'
        : '.nojekyll presente en raíz: Jekyll desactivado, .well-known/ será publicado.';
    } else {
      ghVisEarned = 0;
      ghVisValid = false;
      ghVisPath = configYml !== null ? '_config.yml' : '.nojekyll';
      ghVisDetails =
        'GitHub Pages + .well-known/ detectados sin .nojekyll ni include: [".well-known"] en _config.yml.';
      issues.push({
        id: 'missing_nojekyll_or_jekyll_include',
        severity: 'critical',
        file: configYml !== null ? '_config.yml' : '.nojekyll',
        message:
          'Jekyll oculta directorios con punto inicial (.well-known/) y provocará HTTP 404 en /.well-known/agent.json porque falta .nojekyll o include: [".well-known"] en _config.yml.',
        fix: 'Añade `include:\n  - ".well-known"` en _config.yml (recomendado si usas Jekyll) o crea un fichero vacío .nojekyll en la raíz.',
      });
    }
  }

  if (
    isGhPages &&
    configYml !== null &&
    !hasNojekyll &&
    (isDirSafe(realRoot, 'docs') || isFileSafe(realRoot, 'README.md')) &&
    !yamlHasExcludeEntries(configYml)
  ) {
    issues.push({
      id: 'jekyll_missing_exclude_docs_readme',
      severity: 'low',
      file: '_config.yml',
      message:
        'Existen docs/ o README.md junto a _config.yml sin directiva exclude; ejemplos Liquid ({{ ... }}) podrían provocar Liquid Exception en GitHub Pages.',
      fix: 'Añade `exclude:\n  - "README.md"\n  - "docs"` en _config.yml.',
    });
  }

  // 7. HTML Discovery Metadata (16 pts)
  const staticHtmlPath = findFirstExistingFile(realRoot, ['index.html', 'public/index.html']);
  const layoutCandidates = [
    'app/layout.tsx',
    'app/layout.jsx',
    'src/app/layout.tsx',
    'src/app/layout.jsx',
    'src/layouts/Layout.astro',
    'src/layouts/BaseLayout.astro',
    'layout/theme.liquid',
  ];
  const layoutDirAstro = listDirSafe(realRoot, 'src/layouts')
    .filter((f) => f.endsWith('.astro'))
    .map((f) => path.posix.join('src/layouts', f));
  const layoutPath = findFirstExistingFile(realRoot, [...layoutCandidates, ...layoutDirAstro]);

  const inspectedPath = staticHtmlPath ?? layoutPath;
  const inspectedContent = inspectedPath ? readFileSafe(realRoot, inspectedPath) : null;
  const isSsrCmsFramework = detectedStacks.some((s) =>
    ['nextjs', 'astro', 'wordpress', 'shopify'].includes(s)
  );

  let canonical = false;
  let jsonLdValid = false;
  let ogImage = false;
  let alternateLlms = false;
  let visibleTextChars = 0;
  let htmlEarned = 0;
  let htmlValid = false;
  let htmlDetails = 'No se encontró index.html ni layout raíz para inspeccionar metadatos.';

  if (inspectedPath && inspectedContent !== null) {
    const isTemplated = !inspectedPath.endsWith('.html');
    const info = inspectHtmlOrLayout(inspectedContent, isTemplated);
    canonical = info.canonical;
    jsonLdValid = info.jsonLdValid;
    ogImage = info.ogImage;
    alternateLlms = info.alternateLlms;
    visibleTextChars = info.visibleTextChars;

    htmlEarned += canonical ? 4 : 0;
    htmlEarned += jsonLdValid ? 4 : 0;
    htmlEarned += ogImage ? 4 : 0;

    if (!isTemplated && staticHtmlPath) {
      if (visibleTextChars < 200) {
        if (llmsValid && jsonLdValid) {
          htmlEarned += alternateLlms ? 2 : 0;
          issues.push({
            id: 'sparse_static_html_with_llms_fallback',
            severity: 'medium',
            file: staticHtmlPath,
            message: `${staticHtmlPath} tiene poco texto estático visible (${visibleTextChars} chars), aunque cuenta con fallback llms.txt + JSON-LD válido.`,
            fix: 'Considera exponer un bloque <main> semántico o <noscript> resumido para crawlers sin JavaScript.',
          });
        } else {
          issues.push({
            id: 'csr_spa_invisible_to_bots',
            severity: 'high',
            file: staticHtmlPath,
            message: `${staticHtmlPath} parece una SPA Client-Side Rendering (< 200 chars visibles: ${visibleTextChars}) sin respaldo completo de llms.txt + JSON-LD.`,
            fix: 'Añade SSR/prerender o proporciona llms.txt + JSON-LD válido + enlace <link rel="alternate" type="text/plain" href="/llms.txt">.',
          });
        }
      } else {
        htmlEarned += alternateLlms ? 4 : 2;
      }
    } else {
      // SSR/CMS template layout
      htmlEarned += alternateLlms ? 4 : 2;
    }

    const metaSeverity: IssueSeverity = isSsrCmsFramework && !staticHtmlPath ? 'medium' : 'medium';
    if (!canonical) {
      issues.push({
        id: 'missing_canonical_tag',
        severity: metaSeverity,
        file: inspectedPath,
        message: `Falta <link rel="canonical" href="..."> en ${inspectedPath}.`,
        fix: `Añade <link rel="canonical" href="https://tu-dominio/"> dentro de <head> en ${inspectedPath}.`,
      });
    }
    if (!jsonLdValid) {
      issues.push({
        id: 'missing_or_invalid_json_ld',
        severity: metaSeverity,
        file: inspectedPath,
        message: `Falta bloque válido <script type="application/ld+json"> en ${inspectedPath}.`,
        fix: `Inserta JSON-LD Schema.org válido en ${inspectedPath} con @context, @type y @id canónico.`,
      });
    }
    if (!ogImage) {
      issues.push({
        id: 'missing_og_image',
        severity: 'low',
        file: inspectedPath,
        message: `Falta <meta property="og:image"> en ${inspectedPath}.`,
        fix: `Añade <meta property="og:image" content="https://tu-dominio/og.png"> en ${inspectedPath}.`,
      });
    }
    if (!alternateLlms) {
      issues.push({
        id: 'missing_alternate_llms_link',
        severity: 'low',
        file: inspectedPath,
        message: `Falta <link rel="alternate" type="text/plain" href="/llms.txt"> en ${inspectedPath}.`,
        fix: `Añade <link rel="alternate" type="text/plain" title="LLMs.txt" href="/llms.txt"> en ${inspectedPath}.`,
      });
    }

    htmlValid = canonical && jsonLdValid && ogImage;
    htmlDetails = `Inspeccionado ${inspectedPath}: canonical=${canonical}, json_ld=${jsonLdValid}, og:image=${ogImage}, alternate_llms=${alternateLlms}, texto_visible=${visibleTextChars} chars.`;
  } else if (isSsrCmsFramework) {
    htmlEarned = 8;
    htmlValid = true;
    htmlDetails = `Stack dinámico (${detectedStacks.join(', ')}) sin index.html estático en raíz; metadatos <head> generados en runtime.`;
    issues.push({
      id: 'ssr_dynamic_head_advisory',
      severity: 'low',
      file: '.',
      message: 'No se encontró index.html estático ni layout estándar; verifica en vivo que SSR emita canonical, JSON-LD y og:image.',
      fix: 'Ejecuta audit_live_domain tras el despliegue para verificar las etiquetas reales renderizadas en el primer byte HTML.',
    });
  } else {
    issues.push({
      id: 'missing_html_root',
      severity: 'medium',
      file: 'index.html',
      message: 'No se encontró index.html ni plantilla layout para verificar metadatos SEO/GEO.',
      fix: 'Asegura que el HTML principal incluye canonical, JSON-LD, og:image y enlace a /llms.txt.',
    });
  }

  // 8. Platform-specific misconfiguration checks (non-blocking advisories unless clearly broken)
  if (detectedStacks.includes('vercel')) {
    const vercelRaw = readFileSafe(realRoot, 'vercel.json');
    if (vercelRaw) {
      try {
        const vercelCfg = JSON.parse(vercelRaw) as {
          rewrites?: Array<{ source?: string; destination?: string }>;
        };
        const catchAllShadows = (vercelCfg.rewrites ?? []).some((rw) => {
          const src = rw.source ?? '';
          const isCatchAll = src === '/(.*)' || src === '/:path*' || src === '/(.*)?';
          const excludesGeo =
            /llms/.test(src) || /\.well-known/.test(src) || /robots/.test(src);
          return isCatchAll && !excludesGeo && (rw.destination ?? '').includes('index.html');
        });
        if (catchAllShadows) {
          issues.push({
            id: 'vercel_catchall_shadows_discovery',
            severity: 'medium',
            file: 'vercel.json',
            message:
              'El rewrite catch-all en vercel.json puede capturar /llms.txt, /robots.txt o /.well-known/ devolviendo index.html.',
            fix: 'Excluye .well-known/, llms.txt, llms-full.txt, robots.txt y sitemap.xml en la expresión source del rewrite.',
          });
        }
      } catch {
        issues.push({
          id: 'invalid_vercel_json',
          severity: 'medium',
          file: 'vercel.json',
          message: 'vercel.json contiene JSON inválido.',
          fix: 'Valida y corrige la sintaxis JSON de vercel.json.',
        });
      }
    }
  }

  if (detectedStacks.includes('nginx')) {
    const nginxCandidates = [
      'nginx.conf',
      ...listDirSafe(realRoot, '.').filter((f) => /\.nginx\.conf$/i.test(f)),
      ...listDirSafe(realRoot, 'conf.d').map((f) => path.posix.join('conf.d', f)),
      ...listDirSafe(realRoot, 'sites-available').map((f) => path.posix.join('sites-available', f)),
    ];
    for (const nf of nginxCandidates) {
      const nContent = readFileSafe(realRoot, nf);
      if (
        nContent &&
        /try_files[^;]*\/index\.html\s*;/.test(nContent) &&
        (!/\.well-known/.test(nContent) || !/llms/.test(nContent))
      ) {
        issues.push({
          id: 'nginx_try_files_spa_fallback',
          severity: 'medium',
          file: nf,
          message: `${nf} usa try_files hacia /index.html sin bloques explícitos "=404" para /.well-known/ o /llms*.txt.`,
          fix: 'Añade bloques location ^~ /.well-known/ y location = /llms.txt con try_files $uri =404;.',
        });
        break;
      }
    }
  }

  if (detectedStacks.includes('caddy')) {
    const caddyCandidates = [
      'Caddyfile',
      ...listDirSafe(realRoot, '.').filter((f) => /\.caddy$/i.test(f)),
    ];
    for (const cf of caddyCandidates) {
      const cContent = readFileSafe(realRoot, cf);
      if (
        cContent &&
        /\/\.well-known\/\*/.test(cContent) &&
        /application\/json/i.test(cContent)
      ) {
        issues.push({
          id: 'caddy_wellknown_wildcard_acme_risk',
          severity: 'medium',
          file: cf,
          message: `${cf} aplica cabeceras JSON sobre /.well-known/*, lo que puede interferir con /.well-known/acme-challenge/* para TLS.`,
          fix: 'Limita el matcher en Caddyfile a path /.well-known/agent.json.',
        });
        break;
      }
    }
  }

  const score =
    robotsEarned +
    sitemapEarned +
    llmsEarned +
    llmsFullEarned +
    agentEarned +
    ghVisEarned +
    htmlEarned;

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const highCount = issues.filter((i) => i.severity === 'high').length;

  let status: 'PASS' | 'WARN' | 'FAIL';
  if (criticalCount > 0 || score < 50) {
    status = 'FAIL';
  } else if (criticalCount === 0 && highCount === 0 && score >= 80) {
    status = 'PASS';
  } else {
    status = 'WARN';
  }

  return {
    repo_path: realRoot,
    detected_stacks: detectedStacks,
    public_root_candidates: publicRootCandidates,
    score,
    status,
    critical_issues: criticalCount,
    high_issues: highCount,
    artifacts: {
      robots_txt: {
        present: Boolean(robotsPath),
        valid: robotsValid,
        path: robotsPath,
        weight: 16,
        earned: robotsEarned,
        details: robotsDetails,
      },
      sitemap_xml: {
        present: Boolean(sitemapPath),
        valid: sitemapValid,
        path: sitemapPath,
        weight: 12,
        earned: sitemapEarned,
        details: sitemapDetails,
      },
      llms_txt: {
        present: Boolean(llmsPath),
        valid: llmsValid,
        path: llmsPath,
        weight: 16,
        earned: llmsEarned,
        details: llmsDetails,
      },
      llms_full_txt: {
        present: Boolean(llmsFullPath),
        valid: llmsFullValid,
        path: llmsFullPath,
        weight: 12,
        earned: llmsFullEarned,
        details: llmsFullDetails,
      },
      agent_json: {
        present: Boolean(agentPath),
        valid: agentValid,
        path: agentPath,
        weight: 16,
        earned: agentEarned,
        details: agentDetails,
      },
      github_pages_wellknown_visibility: {
        present: Boolean(ghVisPath),
        valid: ghVisValid,
        path: ghVisPath,
        weight: 12,
        earned: ghVisEarned,
        details: ghVisDetails,
      },
      html_metadata: {
        present: Boolean(inspectedPath),
        valid: htmlValid,
        path: inspectedPath,
        weight: 16,
        earned: htmlEarned,
        details: htmlDetails,
        canonical,
        json_ld_valid: jsonLdValid,
        og_image: ogImage,
        alternate_llms: alternateLlms,
        visible_text_chars: visibleTextChars,
      },
    },
    robots_summary: robotsSummary,
    issues,
    privacy_guarantee: '100% local (0 bytes out)',
  };
}
