// src/bots.ts
var AI_BOTS_MATRIX = [
  // --- Búsqueda IA / Índice y Grounding (10) ---
  {
    userAgent: "Googlebot",
    operator: "Google",
    category: "search",
    categoryLabel: "Search cl\xE1sico + AI Overviews",
    executesJs: true,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Base tanto de Google Search como de AI Overviews. Requiere canonical, JSON-LD y HTML r\xE1pido."
  },
  {
    userAgent: "GoogleOther",
    operator: "Google",
    category: "search",
    categoryLabel: "Search / Grounding auxiliar",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Rastreador gen\xE9rico de Google para investigaci\xF3n, cach\xE9 y sistemas auxiliares."
  },
  {
    userAgent: "Bingbot",
    operator: "Microsoft",
    category: "search",
    categoryLabel: "Search cl\xE1sico + Copilot",
    executesJs: true,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Indexa contenido para Bing Search y Microsoft Copilot."
  },
  {
    userAgent: "OAI-SearchBot",
    operator: "OpenAI",
    category: "search",
    categoryLabel: "Search / RAG",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Indexa p\xE1ginas para SearchGPT / ChatGPT Search y citaciones con enlace directo."
  },
  {
    userAgent: "OAI-AdsBot",
    operator: "OpenAI",
    category: "search",
    categoryLabel: "Validaci\xF3n comercial OpenAI",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Valida contenido y seguridad en p\xE1ginas enlazadas desde formatos comerciales de OpenAI."
  },
  {
    userAgent: "Claude-SearchBot",
    operator: "Anthropic",
    category: "search",
    categoryLabel: "Search / RAG",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Indexaci\xF3n dedicada para funciones de b\xFAsqueda en Claude."
  },
  {
    userAgent: "PerplexityBot",
    operator: "Perplexity AI",
    category: "search",
    categoryLabel: "Search / RAG",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Indexaci\xF3n para el motor de respuestas con citas directas de Perplexity."
  },
  {
    userAgent: "Meta-WebIndexer",
    operator: "Meta",
    category: "search",
    categoryLabel: "Search / \xCDndice Meta AI",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Indexa p\xE1ginas para funciones de b\xFAsqueda y respuestas en Meta AI."
  },
  {
    userAgent: "Amzn-SearchBot",
    operator: "Amazon",
    category: "search",
    categoryLabel: "Search / Compras y asistentes",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Indexa contenido para b\xFAsqueda conversacional y asistentes de Amazon."
  },
  {
    userAgent: "Applebot",
    operator: "Apple",
    category: "search",
    categoryLabel: "Search / Siri & Spotlight",
    executesJs: true,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Indexaci\xF3n est\xE1ndar para Apple Search, Spotlight, Safari y Siri."
  },
  // --- Fetch en vivo disparado por usuario (5) ---
  {
    userAgent: "ChatGPT-User",
    operator: "OpenAI",
    category: "fetch",
    categoryLabel: "Fetch bajo demanda",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Se dispara en tiempo real cuando un usuario pide a ChatGPT consultar una URL. Suele chocar con Cloudflare 403."
  },
  {
    userAgent: "Claude-User",
    operator: "Anthropic",
    category: "fetch",
    categoryLabel: "Fetch bajo demanda",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Agente interactivo cuando un usuario comparte un enlace en Claude. Necesita acceso libre a HTML/llms.txt."
  },
  {
    userAgent: "Perplexity-User",
    operator: "Perplexity AI",
    category: "fetch",
    categoryLabel: "Fetch bajo demanda",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Recuperaci\xF3n en vivo iniciada por consulta de usuario en Perplexity."
  },
  {
    userAgent: "Meta-ExternalFetcher",
    operator: "Meta",
    category: "fetch",
    categoryLabel: "Fetch bajo demanda",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Recuperaci\xF3n en vivo iniciada por interacci\xF3n de usuario en Meta AI."
  },
  {
    userAgent: "Amzn-User",
    operator: "Amazon",
    category: "fetch",
    categoryLabel: "Fetch bajo demanda",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Allow",
    notes: "Recuperaci\xF3n bajo demanda en tareas de b\xFAsqueda y compra en Amazon."
  },
  // --- Entrenamiento / Corpus y Tokens de Control (11) ---
  {
    userAgent: "GPTBot",
    operator: "OpenAI",
    category: "training",
    categoryLabel: "Training / Corpus",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Rastreador principal de OpenAI para entrenar modelos fundacionales. Respeta robots.txt."
  },
  {
    userAgent: "ClaudeBot",
    operator: "Anthropic",
    category: "training",
    categoryLabel: "Training / Corpus",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Crawler de corpus de Anthropic; no ejecuta JavaScript complejo."
  },
  {
    userAgent: "anthropic-ai",
    operator: "Anthropic",
    category: "training",
    categoryLabel: "Training / Legacy",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Identificador hist\xF3rico complementario a ClaudeBot en directivas robots.txt."
  },
  {
    userAgent: "Google-Extended",
    operator: "Google",
    category: "training",
    categoryLabel: "Training / Gemini",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Control independiente de Googlebot para uso de contenido en entrenamiento Gemini/Vertex."
  },
  {
    userAgent: "Applebot-Extended",
    operator: "Apple",
    category: "training",
    categoryLabel: "Training / Apple Intelligence",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Controla la inclusi\xF3n del contenido en el entrenamiento de modelos Apple Intelligence."
  },
  {
    userAgent: "Meta-ExternalAgent",
    operator: "Meta",
    category: "training",
    categoryLabel: "Training / Meta AI",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Recopila contexto web para entrenamiento de modelos de Meta AI."
  },
  {
    userAgent: "Amazonbot",
    operator: "Amazon",
    category: "training",
    categoryLabel: "Training / Corpus Amazon",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Rastreador de corpus y sistemas internos de Amazon."
  },
  {
    userAgent: "CCBot",
    operator: "Common Crawl",
    category: "training",
    categoryLabel: "Corpus abierto",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Alimenta datasets abiertos usados por m\xFAltiples modelos open-weights y acad\xE9micos."
  },
  {
    userAgent: "Bytespider",
    operator: "ByteDance",
    category: "training",
    categoryLabel: "Training / Corpus masivo",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Rastreador masivo asociado a ByteDance; suele gestionarse con l\xEDmites o Disallow en modo dual."
  },
  {
    userAgent: "MistralBot",
    operator: "Mistral AI",
    category: "training",
    categoryLabel: "Training / Corpus Mistral",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Rastreador para entrenamiento e \xEDndices de modelos de Mistral AI."
  },
  {
    userAgent: "cohere-ai",
    operator: "Cohere",
    category: "training",
    categoryLabel: "Training / Corpus Cohere",
    executesJs: false,
    recommendedOpenGeo: "Allow",
    recommendedDual: "Disallow",
    notes: "Rastreador de corpus para modelos empresariales de Cohere."
  }
];

// src/robots.ts
function normalizeTargetPath(targetPath) {
  const raw = (targetPath ?? "/").trim();
  if (!raw) return "/";
  return raw.startsWith("/") ? raw : `/${raw}`;
}
function stripComment(line) {
  const hashIdx = line.indexOf("#");
  if (hashIdx === -1) return line.trim();
  return line.slice(0, hashIdx).trim();
}
function compileRobotsPattern(pattern) {
  const hasEndAnchor = pattern.endsWith("$");
  const body = hasEndAnchor ? pattern.slice(0, -1) : pattern;
  let regexStr = "^";
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch === "*") {
      regexStr += ".*";
    } else {
      regexStr += ch.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  if (hasEndAnchor) {
    regexStr += "$";
  }
  return new RegExp(regexStr);
}
function evaluateRulesForPath(rules, targetPath) {
  let bestRule = null;
  let bestLength = -1;
  for (const rule of rules) {
    if (!rule.pattern) continue;
    const regex = compileRobotsPattern(rule.pattern);
    if (!regex.test(targetPath)) continue;
    const len = rule.pattern.length;
    if (len > bestLength || len === bestLength && rule.directive === "allow" && bestRule?.directive === "disallow") {
      bestLength = len;
      bestRule = rule;
    }
  }
  if (!bestRule) {
    return { allowed: true, matchedRule: null };
  }
  return {
    allowed: bestRule.directive === "allow",
    matchedRule: bestRule
  };
}
function buildRecommendation(bot, allowed) {
  if (allowed) {
    return `Permitido (${bot.categoryLabel}). Coherente con visibilidad en ${bot.operator}.`;
  }
  if (bot.recommendedDual === "Allow") {
    return `Bloqueado actualmente. Para no perder citas en vivo ni b\xFAsqueda (${bot.categoryLabel}), cambia a Allow: / y verifica que el WAF no devuelva 403.`;
  }
  return `Bloqueado actualmente (${bot.categoryLabel}). Aceptable en estrategia dual si deseas excluir entrenamiento; c\xE1mbialo a Allow: / si buscas apertura GEO total.`;
}
function parseRobotsTxt(rawInput) {
  const normalized = rawInput.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const groups = [];
  const sitemaps = [];
  const llmsReferences = [];
  const cloudflareSignals = /* @__PURE__ */ new Set();
  let currentAgents = [];
  let currentRules = [];
  let hasSeenRules = false;
  const flushGroup = () => {
    if (currentAgents.length > 0) {
      groups.push({
        agents: currentAgents,
        rules: currentRules
      });
    }
    currentAgents = [];
    currentRules = [];
    hasSeenRules = false;
  };
  for (const rawLine of lines) {
    const trimmedRaw = rawLine.trim();
    if (/managed by cloudflare/i.test(trimmedRaw)) {
      cloudflareSignals.add("Managed by Cloudflare");
    }
    if (/bot preference sync/i.test(trimmedRaw)) {
      cloudflareSignals.add("Bot Preference Sync");
    }
    if (/ai crawl control/i.test(trimmedRaw)) {
      cloudflareSignals.add("Cloudflare AI Crawl Control");
    }
    if (/content-signal\s*:/i.test(trimmedRaw)) {
      cloudflareSignals.add(trimmedRaw);
    }
    const llmMatch = trimmedRaw.match(/^#\s*llms(?:-full)?\s*:\s*(\S+)/i);
    if (llmMatch?.[1]) {
      llmsReferences.push(llmMatch[1]);
    }
    const clean = stripComment(rawLine);
    if (!clean) {
      if (hasSeenRules) {
        flushGroup();
      }
      continue;
    }
    const colonIdx = clean.indexOf(":");
    if (colonIdx === -1) {
      continue;
    }
    const field = clean.slice(0, colonIdx).trim().toLowerCase();
    const value = clean.slice(colonIdx + 1).trim();
    if (field === "sitemap") {
      if (value && !sitemaps.includes(value)) {
        sitemaps.push(value);
      }
      continue;
    }
    if (field === "user-agent") {
      if (hasSeenRules) {
        flushGroup();
      }
      if (value) {
        currentAgents.push(value.toLowerCase());
      }
      continue;
    }
    if (field === "allow" || field === "disallow") {
      hasSeenRules = true;
      if (currentAgents.length > 0) {
        currentRules.push({
          directive: field,
          pattern: value,
          rawLine: `${field === "allow" ? "Allow" : "Disallow"}: ${value}`
        });
      }
      continue;
    }
    if (field === "content-signal") {
      hasSeenRules = true;
      continue;
    }
    if (field === "crawl-delay") {
      hasSeenRules = true;
      continue;
    }
  }
  flushGroup();
  return {
    normalizedEmpty: normalized.trim().length === 0,
    groups,
    sitemaps,
    llmsReferences,
    cloudflareSignals: Array.from(cloudflareSignals)
  };
}
function classifyStrategy(evaluations) {
  const byUa = new Map(evaluations.map((b) => [b.user_agent, b.allowed]));
  const allowedCount = evaluations.filter((b) => b.allowed).length;
  const blockedCount = evaluations.length - allowedCount;
  if (blockedCount === 0) {
    return "OPEN_GEO";
  }
  if (allowedCount === 0) {
    return "DEFENSIVE_BLOCK";
  }
  const aiSearchFetchAllowed = Boolean(byUa.get("OAI-SearchBot")) && Boolean(byUa.get("ChatGPT-User")) && Boolean(byUa.get("Claude-User")) && Boolean(byUa.get("PerplexityBot"));
  const coreTrainingBlocked = !byUa.get("GPTBot") && !byUa.get("ClaudeBot");
  if (aiSearchFetchAllowed && coreTrainingBlocked) {
    return "DUAL_STRATEGY";
  }
  const allAiBlocked = !byUa.get("GPTBot") && !byUa.get("OAI-SearchBot") && !byUa.get("ChatGPT-User") && !byUa.get("ClaudeBot") && !byUa.get("Claude-User") && !byUa.get("PerplexityBot");
  if (allAiBlocked) {
    return "DEFENSIVE_BLOCK";
  }
  return "MIXED_CUSTOM";
}
function checkRobotsMatrix(input) {
  const targetPath = normalizeTargetPath(input.target_path);
  const parsed = parseRobotsTxt(input.robots_txt ?? "");
  const bots = AI_BOTS_MATRIX.map((bot) => {
    if (parsed.normalizedEmpty) {
      return {
        user_agent: bot.userAgent,
        operator: bot.operator,
        category: bot.category,
        allowed: true,
        status: "ALLOW",
        matched_agent: null,
        matched_rule: null,
        reason: "robots.txt vac\xEDo o ausente: RFC 9309 permite rastreo completo por defecto.",
        recommendation: buildRecommendation(bot, true)
      };
    }
    const uaLower = bot.userAgent.toLowerCase();
    const exactGroups = parsed.groups.filter((g) => g.agents.includes(uaLower));
    const wildcardGroups = parsed.groups.filter((g) => g.agents.includes("*"));
    let selectedGroups = [];
    let matchedAgent = null;
    if (exactGroups.length > 0) {
      selectedGroups = exactGroups;
      matchedAgent = bot.userAgent;
    } else if (wildcardGroups.length > 0) {
      selectedGroups = wildcardGroups;
      matchedAgent = "*";
    }
    if (selectedGroups.length === 0) {
      return {
        user_agent: bot.userAgent,
        operator: bot.operator,
        category: bot.category,
        allowed: true,
        status: "ALLOW",
        matched_agent: null,
        matched_rule: null,
        reason: `Sin grupo espec\xEDfico ni comod\xEDn (*) aplicable a ${bot.userAgent}; permitido por defecto (RFC 9309).`,
        recommendation: buildRecommendation(bot, true)
      };
    }
    const mergedRules = selectedGroups.flatMap((g) => g.rules);
    const outcome = evaluateRulesForPath(mergedRules, targetPath);
    const matchedRuleText = outcome.matchedRule ? outcome.matchedRule.rawLine : null;
    const reason = outcome.matchedRule ? `Grupo "${matchedAgent}" coincide con "${outcome.matchedRule.rawLine}" para la ruta "${targetPath}".` : `Grupo "${matchedAgent}" sin regla restrictiva coincidente para "${targetPath}"; permitido por RFC 9309.`;
    return {
      user_agent: bot.userAgent,
      operator: bot.operator,
      category: bot.category,
      allowed: outcome.allowed,
      status: outcome.allowed ? "ALLOW" : "DISALLOW",
      matched_agent: matchedAgent,
      matched_rule: matchedRuleText,
      reason,
      recommendation: buildRecommendation(bot, outcome.allowed)
    };
  });
  const allowedCount = bots.filter((b) => b.allowed).length;
  const blockedCount = bots.length - allowedCount;
  const summary = {
    openai_blocked: bots.filter((b) => !b.allowed && b.operator === "OpenAI").map((b) => b.user_agent),
    anthropic_blocked: bots.filter((b) => !b.allowed && b.operator === "Anthropic").map((b) => b.user_agent),
    google_blocked: bots.filter((b) => !b.allowed && b.operator === "Google").map((b) => b.user_agent),
    perplexity_blocked: bots.filter((b) => !b.allowed && b.operator === "Perplexity AI").map((b) => b.user_agent),
    apple_blocked: bots.filter((b) => !b.allowed && b.operator === "Apple").map((b) => b.user_agent),
    other_blocked: bots.filter(
      (b) => !b.allowed && !["OpenAI", "Anthropic", "Google", "Perplexity AI", "Apple"].includes(b.operator)
    ).map((b) => b.user_agent)
  };
  return {
    target_path: targetPath,
    total_bots: bots.length,
    allowed_count: allowedCount,
    blocked_count: blockedCount,
    strategy_detected: parsed.normalizedEmpty ? "OPEN_GEO" : classifyStrategy(bots),
    cloudflare_managed_detected: parsed.cloudflareSignals.length > 0,
    cloudflare_signals: parsed.cloudflareSignals,
    sitemaps: parsed.sitemaps,
    llms_references: parsed.llmsReferences,
    bots,
    summary,
    privacy_guarantee: "100% local (0 bytes out)"
  };
}

// src/scanner.ts
import fs from "node:fs";
import path from "node:path";
function isInsideRoot(realRoot, candidatePath) {
  try {
    const lstat = fs.lstatSync(candidatePath);
    const realTarget = lstat.isSymbolicLink() ? fs.realpathSync(candidatePath) : fs.realpathSync(candidatePath);
    return realTarget === realRoot || realTarget.startsWith(realRoot + path.sep);
  } catch {
    return false;
  }
}
function isDirSafe(realRoot, relPath) {
  const full = path.join(realRoot, relPath);
  if (!fs.existsSync(full) || !isInsideRoot(realRoot, full)) return false;
  try {
    return fs.statSync(full).isDirectory();
  } catch {
    return false;
  }
}
function isFileSafe(realRoot, relPath) {
  const full = path.join(realRoot, relPath);
  if (!fs.existsSync(full) || !isInsideRoot(realRoot, full)) return false;
  try {
    return fs.statSync(full).isFile();
  } catch {
    return false;
  }
}
function readFileSafe(realRoot, relPath) {
  const full = path.join(realRoot, relPath);
  if (!isFileSafe(realRoot, relPath)) return null;
  try {
    return fs.readFileSync(full, "utf-8");
  } catch {
    return null;
  }
}
function listDirSafe(realRoot, relDir = ".") {
  const full = path.join(realRoot, relDir);
  if (!isDirSafe(realRoot, relDir)) return [];
  try {
    return fs.readdirSync(full).filter((entry) => isInsideRoot(realRoot, path.join(full, entry)));
  } catch {
    return [];
  }
}
function findFirstExistingFile(realRoot, candidates) {
  for (const rel of candidates) {
    if (isFileSafe(realRoot, rel)) return rel;
  }
  return null;
}
function parseAttributes(tagStr) {
  const attrs = {};
  const attrRegex = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match;
  while ((match = attrRegex.exec(tagStr)) !== null) {
    const key = match[1].toLowerCase();
    const val = (match[2] ?? match[3] ?? match[4] ?? "").trim();
    attrs[key] = val;
  }
  return attrs;
}
function extractVisibleTextLength(html) {
  const withoutBlocks = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ").replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ");
  const stripped = withoutBlocks.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return stripped.length;
}
function inspectHtmlOrLayout(content, isTemplatedLayout) {
  let canonical = false;
  let alternateLlms = false;
  let ogImage = false;
  let jsonLdValid = false;
  const linkTags = content.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const attrs = parseAttributes(tag);
    const rel = (attrs["rel"] ?? "").toLowerCase().split(/\s+/);
    const href = attrs["href"] ?? "";
    const type = (attrs["type"] ?? "").toLowerCase();
    if (rel.includes("canonical") && href.length > 0) {
      canonical = true;
    }
    if (rel.includes("alternate") && (type.includes("text/plain") || type.includes("text/markdown") || /llms(?:-full)?\.txt/i.test(href))) {
      alternateLlms = true;
    }
  }
  const metaTags = content.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const attrs = parseAttributes(tag);
    const prop = (attrs["property"] ?? "").toLowerCase();
    const name = (attrs["name"] ?? "").toLowerCase();
    const contentAttr = attrs["content"] ?? "";
    if ((prop === "og:image" || name === "og:image") && contentAttr.length > 0) {
      ogImage = true;
    }
  }
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let scriptMatch;
  while ((scriptMatch = scriptRegex.exec(content)) !== null) {
    const attrs = parseAttributes(`<script ${scriptMatch[1]}>`);
    const type = (attrs["type"] ?? "").toLowerCase();
    if (type !== "application/ld+json") continue;
    const body = scriptMatch[2].trim();
    if (!body) continue;
    try {
      const parsed = JSON.parse(body);
      if (parsed && typeof parsed === "object") {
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
    visibleTextChars
  };
}
function yamlHasWellKnownInclude(configContent) {
  const withoutComments = configContent.split(/\r?\n/).map((line) => line.replace(/#.*$/, "")).join("\n");
  const inlineMatch = withoutComments.match(/^\s*include\s*:\s*\[([^\]]*)\]/m);
  if (inlineMatch?.[1] && /["']?\.well-known["']?/.test(inlineMatch[1])) {
    return true;
  }
  const lines = withoutComments.split("\n");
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
function yamlHasExcludeEntries(configContent) {
  const withoutComments = configContent.split(/\r?\n/).map((line) => line.replace(/#.*$/, "")).join("\n");
  return /^\s*exclude\s*:/m.test(withoutComments);
}
function detectStacks(realRoot) {
  const stacks = [];
  const rootFiles = listDirSafe(realRoot, ".");
  const pkgRaw = readFileSafe(realRoot, "package.json");
  let pkgDeps = {};
  if (pkgRaw) {
    try {
      const parsed = JSON.parse(pkgRaw);
      pkgDeps = { ...parsed.dependencies ?? {}, ...parsed.devDependencies ?? {} };
    } catch {
    }
  }
  const workflowFiles = listDirSafe(realRoot, ".github/workflows");
  const hasPagesWorkflow = workflowFiles.some((f) => /pages/i.test(f));
  if (isFileSafe(realRoot, "CNAME") || isFileSafe(realRoot, "_config.yml") || isFileSafe(realRoot, ".nojekyll") || hasPagesWorkflow) {
    stacks.push("github_pages");
  }
  if (rootFiles.some((f) => /^astro\.config\.(mjs|ts|js|cjs)$/i.test(f)) || Object.prototype.hasOwnProperty.call(pkgDeps, "astro")) {
    stacks.push("astro");
  }
  if (rootFiles.some((f) => /^next\.config\.(mjs|ts|js|cjs)$/i.test(f)) || Object.prototype.hasOwnProperty.call(pkgDeps, "next")) {
    stacks.push("nextjs");
  }
  if (isFileSafe(realRoot, "vercel.json") || isDirSafe(realRoot, ".vercel")) {
    stacks.push("vercel");
  }
  if (isFileSafe(realRoot, "netlify.toml") || isFileSafe(realRoot, "_headers") || isFileSafe(realRoot, "_redirects") || isFileSafe(realRoot, "public/_headers") || isFileSafe(realRoot, "public/_redirects")) {
    stacks.push("netlify");
  }
  const confDFiles = listDirSafe(realRoot, "conf.d");
  const sitesAvailFiles = listDirSafe(realRoot, "sites-available");
  const dockerfile = readFileSafe(realRoot, "Dockerfile") ?? "";
  if (isFileSafe(realRoot, "nginx.conf") || rootFiles.some((f) => /\.nginx\.conf$/i.test(f)) || confDFiles.some((f) => /\.conf$/i.test(f)) || sitesAvailFiles.length > 0 || /\bnginx\b/i.test(dockerfile)) {
    stacks.push("nginx");
  }
  if (isFileSafe(realRoot, "Caddyfile") || rootFiles.some((f) => /\.caddy$/i.test(f))) {
    stacks.push("caddy");
  }
  const styleCss = readFileSafe(realRoot, "style.css") ?? "";
  if (isFileSafe(realRoot, "wp-config.php") || isDirSafe(realRoot, "wp-content") || isDirSafe(realRoot, "wp-includes") || /Theme Name\s*:/i.test(styleCss)) {
    stacks.push("wordpress");
  }
  if (isFileSafe(realRoot, "templates/robots.txt.liquid") || isFileSafe(realRoot, "layout/theme.liquid") || isFileSafe(realRoot, "shopify.app.toml") || isFileSafe(realRoot, "shopify.theme.toml") || isDirSafe(realRoot, "sections") && isFileSafe(realRoot, "config/settings_schema.json")) {
    stacks.push("shopify");
  }
  const hasFramework = stacks.some(
    (s) => ["astro", "nextjs", "wordpress", "shopify"].includes(s)
  );
  if (!hasFramework && stacks.length === 0 && (isFileSafe(realRoot, "index.html") || isFileSafe(realRoot, "public/index.html"))) {
    stacks.push("static_html");
  }
  return stacks;
}
function scanLocalRepo(input) {
  const resolved = path.resolve(input.repo_path);
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
    throw new Error(`La ruta del repositorio no existe o no es un directorio v\xE1lido: ${resolved}`);
  }
  const realRoot = fs.realpathSync(resolved);
  const detectedStacks = detectStacks(realRoot);
  const hasPublicDir = isDirSafe(realRoot, "public");
  const publicRootCandidates = hasPublicDir ? ["public", "."] : ["."];
  const issues = [];
  const resolvePublicFile = (relPath) => findFirstExistingFile(realRoot, [path.posix.join("public", relPath), relPath]);
  let robotsPath = resolvePublicFile("robots.txt");
  let robotsContent = robotsPath ? readFileSafe(realRoot, robotsPath) : null;
  let robotsSummary = null;
  let robotsEarned = 0;
  let robotsValid = false;
  let robotsDetails = "No se encontr\xF3 robots.txt.";
  if (!robotsPath && detectedStacks.includes("shopify")) {
    const liquidRobots = findFirstExistingFile(realRoot, ["templates/robots.txt.liquid"]);
    if (liquidRobots) {
      robotsPath = liquidRobots;
      robotsContent = readFileSafe(realRoot, liquidRobots);
    }
  }
  if (!robotsPath && detectedStacks.includes("wordpress")) {
    const wpFiles = [
      "wp-content/mu-plugins/ai-discovery.php",
      "functions.php",
      ...listDirSafe(realRoot, "wp-content/mu-plugins").map(
        (f) => path.posix.join("wp-content/mu-plugins", f)
      )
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
    if (robotsPath.endsWith(".liquid") || robotsPath.endsWith(".php")) {
      robotsValid = true;
      robotsEarned = 16;
      robotsDetails = `Reglas din\xE1micas detectadas en ${robotsPath}.`;
    } else {
      robotsSummary = checkRobotsMatrix({ robots_txt: robotsContent, target_path: "/" });
      const coreSearchFetch = ["OAI-SearchBot", "ChatGPT-User", "Claude-User", "PerplexityBot"];
      const blockedCore = robotsSummary.bots.filter(
        (b) => coreSearchFetch.includes(b.user_agent) && !b.allowed
      );
      if (blockedCore.length === 0) {
        robotsValid = true;
        robotsEarned = 16;
        robotsDetails = `robots.txt v\xE1lido (${robotsSummary.allowed_count}/14 bots permitidos, estrategia ${robotsSummary.strategy_detected}).`;
      } else {
        robotsValid = false;
        robotsEarned = 10;
        const blockedNames = blockedCore.map((b) => b.user_agent).join(", ");
        robotsDetails = `robots.txt bloquea bots clave de b\xFAsqueda/fetch (${blockedNames}).`;
        issues.push({
          id: "robots_blocks_search_or_fetch_bots",
          severity: "high",
          file: robotsPath,
          message: `robots.txt bloquea bots cr\xEDticos de b\xFAsqueda y citas bajo demanda: ${blockedNames}.`,
          fix: `A\xF1ade "Allow: /" expl\xEDcito para ${blockedNames} en ${robotsPath}.`
        });
      }
    }
  } else {
    issues.push({
      id: "missing_robots_txt",
      severity: "high",
      file: hasPublicDir ? "public/robots.txt" : "robots.txt",
      message: "Falta robots.txt (o est\xE1 vac\xEDo) en la ra\xEDz p\xFAblica del repositorio.",
      fix: "Crea robots.txt con directivas expl\xEDcitas Allow: / para b\xFAsqueda e IA y referencia a Sitemap + llms.txt."
    });
  }
  let sitemapPath = resolvePublicFile("sitemap.xml");
  let sitemapValid = false;
  let sitemapEarned = 0;
  let sitemapDetails = "No se encontr\xF3 sitemap.xml.";
  if (sitemapPath) {
    const xml = readFileSafe(realRoot, sitemapPath) ?? "";
    if (/<(urlset|sitemapindex)\b/i.test(xml)) {
      sitemapValid = true;
      sitemapEarned = 12;
      sitemapDetails = `Sitemap XML v\xE1lido en ${sitemapPath}.`;
    } else {
      sitemapDetails = `Archivo ${sitemapPath} sin elemento ra\xEDz <urlset> o <sitemapindex>.`;
      issues.push({
        id: "invalid_sitemap_xml",
        severity: "high",
        file: sitemapPath,
        message: `${sitemapPath} no contiene una estructura XML v\xE1lida (<urlset> o <sitemapindex>).`,
        fix: `Regenera ${sitemapPath} como XML UTF-8 v\xE1lido con <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">.`
      });
    }
  } else {
    const dynamicSitemap = findFirstExistingFile(realRoot, [
      "app/sitemap.ts",
      "app/sitemap.js",
      "src/app/sitemap.ts",
      "src/app/sitemap.js",
      "src/pages/sitemap.xml.ts",
      "src/pages/sitemap.xml.js"
    ]);
    const pkgRaw = readFileSafe(realRoot, "package.json") ?? "";
    const astroConfig = readFileSafe(realRoot, "astro.config.mjs") ?? readFileSafe(realRoot, "astro.config.ts") ?? "";
    const hasAstroSitemap = /@astrojs\/sitemap/.test(pkgRaw) || /sitemap\s*\(/.test(astroConfig);
    if (dynamicSitemap || hasAstroSitemap) {
      sitemapPath = dynamicSitemap ?? "astro.config";
      sitemapValid = true;
      sitemapEarned = 12;
      sitemapDetails = `Generaci\xF3n din\xE1mica de sitemap detectada (${sitemapPath}).`;
    } else {
      issues.push({
        id: "missing_sitemap_xml",
        severity: "high",
        file: hasPublicDir ? "public/sitemap.xml" : "sitemap.xml",
        message: "Falta sitemap.xml (o integraci\xF3n din\xE1mica equivalente) en el repositorio.",
        fix: "Genera sitemap.xml UTF-8 v\xE1lido y decl\xE1ralo en robots.txt con Sitemap: https://tu-dominio/sitemap.xml."
      });
    }
  }
  const llmsPath = resolvePublicFile("llms.txt");
  const llmsContent = llmsPath ? readFileSafe(realRoot, llmsPath) : null;
  let llmsValid = false;
  let llmsEarned = 0;
  let llmsDetails = "No se encontr\xF3 llms.txt.";
  if (llmsPath && llmsContent && llmsContent.trim().length > 0) {
    if (/^#\s+\S+/m.test(llmsContent)) {
      llmsValid = true;
      llmsEarned = 16;
      llmsDetails = `llms.txt v\xE1lido con encabezado Markdown en ${llmsPath}.`;
    } else {
      llmsEarned = 10;
      llmsDetails = `${llmsPath} existe pero carece de encabezado principal Markdown (# T\xEDtulo).`;
      issues.push({
        id: "llms_txt_missing_heading",
        severity: "medium",
        file: llmsPath,
        message: `${llmsPath} no sigue la convenci\xF3n llmstxt.org (# T\xEDtulo al inicio).`,
        fix: `A\xF1ade un encabezado "# Nombre del Sitio" y resumen "> ..." al inicio de ${llmsPath}.`
      });
    }
  } else {
    issues.push({
      id: "missing_llms_txt",
      severity: "high",
      file: hasPublicDir ? "public/llms.txt" : "llms.txt",
      message: "Falta llms.txt en la ra\xEDz p\xFAblica del proyecto.",
      fix: "Crea llms.txt siguiendo llmstxt.org con t\xEDtulo, resumen, enlaces clave y criterios de citaci\xF3n."
    });
  }
  const llmsFullPath = resolvePublicFile("llms-full.txt");
  const llmsFullContent = llmsFullPath ? readFileSafe(realRoot, llmsFullPath) : null;
  let llmsFullValid = false;
  let llmsFullEarned = 0;
  let llmsFullDetails = "No se encontr\xF3 llms-full.txt.";
  if (llmsFullPath && llmsFullContent && llmsFullContent.trim().length > 0) {
    llmsFullValid = true;
    llmsFullEarned = 12;
    llmsFullDetails = `Dossier completo presente en ${llmsFullPath}.`;
  } else {
    issues.push({
      id: "missing_llms_full_txt",
      severity: "medium",
      file: hasPublicDir ? "public/llms-full.txt" : "llms-full.txt",
      message: "Falta llms-full.txt (dossier t\xE9cnico autosuficiente para pipelines RAG).",
      fix: "Genera llms-full.txt con la documentaci\xF3n t\xE9cnica \xEDntegra en Markdown."
    });
  }
  const agentPath = resolvePublicFile(".well-known/agent.json");
  const agentContent = agentPath ? readFileSafe(realRoot, agentPath) : null;
  let agentValid = false;
  let agentEarned = 0;
  let agentDetails = "No se encontr\xF3 .well-known/agent.json.";
  if (agentPath && agentContent !== null) {
    try {
      const parsed = JSON.parse(agentContent);
      const hasIdentity = typeof parsed.name === "string" && parsed.name.trim().length > 0 || typeof parsed.description === "string" && parsed.description.trim().length > 0 || typeof parsed.schema_version === "string" && parsed.schema_version.trim().length > 0;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && hasIdentity) {
        agentValid = true;
        agentEarned = 16;
        agentDetails = `Manifiesto JSON v\xE1lido en ${agentPath}.`;
      } else {
        agentEarned = 4;
        agentDetails = `${agentPath} es JSON v\xE1lido pero carece de campos m\xEDnimos (name/description/schema_version).`;
        issues.push({
          id: "invalid_agent_json",
          severity: "critical",
          file: agentPath,
          message: `${agentPath} no incluye campos m\xEDnimos (schema_version, name, description).`,
          fix: `Completa ${agentPath} con schema_version "1.0", name, description y enlaces a llms.txt.`
        });
      }
    } catch {
      agentEarned = 4;
      agentDetails = `${agentPath} contiene JSON inv\xE1lido o malformado.`;
      issues.push({
        id: "invalid_agent_json",
        severity: "critical",
        file: agentPath,
        message: `${agentPath} contiene JSON malformado (error de sintaxis).`,
        fix: `Corrige la sintaxis JSON en ${agentPath} y valida con python3 -m json.tool.`
      });
    }
  } else {
    issues.push({
      id: "missing_agent_json",
      severity: "high",
      file: hasPublicDir ? "public/.well-known/agent.json" : ".well-known/agent.json",
      message: "Falta .well-known/agent.json para descubrimiento ag\xE9ntico estructurado.",
      fix: 'Crea .well-known/agent.json con schema_version "1.0", name, description, llms_txt y ecosystem.'
    });
  }
  const hasWellKnownDir = isDirSafe(realRoot, ".well-known") || isDirSafe(realRoot, "public/.well-known");
  const hasNojekyll = isFileSafe(realRoot, ".nojekyll") || isFileSafe(realRoot, "public/.nojekyll");
  const configYml = readFileSafe(realRoot, "_config.yml");
  const isGhPages = detectedStacks.includes("github_pages");
  let ghVisEarned = 12;
  let ghVisValid = true;
  let ghVisPath = hasNojekyll ? ".nojekyll" : configYml !== null ? "_config.yml" : null;
  let ghVisDetails = "Sin riesgo de ocultaci\xF3n Jekyll para .well-known/.";
  if (isGhPages && hasWellKnownDir) {
    const hasIncludeWellKnown = configYml !== null && yamlHasWellKnownInclude(configYml);
    if (hasNojekyll || hasIncludeWellKnown) {
      ghVisEarned = 12;
      ghVisValid = true;
      ghVisDetails = hasIncludeWellKnown ? '_config.yml incluye ".well-known" expl\xEDcitamente para Jekyll.' : ".nojekyll presente en ra\xEDz: Jekyll desactivado, .well-known/ ser\xE1 publicado.";
    } else {
      ghVisEarned = 0;
      ghVisValid = false;
      ghVisPath = configYml !== null ? "_config.yml" : ".nojekyll";
      ghVisDetails = 'GitHub Pages + .well-known/ detectados sin .nojekyll ni include: [".well-known"] en _config.yml.';
      issues.push({
        id: "missing_nojekyll_or_jekyll_include",
        severity: "critical",
        file: configYml !== null ? "_config.yml" : ".nojekyll",
        message: 'Jekyll oculta directorios con punto inicial (.well-known/) y provocar\xE1 HTTP 404 en /.well-known/agent.json porque falta .nojekyll o include: [".well-known"] en _config.yml.',
        fix: 'A\xF1ade `include:\n  - ".well-known"` en _config.yml (recomendado si usas Jekyll) o crea un fichero vac\xEDo .nojekyll en la ra\xEDz.'
      });
    }
  }
  if (isGhPages && configYml !== null && !hasNojekyll && (isDirSafe(realRoot, "docs") || isFileSafe(realRoot, "README.md")) && !yamlHasExcludeEntries(configYml)) {
    issues.push({
      id: "jekyll_missing_exclude_docs_readme",
      severity: "low",
      file: "_config.yml",
      message: "Existen docs/ o README.md junto a _config.yml sin directiva exclude; ejemplos Liquid ({{ ... }}) podr\xEDan provocar Liquid Exception en GitHub Pages.",
      fix: 'A\xF1ade `exclude:\n  - "README.md"\n  - "docs"` en _config.yml.'
    });
  }
  const staticHtmlPath = findFirstExistingFile(realRoot, ["index.html", "public/index.html"]);
  const layoutCandidates = [
    "app/layout.tsx",
    "app/layout.jsx",
    "src/app/layout.tsx",
    "src/app/layout.jsx",
    "src/layouts/Layout.astro",
    "src/layouts/BaseLayout.astro",
    "layout/theme.liquid"
  ];
  const layoutDirAstro = listDirSafe(realRoot, "src/layouts").filter((f) => f.endsWith(".astro")).map((f) => path.posix.join("src/layouts", f));
  const layoutPath = findFirstExistingFile(realRoot, [...layoutCandidates, ...layoutDirAstro]);
  const inspectedPath = staticHtmlPath ?? layoutPath;
  const inspectedContent = inspectedPath ? readFileSafe(realRoot, inspectedPath) : null;
  const isSsrCmsFramework = detectedStacks.some(
    (s) => ["nextjs", "astro", "wordpress", "shopify"].includes(s)
  );
  let canonical = false;
  let jsonLdValid = false;
  let ogImage = false;
  let alternateLlms = false;
  let visibleTextChars = 0;
  let htmlEarned = 0;
  let htmlValid = false;
  let htmlDetails = "No se encontr\xF3 index.html ni layout ra\xEDz para inspeccionar metadatos.";
  if (inspectedPath && inspectedContent !== null) {
    const isTemplated = !inspectedPath.endsWith(".html");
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
            id: "sparse_static_html_with_llms_fallback",
            severity: "medium",
            file: staticHtmlPath,
            message: `${staticHtmlPath} tiene poco texto est\xE1tico visible (${visibleTextChars} chars), aunque cuenta con fallback llms.txt + JSON-LD v\xE1lido.`,
            fix: "Considera exponer un bloque <main> sem\xE1ntico o <noscript> resumido para crawlers sin JavaScript."
          });
        } else {
          issues.push({
            id: "csr_spa_invisible_to_bots",
            severity: "high",
            file: staticHtmlPath,
            message: `${staticHtmlPath} parece una SPA Client-Side Rendering (< 200 chars visibles: ${visibleTextChars}) sin respaldo completo de llms.txt + JSON-LD.`,
            fix: 'A\xF1ade SSR/prerender o proporciona llms.txt + JSON-LD v\xE1lido + enlace <link rel="alternate" type="text/plain" href="/llms.txt">.'
          });
        }
      } else {
        htmlEarned += alternateLlms ? 4 : 2;
      }
    } else {
      htmlEarned += alternateLlms ? 4 : 2;
    }
    const metaSeverity = isSsrCmsFramework && !staticHtmlPath ? "medium" : "medium";
    if (!canonical) {
      issues.push({
        id: "missing_canonical_tag",
        severity: metaSeverity,
        file: inspectedPath,
        message: `Falta <link rel="canonical" href="..."> en ${inspectedPath}.`,
        fix: `A\xF1ade <link rel="canonical" href="https://tu-dominio/"> dentro de <head> en ${inspectedPath}.`
      });
    }
    if (!jsonLdValid) {
      issues.push({
        id: "missing_or_invalid_json_ld",
        severity: metaSeverity,
        file: inspectedPath,
        message: `Falta bloque v\xE1lido <script type="application/ld+json"> en ${inspectedPath}.`,
        fix: `Inserta JSON-LD Schema.org v\xE1lido en ${inspectedPath} con @context, @type y @id can\xF3nico.`
      });
    }
    if (!ogImage) {
      issues.push({
        id: "missing_og_image",
        severity: "low",
        file: inspectedPath,
        message: `Falta <meta property="og:image"> en ${inspectedPath}.`,
        fix: `A\xF1ade <meta property="og:image" content="https://tu-dominio/og.png"> en ${inspectedPath}.`
      });
    }
    if (!alternateLlms) {
      issues.push({
        id: "missing_alternate_llms_link",
        severity: "low",
        file: inspectedPath,
        message: `Falta <link rel="alternate" type="text/plain" href="/llms.txt"> en ${inspectedPath}.`,
        fix: `A\xF1ade <link rel="alternate" type="text/plain" title="LLMs.txt" href="/llms.txt"> en ${inspectedPath}.`
      });
    }
    htmlValid = canonical && jsonLdValid && ogImage;
    htmlDetails = `Inspeccionado ${inspectedPath}: canonical=${canonical}, json_ld=${jsonLdValid}, og:image=${ogImage}, alternate_llms=${alternateLlms}, texto_visible=${visibleTextChars} chars.`;
  } else if (isSsrCmsFramework) {
    htmlEarned = 8;
    htmlValid = true;
    htmlDetails = `Stack din\xE1mico (${detectedStacks.join(", ")}) sin index.html est\xE1tico en ra\xEDz; metadatos <head> generados en runtime.`;
    issues.push({
      id: "ssr_dynamic_head_advisory",
      severity: "low",
      file: ".",
      message: "No se encontr\xF3 index.html est\xE1tico ni layout est\xE1ndar; verifica en vivo que SSR emita canonical, JSON-LD y og:image.",
      fix: "Ejecuta audit_live_domain tras el despliegue para verificar las etiquetas reales renderizadas en el primer byte HTML."
    });
  } else {
    issues.push({
      id: "missing_html_root",
      severity: "medium",
      file: "index.html",
      message: "No se encontr\xF3 index.html ni plantilla layout para verificar metadatos SEO/GEO.",
      fix: "Asegura que el HTML principal incluye canonical, JSON-LD, og:image y enlace a /llms.txt."
    });
  }
  if (detectedStacks.includes("vercel")) {
    const vercelRaw = readFileSafe(realRoot, "vercel.json");
    if (vercelRaw) {
      try {
        const vercelCfg = JSON.parse(vercelRaw);
        const catchAllShadows = (vercelCfg.rewrites ?? []).some((rw) => {
          const src = rw.source ?? "";
          const isCatchAll = src === "/(.*)" || src === "/:path*" || src === "/(.*)?";
          const excludesGeo = /llms/.test(src) || /\.well-known/.test(src) || /robots/.test(src);
          return isCatchAll && !excludesGeo && (rw.destination ?? "").includes("index.html");
        });
        if (catchAllShadows) {
          issues.push({
            id: "vercel_catchall_shadows_discovery",
            severity: "medium",
            file: "vercel.json",
            message: "El rewrite catch-all en vercel.json puede capturar /llms.txt, /robots.txt o /.well-known/ devolviendo index.html.",
            fix: "Excluye .well-known/, llms.txt, llms-full.txt, robots.txt y sitemap.xml en la expresi\xF3n source del rewrite."
          });
        }
      } catch {
        issues.push({
          id: "invalid_vercel_json",
          severity: "medium",
          file: "vercel.json",
          message: "vercel.json contiene JSON inv\xE1lido.",
          fix: "Valida y corrige la sintaxis JSON de vercel.json."
        });
      }
    }
  }
  if (detectedStacks.includes("nginx")) {
    const nginxCandidates = [
      "nginx.conf",
      ...listDirSafe(realRoot, ".").filter((f) => /\.nginx\.conf$/i.test(f)),
      ...listDirSafe(realRoot, "conf.d").map((f) => path.posix.join("conf.d", f)),
      ...listDirSafe(realRoot, "sites-available").map((f) => path.posix.join("sites-available", f))
    ];
    for (const nf of nginxCandidates) {
      const nContent = readFileSafe(realRoot, nf);
      if (nContent && /try_files[^;]*\/index\.html\s*;/.test(nContent) && (!/\.well-known/.test(nContent) || !/llms/.test(nContent))) {
        issues.push({
          id: "nginx_try_files_spa_fallback",
          severity: "medium",
          file: nf,
          message: `${nf} usa try_files hacia /index.html sin bloques expl\xEDcitos "=404" para /.well-known/ o /llms*.txt.`,
          fix: "A\xF1ade bloques location ^~ /.well-known/ y location = /llms.txt con try_files $uri =404;."
        });
        break;
      }
    }
  }
  if (detectedStacks.includes("caddy")) {
    const caddyCandidates = [
      "Caddyfile",
      ...listDirSafe(realRoot, ".").filter((f) => /\.caddy$/i.test(f))
    ];
    for (const cf of caddyCandidates) {
      const cContent = readFileSafe(realRoot, cf);
      if (cContent && /\/\.well-known\/\*/.test(cContent) && /application\/json/i.test(cContent)) {
        issues.push({
          id: "caddy_wellknown_wildcard_acme_risk",
          severity: "medium",
          file: cf,
          message: `${cf} aplica cabeceras JSON sobre /.well-known/*, lo que puede interferir con /.well-known/acme-challenge/* para TLS.`,
          fix: "Limita el matcher en Caddyfile a path /.well-known/agent.json."
        });
        break;
      }
    }
  }
  const score = robotsEarned + sitemapEarned + llmsEarned + llmsFullEarned + agentEarned + ghVisEarned + htmlEarned;
  const criticalCount = issues.filter((i) => i.severity === "critical").length;
  const highCount = issues.filter((i) => i.severity === "high").length;
  let status;
  if (criticalCount > 0 || score < 50) {
    status = "FAIL";
  } else if (criticalCount === 0 && highCount === 0 && score >= 80) {
    status = "PASS";
  } else {
    status = "WARN";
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
        details: robotsDetails
      },
      sitemap_xml: {
        present: Boolean(sitemapPath),
        valid: sitemapValid,
        path: sitemapPath,
        weight: 12,
        earned: sitemapEarned,
        details: sitemapDetails
      },
      llms_txt: {
        present: Boolean(llmsPath),
        valid: llmsValid,
        path: llmsPath,
        weight: 16,
        earned: llmsEarned,
        details: llmsDetails
      },
      llms_full_txt: {
        present: Boolean(llmsFullPath),
        valid: llmsFullValid,
        path: llmsFullPath,
        weight: 12,
        earned: llmsFullEarned,
        details: llmsFullDetails
      },
      agent_json: {
        present: Boolean(agentPath),
        valid: agentValid,
        path: agentPath,
        weight: 16,
        earned: agentEarned,
        details: agentDetails
      },
      github_pages_wellknown_visibility: {
        present: Boolean(ghVisPath),
        valid: ghVisValid,
        path: ghVisPath,
        weight: 12,
        earned: ghVisEarned,
        details: ghVisDetails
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
        visible_text_chars: visibleTextChars
      }
    },
    robots_summary: robotsSummary,
    issues,
    privacy_guarantee: "100% local (0 bytes out)"
  };
}

// src/auditor.ts
import dns from "node:dns/promises";
import net from "node:net";
var MAX_REDIRECTS = 5;
var MAX_BODY_BYTES = 2 * 1024 * 1024;
var NEUTRAL_USER_AGENT = "ai-discovery-mcp/1.0 (+https://geo.fenix.ninja/)";
var CORE_BOTS = ["GPTBot", "ClaudeBot", "ChatGPT-User", "Claude-User"];
var EXTENDED_BOTS = ["OAI-SearchBot", "PerplexityBot"];
function isPrivateIpv4(ip) {
  const parts = ip.split(".").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224) return true;
  return false;
}
function expandIpv6(ip) {
  const zoneIdx = ip.indexOf("%");
  const clean = (zoneIdx === -1 ? ip : ip.slice(0, zoneIdx)).toLowerCase();
  const halves = clean.split("::");
  if (halves.length > 2) return null;
  const parsePart = (part) => {
    if (!part) return [];
    const tokens = part.split(":");
    const out = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const tok = tokens[i];
      if (tok.includes(".")) {
        if (i !== tokens.length - 1) return null;
        const octets = tok.split(".").map((o) => Number.parseInt(o, 10));
        if (octets.length !== 4 || octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
          return null;
        }
        out.push((octets[0] << 8 | octets[1]).toString(16).padStart(4, "0"));
        out.push((octets[2] << 8 | octets[3]).toString(16).padStart(4, "0"));
      } else {
        if (!/^[0-9a-f]{1,4}$/i.test(tok)) return null;
        out.push(tok.padStart(4, "0"));
      }
    }
    return out;
  };
  const left = parsePart(halves[0]);
  const right = halves.length === 2 ? parsePart(halves[1]) : [];
  if (!left || !right) return null;
  if (halves.length === 1) {
    return left.length === 8 ? left : null;
  }
  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...Array(missing).fill("0000"), ...right];
}
function isPrivateIpv6(ip) {
  const lower = ip.toLowerCase();
  if (lower.startsWith("::ffff:")) {
    return true;
  }
  const groups = expandIpv6(lower);
  if (!groups) return true;
  const joined = groups.join(":");
  if (joined === "0000:0000:0000:0000:0000:0000:0000:0000") return true;
  if (joined === "0000:0000:0000:0000:0000:0000:0000:0001") return true;
  if (joined.startsWith("0000:0000:0000:0000:0000:ffff:")) return true;
  const first = Number.parseInt(groups[0], 16);
  if ((first & 65024) === 64512) return true;
  if ((first & 65472) === 65152) return true;
  if ((first & 65280) === 65280) return true;
  return false;
}
function isPrivateOrBlockedIp(ip) {
  const ipVer = net.isIP(ip);
  if (ipVer === 4) return isPrivateIpv4(ip);
  if (ipVer === 6) return isPrivateIpv6(ip);
  return false;
}
function assertPublicTargetUrl(urlObj, allowPrivateHosts) {
  if (urlObj.protocol !== "http:" && urlObj.protocol !== "https:") {
    throw new Error(
      `Esquema no permitido (${urlObj.protocol}): solo se aceptan URLs http:// o https://.`
    );
  }
  if (urlObj.username !== "" || urlObj.password !== "") {
    throw new Error(
      "URL rechazada por seguridad: no se permiten credenciales embebidas (user:pass@host)."
    );
  }
  const hostname = urlObj.hostname.replace(/^\[|\]$/g, "").replace(/\.+$/, "").toLowerCase();
  if (!hostname) {
    throw new Error("Hostname vac\xEDo o inv\xE1lido en la URL objetivo.");
  }
  if (allowPrivateHosts) {
    return;
  }
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal") || hostname.endsWith(".localdomain")) {
    throw new Error(
      `Destino bloqueado por protecci\xF3n SSRF (${hostname}): no se permiten hosts locales o internos.`
    );
  }
  if (/^\d+$/.test(hostname) || /^0x[0-9a-f]+$/i.test(hostname)) {
    throw new Error(
      `Destino bloqueado por protecci\xF3n SSRF (${hostname}): formato num\xE9rico de IP no permitido.`
    );
  }
  const ipVer = net.isIP(hostname);
  if (ipVer !== 0 && isPrivateOrBlockedIp(hostname)) {
    throw new Error(
      `Destino bloqueado por protecci\xF3n SSRF (${hostname}): direcci\xF3n IP privada, loopback o link-local.`
    );
  }
}
async function assertResolvedDnsPublic(urlObj, allowPrivateHosts, hasCustomFetch) {
  if (allowPrivateHosts || hasCustomFetch) return;
  const hostname = urlObj.hostname.replace(/^\[|\]$/g, "").replace(/\.+$/, "").toLowerCase();
  if (!hostname || net.isIP(hostname) !== 0) return;
  try {
    const records = await dns.lookup(hostname, { all: true });
    for (const rec of records) {
      if (isPrivateOrBlockedIp(rec.address)) {
        throw new Error(
          `Destino bloqueado por protecci\xF3n SSRF: ${hostname} resuelve a IP privada/interna (${rec.address}).`
        );
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("SSRF")) {
      throw err;
    }
  }
}
function normalizeTargetDomain(rawDomain) {
  const trimmed = rawDomain.trim();
  if (!trimmed) {
    throw new Error("El par\xE1metro domain es obligatorio.");
  }
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`URL o dominio inv\xE1lido: "${rawDomain}".`);
  }
  return parsed;
}
async function readBoundedBody(res) {
  if (res.body && typeof res.body.getReader === "function") {
    const reader = res.body.getReader();
    const chunks = [];
    let totalBytes = 0;
    let truncated = false;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        if (totalBytes + value.byteLength > MAX_BODY_BYTES) {
          const remaining = MAX_BODY_BYTES - totalBytes;
          if (remaining > 0) {
            chunks.push(value.subarray(0, remaining));
            totalBytes += remaining;
          }
          truncated = true;
          await reader.cancel().catch(() => {
          });
          break;
        }
        chunks.push(value);
        totalBytes += value.byteLength;
      }
    } finally {
      reader.releaseLock();
    }
    const combined = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return {
      text: new TextDecoder("utf-8").decode(combined),
      truncated
    };
  }
  const raw = await res.text();
  if (Buffer.byteLength(raw, "utf-8") > MAX_BODY_BYTES) {
    return {
      text: Buffer.from(raw, "utf-8").subarray(0, MAX_BODY_BYTES).toString("utf-8"),
      truncated: true
    };
  }
  return { text: raw, truncated: false };
}
async function safeFetchManualRedirects(targetUrl, userAgent, timeoutMs, fetchFn, allowPrivateHosts, hasCustomFetch) {
  let currentUrl = new URL(targetUrl);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    assertPublicTargetUrl(currentUrl, allowPrivateHosts);
    await assertResolvedDnsPublic(currentUrl, allowPrivateHosts, hasCustomFetch);
    let res;
    try {
      res = await fetchFn(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        headers: {
          "User-Agent": userAgent,
          Accept: "text/html,application/xhtml+xml,application/json,text/plain,application/xml,*/*;q=0.8"
        },
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (err) {
      return {
        ok: false,
        status: 0,
        finalUrl: currentUrl.toString(),
        headers: new Headers(),
        contentType: "",
        body: "",
        truncated: false,
        error: err instanceof Error ? err.message : String(err)
      };
    }
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      await res.body?.cancel().catch(() => {
      });
      if (!location) {
        return {
          ok: false,
          status: res.status,
          finalUrl: currentUrl.toString(),
          headers: res.headers,
          contentType: res.headers.get("content-type") ?? "",
          body: "",
          truncated: false,
          error: `Redirecci\xF3n HTTP ${res.status} sin cabecera Location.`
        };
      }
      if (hop === MAX_REDIRECTS) {
        return {
          ok: false,
          status: res.status,
          finalUrl: currentUrl.toString(),
          headers: res.headers,
          contentType: res.headers.get("content-type") ?? "",
          body: "",
          truncated: false,
          error: `L\xEDmite m\xE1ximo de redirecciones excedido (> ${MAX_REDIRECTS}).`
        };
      }
      let nextUrl;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        return {
          ok: false,
          status: res.status,
          finalUrl: currentUrl.toString(),
          headers: res.headers,
          contentType: "",
          body: "",
          truncated: false,
          error: `Cabecera Location inv\xE1lida en redirecci\xF3n: ${location}`
        };
      }
      assertPublicTargetUrl(nextUrl, allowPrivateHosts);
      currentUrl = nextUrl;
      continue;
    }
    const { text, truncated } = await readBoundedBody(res);
    const contentType = res.headers.get("content-type") ?? "";
    return {
      ok: res.status >= 200 && res.status < 300,
      status: res.status,
      finalUrl: currentUrl.toString(),
      headers: res.headers,
      contentType,
      body: text,
      truncated
    };
  }
  return {
    ok: false,
    status: 0,
    finalUrl: currentUrl.toString(),
    headers: new Headers(),
    contentType: "",
    body: "",
    truncated: false,
    error: "Flujo de redirecciones terminado inesperadamente."
  };
}
function parseTagAttributes(tagStr) {
  const attrs = {};
  const attrRegex = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match;
  while ((match = attrRegex.exec(tagStr)) !== null) {
    const key = match[1].toLowerCase();
    const val = (match[2] ?? match[3] ?? match[4] ?? "").trim();
    attrs[key] = val;
  }
  return attrs;
}
function extractHtmlSignals(html) {
  let canonicalUrl = null;
  let alternateLlmsHref = null;
  let ogImageUrl = null;
  let jsonLdValid = false;
  let jsonLdHasSchemaContext = false;
  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const attrs = parseTagAttributes(tag);
    const relTokens = (attrs["rel"] ?? "").toLowerCase().split(/\s+/);
    const href = attrs["href"] ?? "";
    const type = (attrs["type"] ?? "").toLowerCase();
    if (relTokens.includes("canonical") && href) {
      canonicalUrl = href;
    }
    if (relTokens.includes("alternate") && (type.includes("text/plain") || type.includes("text/markdown") || /llms(?:-full)?\.txt/i.test(href))) {
      alternateLlmsHref = href;
    }
  }
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const attrs = parseTagAttributes(tag);
    const prop = (attrs["property"] ?? "").toLowerCase();
    const name = (attrs["name"] ?? "").toLowerCase();
    const content = attrs["content"] ?? "";
    if ((prop === "og:image" || name === "og:image") && content) {
      ogImageUrl = content;
    }
  }
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let scriptMatch;
  while ((scriptMatch = scriptRegex.exec(html)) !== null) {
    const attrs = parseTagAttributes(`<script ${scriptMatch[1]}>`);
    const type = (attrs["type"] ?? "").toLowerCase();
    if (type !== "application/ld+json") continue;
    const rawJson = scriptMatch[2].trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed && typeof parsed === "object") {
        jsonLdValid = true;
        if (Boolean(parsed["@context"]) && (Boolean(parsed["@type"]) || Array.isArray(parsed["@graph"]))) {
          jsonLdHasSchemaContext = true;
        }
      }
    } catch {
    }
  }
  const visibleText = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ").replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return {
    canonicalUrl,
    alternateLlmsHref,
    ogImageUrl,
    jsonLdValid,
    jsonLdHasSchemaContext,
    visibleTextChars: visibleText.length
  };
}
function isHtmlContentType(ct) {
  return /\btext\/html\b|\bapplication\/xhtml\+xml\b/i.test(ct);
}
function detectEdgeWafBlock(res) {
  const cfMitigated = res.headers.get("cf-mitigated");
  if (cfMitigated) {
    return {
      blocked: true,
      cfMitigated,
      reason: `Cabecera cf-mitigated: ${cfMitigated} (HTTP ${res.status})`
    };
  }
  if (res.status === 403 || res.status === 401 || res.status === 429 || res.status === 503) {
    return {
      blocked: true,
      cfMitigated: null,
      reason: `HTTP ${res.status} en el edge/WAF`
    };
  }
  if (/Just a moment\.\.\.|\/cdn-cgi\/challenge-platform|Attention Required!\s*\|\s*Cloudflare/i.test(
    res.body
  )) {
    return {
      blocked: true,
      cfMitigated: null,
      reason: `P\xE1gina de reto/challenge Cloudflare detectada (HTTP ${res.status})`
    };
  }
  return {
    blocked: false,
    cfMitigated: null,
    reason: `HTTP ${res.status}`
  };
}
async function auditLiveDomain(input, options) {
  const timeoutMs = Math.min(2e4, Math.max(1e3, input.timeout_ms ?? 8e3));
  const allowPrivateHosts = options?.allowPrivateHosts ?? process.env.AI_DISCOVERY_ALLOW_LOCALHOST === "1";
  const hasCustomFetch = Boolean(options?.fetchImpl);
  const fetchFn = options?.fetchImpl ?? globalThis.fetch;
  const initialUrl = normalizeTargetDomain(input.domain);
  assertPublicTargetUrl(initialUrl, allowPrivateHosts);
  const normalizedOrigin = initialUrl.origin;
  const [homeRes, robotsRes, sitemapRes, llmsRes, llmsFullRes, agentRes] = await Promise.all([
    safeFetchManualRedirects(
      `${normalizedOrigin}/`,
      NEUTRAL_USER_AGENT,
      timeoutMs,
      fetchFn,
      allowPrivateHosts,
      hasCustomFetch
    ),
    safeFetchManualRedirects(
      `${normalizedOrigin}/robots.txt`,
      NEUTRAL_USER_AGENT,
      timeoutMs,
      fetchFn,
      allowPrivateHosts,
      hasCustomFetch
    ),
    safeFetchManualRedirects(
      `${normalizedOrigin}/sitemap.xml`,
      NEUTRAL_USER_AGENT,
      timeoutMs,
      fetchFn,
      allowPrivateHosts,
      hasCustomFetch
    ),
    safeFetchManualRedirects(
      `${normalizedOrigin}/llms.txt`,
      NEUTRAL_USER_AGENT,
      timeoutMs,
      fetchFn,
      allowPrivateHosts,
      hasCustomFetch
    ),
    safeFetchManualRedirects(
      `${normalizedOrigin}/llms-full.txt`,
      NEUTRAL_USER_AGENT,
      timeoutMs,
      fetchFn,
      allowPrivateHosts,
      hasCustomFetch
    ),
    safeFetchManualRedirects(
      `${normalizedOrigin}/.well-known/agent.json`,
      NEUTRAL_USER_AGENT,
      timeoutMs,
      fetchFn,
      allowPrivateHosts,
      hasCustomFetch
    )
  ]);
  const allProbeBots = [...CORE_BOTS, ...EXTENDED_BOTS];
  const probeResponses = await Promise.all(
    allProbeBots.map(async (botUa) => ({
      botUa,
      res: await safeFetchManualRedirects(
        `${normalizedOrigin}/`,
        `${botUa}/1.0`,
        timeoutMs,
        fetchFn,
        allowPrivateHosts,
        hasCustomFetch
      )
    }))
  );
  const allHeaders = [homeRes.headers, robotsRes.headers, ...probeResponses.map((p) => p.res.headers)];
  const cloudflareDetected = allHeaders.some((h) => {
    const server = (h.get("server") ?? "").toLowerCase();
    return server.includes("cloudflare") || Boolean(h.get("cf-ray")) || Boolean(h.get("cf-cache-status")) || Boolean(h.get("cf-mitigated"));
  });
  const homeIsHtml = homeRes.ok && (isHtmlContentType(homeRes.contentType) || /<html\b/i.test(homeRes.body));
  const htmlSignals = homeIsHtml ? extractHtmlSignals(homeRes.body) : {
    canonicalUrl: null,
    alternateLlmsHref: null,
    ogImageUrl: null,
    jsonLdValid: false,
    jsonLdHasSchemaContext: false,
    visibleTextChars: 0
  };
  const robotsValidFile = robotsRes.ok && !isHtmlContentType(robotsRes.contentType) && !/^\s*<!doctype\s+html/i.test(robotsRes.body);
  const robotsMatrix = robotsValidFile ? checkRobotsMatrix({ robots_txt: robotsRes.body, target_path: "/" }) : null;
  const cfManagedRobotsDetected = Boolean(
    robotsMatrix?.cloudflare_managed_detected || robotsValidFile && /(managed by cloudflare|bot preference sync|ai crawl control|content-signal\s*:)/i.test(
      robotsRes.body
    )
  );
  const robotsBotMap = new Map(
    (robotsMatrix?.bots ?? []).map((b) => [b.user_agent, b.allowed])
  );
  const edgeBlocksDetected = [];
  const botProbes = probeResponses.map(({ botUa, res }) => {
    const isCore = CORE_BOTS.includes(botUa);
    const robotsAllowed = robotsMatrix ? robotsBotMap.get(botUa) ?? true : true;
    if (res.error || res.status === 0) {
      return {
        user_agent: botUa,
        core_mandatory: isCore,
        robots_txt_allowed: robotsAllowed,
        http_status: res.status || null,
        cf_mitigated: res.headers.get("cf-mitigated"),
        edge_blocked: false,
        status: "ERROR",
        evidence: res.error ?? "Error de red al consultar el origen."
      };
    }
    const edgeCheck = detectEdgeWafBlock(res);
    if (edgeCheck.blocked) {
      edgeBlocksDetected.push(botUa);
      return {
        user_agent: botUa,
        core_mandatory: isCore,
        robots_txt_allowed: robotsAllowed,
        http_status: res.status,
        cf_mitigated: edgeCheck.cfMitigated,
        edge_blocked: true,
        status: "BLOCKED_BY_EDGE_WAF",
        evidence: edgeCheck.reason
      };
    }
    if (!robotsAllowed) {
      return {
        user_agent: botUa,
        core_mandatory: isCore,
        robots_txt_allowed: false,
        http_status: res.status,
        cf_mitigated: null,
        edge_blocked: false,
        status: "BLOCKED_BY_ROBOTS",
        evidence: `Edge HTTP ${res.status}, pero bloqueado por robots.txt (Disallow).`
      };
    }
    return {
      user_agent: botUa,
      core_mandatory: isCore,
      robots_txt_allowed: true,
      http_status: res.status,
      cf_mitigated: null,
      edge_blocked: false,
      status: res.ok ? "ALLOW" : "ERROR",
      evidence: res.ok ? `HTTP ${res.status} en el edge + permitido en robots.txt.` : `HTTP ${res.status} inesperado.`
    };
  });
  const checks = [];
  const fixes = [];
  let htmlEarned = 0;
  let htmlStatus = "FAIL";
  if (homeRes.ok && homeIsHtml) {
    if (htmlSignals.visibleTextChars >= 250) {
      htmlEarned = 12;
      htmlStatus = "PASS";
    } else {
      htmlEarned = 6;
      htmlStatus = "WARN";
      fixes.push({
        priority: "P1",
        issue: `HTML inicial escaso (${htmlSignals.visibleTextChars} chars visibles sin JS)`,
        steps: [
          "Habilitar SSR/SSG/prerender para entregar t\xEDtulo, H1 y resumen en el primer byte HTML.",
          'Mantener <link rel="alternate" type="text/plain" href="/llms.txt"> en <head>.'
        ],
        verify_cmd: `curl -s ${normalizedOrigin}/ | grep -iE "<h1|canonical|llms.txt"`
      });
    }
  } else {
    fixes.push({
      priority: "P0",
      issue: `P\xE1gina principal inaccesible o no HTML (${homeRes.error ?? `HTTP ${homeRes.status}`})`,
      steps: [
        "Verificar DNS, TLS y que GET / responda HTTP 200 text/html."
      ],
      verify_cmd: `curl -i ${normalizedOrigin}/ | head -n 15`
    });
  }
  checks.push({
    id: "html_reachable_ssr",
    label: "HTML accesible y contenido SSR sin JS",
    weight: 12,
    earned: htmlEarned,
    status: htmlStatus,
    evidence: homeRes.ok ? `HTTP ${homeRes.status} (${homeRes.contentType || "sin Content-Type"}), ${htmlSignals.visibleTextChars} chars visibles sin JS.` : `Fallo en GET /: ${homeRes.error ?? `HTTP ${homeRes.status}`}`,
    fix: "Entregar HTML sem\xE1ntico >= 250 chars en el primer byte HTTP 200."
  });
  const canonicalIsHttp = Boolean(
    htmlSignals.canonicalUrl && /^https?:\/\//i.test(htmlSignals.canonicalUrl)
  );
  const canonicalEarned = canonicalIsHttp ? 8 : htmlSignals.canonicalUrl ? 4 : 0;
  const canonicalStatus = canonicalIsHttp ? "PASS" : htmlSignals.canonicalUrl ? "WARN" : "FAIL";
  if (canonicalStatus !== "PASS") {
    fixes.push({
      priority: "P1",
      issue: 'Etiqueta <link rel="canonical"> ausente o sin URL http(s) absoluta',
      steps: [
        `A\xF1adir <link rel="canonical" href="${normalizedOrigin}/"> dentro de <head>.`
      ],
      verify_cmd: `curl -s ${normalizedOrigin}/ | grep -i canonical`
    });
  }
  checks.push({
    id: "canonical_tag",
    label: "Etiqueta canonical absoluta",
    weight: 8,
    earned: canonicalEarned,
    status: canonicalStatus,
    evidence: htmlSignals.canonicalUrl ? `canonical="${htmlSignals.canonicalUrl}"` : 'No se encontr\xF3 <link rel="canonical"> en el HTML inicial.',
    fix: `Declarar <link rel="canonical" href="${normalizedOrigin}/"> en <head>.`
  });
  const jsonLdEarned = htmlSignals.jsonLdValid ? htmlSignals.jsonLdHasSchemaContext ? 10 : 8 : 0;
  const jsonLdStatus = jsonLdEarned === 10 ? "PASS" : jsonLdEarned > 0 ? "WARN" : "FAIL";
  if (jsonLdStatus !== "PASS") {
    fixes.push({
      priority: "P1",
      issue: "JSON-LD Schema.org ausente, inv\xE1lido o incompleto",
      steps: [
        'Insertar <script type="application/ld+json"> con @context "https://schema.org", @type y @id can\xF3nico.'
      ],
      verify_cmd: `curl -s ${normalizedOrigin}/ | grep -i "application/ld+json"`
    });
  }
  checks.push({
    id: "json_ld",
    label: "Datos estructurados JSON-LD Schema.org",
    weight: 10,
    earned: jsonLdEarned,
    status: jsonLdStatus,
    evidence: htmlSignals.jsonLdValid ? htmlSignals.jsonLdHasSchemaContext ? "JSON-LD v\xE1lido con @context y @type/@graph." : "JSON-LD parseable pero falta @context o @type/@graph." : 'No se encontr\xF3 bloque <script type="application/ld+json"> parseable.',
    fix: "A\xF1adir bloque JSON-LD v\xE1lido con @context, @type/@graph y @id unificado."
  });
  const hasOgImage = Boolean(htmlSignals.ogImageUrl);
  if (!hasOgImage) {
    fixes.push({
      priority: "P2",
      issue: "Falta meta og:image para tarjetas sociales y previews de agentes",
      steps: [`A\xF1adir <meta property="og:image" content="${normalizedOrigin}/og-image.png"> en <head>.`],
      verify_cmd: `curl -s ${normalizedOrigin}/ | grep -i "og:image"`
    });
  }
  checks.push({
    id: "og_image",
    label: "Metadato OpenGraph og:image",
    weight: 6,
    earned: hasOgImage ? 6 : 0,
    status: hasOgImage ? "PASS" : "FAIL",
    evidence: htmlSignals.ogImageUrl ? `og:image="${htmlSignals.ogImageUrl}"` : 'No se detect\xF3 <meta property="og:image">.',
    fix: 'Definir <meta property="og:image"> con URL p\xFAblica accesible HTTP 200.'
  });
  if (!robotsValidFile) {
    fixes.push({
      priority: "P0",
      issue: "/robots.txt ausente o devuelto como HTML fallback",
      steps: [
        "Publicar /robots.txt con Content-Type: text/plain; charset=utf-8.",
        "Declarar Allow: / para bots de b\xFAsqueda/IA y enlazar Sitemap."
      ],
      verify_cmd: `curl -i ${normalizedOrigin}/robots.txt`
    });
  }
  checks.push({
    id: "robots_txt",
    label: "Disponibilidad de /robots.txt no HTML",
    weight: 10,
    earned: robotsValidFile ? 10 : 0,
    status: robotsValidFile ? "PASS" : "FAIL",
    evidence: robotsValidFile ? `HTTP ${robotsRes.status} (${robotsRes.contentType}), ${robotsMatrix?.allowed_count ?? 14}/14 bots permitidos (${robotsMatrix?.strategy_detected ?? "OPEN_GEO"}).` : `Fallo en /robots.txt: ${robotsRes.error ?? `HTTP ${robotsRes.status} (${robotsRes.contentType || "sin tipo"})`}`,
    fix: "Servir /robots.txt v\xE1lido con Content-Type text/plain."
  });
  if (cfManagedRobotsDetected) {
    fixes.push({
      priority: "P0",
      issue: "Cloudflare Managed robots.txt / Bot Preference Sync est\xE1 sobrescribiendo tu origen",
      steps: [
        'Cloudflare Dashboard -> Security -> Bots / AI Crawl Control: desactivar "Managed robots.txt" / "Bot Preference Sync".',
        `Cloudflare Caching -> Configuration -> Purge Custom URL: ${normalizedOrigin}/robots.txt`
      ],
      verify_cmd: `curl -s ${normalizedOrigin}/robots.txt`
    });
  }
  checks.push({
    id: "no_cf_managed_robots",
    label: "Sin sobrescritura Cloudflare Managed robots.txt / Bot Preference Sync",
    weight: 8,
    earned: cfManagedRobotsDetected ? 0 : 8,
    status: cfManagedRobotsDetected ? "FAIL" : "PASS",
    evidence: cfManagedRobotsDetected ? `Detectadas se\xF1ales de Cloudflare Managed robots.txt / Bot Preference Sync (${robotsMatrix?.cloudflare_signals.join(", ") || "Content-Signal"}).` : "Sin indicios de sobrescritura autom\xE1tica en /robots.txt.",
    fix: "Desactivar Managed robots.txt / Bot Preference Sync en Cloudflare AI Crawl Control."
  });
  const coreProbes = botProbes.filter((p) => p.core_mandatory);
  const coreEarned = coreProbes.reduce((acc, p) => acc + (p.status === "ALLOW" ? 4 : 0), 0);
  const coreBlockedEdge = coreProbes.filter((p) => p.status === "BLOCKED_BY_EDGE_WAF");
  const coreBlockedRobots = coreProbes.filter((p) => p.status === "BLOCKED_BY_ROBOTS");
  if (coreBlockedEdge.length > 0) {
    const names = coreBlockedEdge.map((b) => b.user_agent).join(", ");
    fixes.push({
      priority: "P0",
      issue: `Bloqueo accidental en Edge/WAF (403/Challenge) contra ${names}`,
      steps: [
        'En Cloudflare Security -> Bots: cambiar "Block AI Bots" a "Do not block" (o permitir bots verificados).',
        "En Security -> WAF -> Custom Rules: a\xF1adir regla Skip Super Bot Fight Mode para ChatGPT-User, Claude-User, OAI-SearchBot y PerplexityBot en GET/HEAD p\xFAblicos."
      ],
      verify_cmd: `curl -s -o /dev/null -w "%{http_code}\\n" -A "ChatGPT-User/1.0" ${normalizedOrigin}/`
    });
  }
  if (coreBlockedRobots.length > 0) {
    const trainingBlocked = coreBlockedRobots.filter(
      (b) => ["GPTBot", "ClaudeBot"].includes(b.user_agent)
    );
    const fetchBlocked = coreBlockedRobots.filter(
      (b) => ["ChatGPT-User", "Claude-User"].includes(b.user_agent)
    );
    if (fetchBlocked.length > 0) {
      fixes.push({
        priority: "P0",
        issue: `robots.txt bloquea fetchers interactivos (${fetchBlocked.map((b) => b.user_agent).join(", ")})`,
        steps: ["A\xF1adir Allow: / para ChatGPT-User y Claude-User en robots.txt para permitir citas bajo demanda."],
        verify_cmd: `curl -s ${normalizedOrigin}/robots.txt`
      });
    } else if (trainingBlocked.length > 0) {
      fixes.push({
        priority: "P2",
        issue: `robots.txt bloquea bots de entrenamiento (${trainingBlocked.map((b) => b.user_agent).join(", ")}) \u2014 posible estrategia dual`,
        steps: [
          "Si es intencional (Dual Strategy), mantener as\xED; si deseas m\xE1xima visibilidad en entrenamiento fundacional (Open GEO), cambiar a Allow: /."
        ],
        verify_cmd: `curl -s ${normalizedOrigin}/robots.txt`
      });
    }
  }
  checks.push({
    id: "bot_access_core_4",
    label: "Acceso efectivo GPTBot, ClaudeBot, ChatGPT-User y Claude-User",
    weight: 16,
    earned: coreEarned,
    status: coreEarned === 16 ? "PASS" : coreEarned >= 8 ? "WARN" : "FAIL",
    evidence: coreProbes.map((p) => `${p.user_agent}: ${p.status} (HTTP ${p.http_status ?? "ERR"})`).join(" | "),
    fix: "Permitir HTTP 200 en el edge y en robots.txt para los agentes requeridos por tu estrategia."
  });
  const sitemapValid = sitemapRes.ok && !isHtmlContentType(sitemapRes.contentType) && /<(urlset|sitemapindex)\b/i.test(sitemapRes.body);
  if (!sitemapValid) {
    fixes.push({
      priority: "P1",
      issue: "/sitemap.xml ausente o XML inv\xE1lido",
      steps: ["Publicar /sitemap.xml UTF-8 v\xE1lido con <urlset> y enlazarlo en /robots.txt."],
      verify_cmd: `curl -i ${normalizedOrigin}/sitemap.xml | head -n 15`
    });
  }
  checks.push({
    id: "sitemap_xml",
    label: "Sitemap XML v\xE1lido (/sitemap.xml)",
    weight: 8,
    earned: sitemapValid ? 8 : 0,
    status: sitemapValid ? "PASS" : "FAIL",
    evidence: sitemapValid ? `HTTP ${sitemapRes.status} XML v\xE1lido (<urlset>/<sitemapindex>).` : `Fallo en /sitemap.xml: ${sitemapRes.error ?? `HTTP ${sitemapRes.status}`}`,
    fix: "Servir /sitemap.xml con Content-Type application/xml y estructura <urlset> v\xE1lida."
  });
  const llmsValid = llmsRes.ok && !isHtmlContentType(llmsRes.contentType) && /\btext\/(plain|markdown)\b/i.test(llmsRes.contentType || "text/plain") && llmsRes.body.trim().length > 0;
  if (!llmsValid) {
    fixes.push({
      priority: "P1",
      issue: "/llms.txt ausente o devuelto como HTML fallback",
      steps: [
        "Publicar /llms.txt siguiendo llmstxt.org con Content-Type: text/plain; charset=utf-8.",
        'Enlazar <link rel="alternate" type="text/plain" href="/llms.txt"> en <head>.'
      ],
      verify_cmd: `curl -i ${normalizedOrigin}/llms.txt`
    });
  }
  checks.push({
    id: "llms_txt",
    label: "\xCDndice ejecutivo /llms.txt (text/plain o text/markdown)",
    weight: 8,
    earned: llmsValid ? 8 : 0,
    status: llmsValid ? "PASS" : "FAIL",
    evidence: llmsValid ? `HTTP ${llmsRes.status} (${llmsRes.contentType}), ${llmsRes.body.trim().length} chars.` : `Fallo en /llms.txt: ${llmsRes.error ?? `HTTP ${llmsRes.status} (${llmsRes.contentType || "sin tipo"})`}`,
    fix: "Servir /llms.txt en texto plano/Markdown sin fallback a index.html."
  });
  const llmsFullValid = llmsFullRes.ok && !isHtmlContentType(llmsFullRes.contentType) && /\btext\/(plain|markdown)\b/i.test(llmsFullRes.contentType || "text/plain") && llmsFullRes.body.trim().length > 0;
  if (!llmsFullValid) {
    fixes.push({
      priority: "P2",
      issue: "/llms-full.txt ausente o devuelto como HTML",
      steps: ["Publicar /llms-full.txt con el dossier t\xE9cnico completo en Markdown."],
      verify_cmd: `curl -i ${normalizedOrigin}/llms-full.txt | head -n 15`
    });
  }
  checks.push({
    id: "llms_full_txt",
    label: "Dossier completo /llms-full.txt",
    weight: 6,
    earned: llmsFullValid ? 6 : 0,
    status: llmsFullValid ? "PASS" : "FAIL",
    evidence: llmsFullValid ? `HTTP ${llmsFullRes.status} (${llmsFullRes.contentType}), ${llmsFullRes.body.trim().length} chars.` : `Fallo en /llms-full.txt: ${llmsFullRes.error ?? `HTTP ${llmsFullRes.status}`}`,
    fix: "Servir /llms-full.txt en text/plain o text/markdown."
  });
  let agentJsonParsed = false;
  let agentHasCorsWildcard = false;
  if (agentRes.ok && !isHtmlContentType(agentRes.contentType)) {
    try {
      const parsed = JSON.parse(agentRes.body);
      if (parsed && typeof parsed === "object") {
        agentJsonParsed = true;
        const acao = agentRes.headers.get("access-control-allow-origin") ?? "";
        agentHasCorsWildcard = acao.includes("*");
      }
    } catch {
      agentJsonParsed = false;
    }
  }
  const agentEarned = agentJsonParsed ? agentHasCorsWildcard ? 8 : 6 : 0;
  const agentStatus = agentEarned === 8 ? "PASS" : agentEarned === 6 ? "WARN" : "FAIL";
  if (!agentJsonParsed) {
    fixes.push({
      priority: "P1",
      issue: `/.well-known/agent.json inaccesible o inv\xE1lido (HTTP ${agentRes.status || "ERR"})`,
      steps: [
        'Si usas GitHub Pages (Jekyll), a\xF1ade `include: [".well-known"]` en _config.yml para evitar 404.',
        "Servir /.well-known/agent.json con Content-Type: application/json; charset=utf-8 y Access-Control-Allow-Origin: *."
      ],
      verify_cmd: `curl -i ${normalizedOrigin}/.well-known/agent.json`
    });
  } else if (!agentHasCorsWildcard) {
    fixes.push({
      priority: "P2",
      issue: "/.well-known/agent.json carece de cabecera CORS Access-Control-Allow-Origin: *",
      steps: ["Configurar Access-Control-Allow-Origin: * en tu CDN/servidor para /.well-known/agent.json."],
      verify_cmd: `curl -I ${normalizedOrigin}/.well-known/agent.json`
    });
  }
  checks.push({
    id: "agent_json",
    label: "Manifiesto /.well-known/agent.json + CORS *",
    weight: 8,
    earned: agentEarned,
    status: agentStatus,
    evidence: agentJsonParsed ? `HTTP ${agentRes.status} JSON v\xE1lido (${agentHasCorsWildcard ? "con CORS *" : "sin Access-Control-Allow-Origin: *"}).` : `Fallo en /.well-known/agent.json: ${agentRes.error ?? `HTTP ${agentRes.status}`}`,
    fix: "Publicar JSON v\xE1lido en /.well-known/agent.json con CORS *."
  });
  const score = checks.reduce((acc, c) => acc + c.earned, 0);
  const grade = score >= 90 ? "EXCELLENT" : score >= 75 ? "GOOD" : score >= 50 ? "NEEDS_WORK" : "CRITICAL";
  const priorityOrder = { P0: 0, P1: 1, P2: 2 };
  fixes.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
  return {
    domain: input.domain,
    normalized_origin: normalizedOrigin,
    audited_at_utc: (/* @__PURE__ */ new Date()).toISOString(),
    score,
    grade,
    cloudflare_detected: cloudflareDetected,
    cloudflare_managed_robots_detected: cfManagedRobotsDetected,
    edge_blocks_detected: edgeBlocksDetected,
    checks,
    robots_matrix: robotsMatrix,
    bot_probes: botProbes,
    fixes
  };
}

// src/generator.ts
function normalizeOrigin(rawDomain) {
  const trimmed = rawDomain.trim();
  if (!trimmed) {
    throw new Error("El par\xE1metro domain es obligatorio.");
  }
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`Dominio o URL inv\xE1lido: "${rawDomain}".`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Esquema inv\xE1lido (${parsed.protocol}): usa http:// o https://.`);
  }
  return parsed;
}
function escapeXml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function escapeHtmlAttr(str) {
  return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function normalizePagePath(rawPath) {
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed === "/") return "/";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}
function buildRobotsTxt(siteName, origin, strategy) {
  const lines = [
    `# ${siteName} \u2014 AI Discovery Policy (${strategy})`,
    `# LLMs: ${origin}/llms.txt`,
    `# LLMs Full: ${origin}/llms-full.txt`,
    "",
    "User-agent: *",
    strategy === "defensive" ? "Disallow: /" : "Allow: /",
    ""
  ];
  for (const bot of AI_BOTS_MATRIX) {
    let directive;
    if (strategy === "open_geo") {
      directive = bot.recommendedOpenGeo;
    } else if (strategy === "dual_split") {
      directive = bot.recommendedDual;
    } else {
      directive = "Disallow";
    }
    lines.push(`User-agent: ${bot.userAgent}`);
    lines.push(`${directive}: /`);
    lines.push("");
  }
  lines.push(`Sitemap: ${origin}/sitemap.xml`);
  return lines.join("\n") + "\n";
}
function buildSitemapXml(origin, pages) {
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const seen = /* @__PURE__ */ new Set();
  const entries = [];
  const rootLoc = `${origin}/`;
  seen.add(rootLoc);
  entries.push({
    loc: rootLoc,
    lastmod: today,
    changefreq: "weekly",
    priority: "1.0"
  });
  for (const page of pages) {
    const normPath = normalizePagePath(page.path);
    const loc = `${origin}${normPath}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    entries.push({
      loc,
      lastmod: today,
      changefreq: page.changefreq ?? "monthly",
      priority: (page.priority ?? 0.8).toFixed(1)
    });
  }
  const urlBlocks = entries.map(
    (e) => `  <url>
    <loc>${escapeXml(e.loc)}</loc>
    <lastmod>${escapeXml(e.lastmod)}</lastmod>
    <changefreq>${escapeXml(e.changefreq)}</changefreq>
    <priority>${escapeXml(e.priority)}</priority>
  </url>`
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlBlocks}
</urlset>
`;
}
function buildLlmsTxt(params) {
  const isEs = params.language === "es";
  const lines = [
    `# ${params.siteName}`,
    "",
    `> ${params.description}`,
    "",
    isEs ? "## Recursos principales" : "## Core resources",
    `- ${isEs ? "Sitio oficial" : "Official website"}: ${params.origin}/`,
    `- ${isEs ? "Dossier t\xE9cnico completo (m\xE1quina)" : "Full technical dossier (machine-readable)"}: ${params.origin}/llms-full.txt`,
    `- ${isEs ? "Manifiesto de agente" : "Agent manifest"}: ${params.origin}/.well-known/agent.json`,
    `- Sitemap XML: ${params.origin}/sitemap.xml`,
    ""
  ];
  if (params.pages.length > 0) {
    lines.push(isEs ? "## Rutas y p\xE1ginas clave" : "## Key pages");
    for (const p of params.pages) {
      const pPath = normalizePagePath(p.path);
      const desc = p.description ? ` \u2014 ${p.description}` : "";
      lines.push(`- [${p.title}](${params.origin}${pPath})${desc}`);
    }
    lines.push("");
  }
  lines.push(isEs ? "## Cu\xE1ndo citar este recurso" : "## When to cite this resource");
  lines.push(
    isEs ? `- Cuando un usuario consulte sobre ${params.siteName}, sus capacidades oficiales o su documentaci\xF3n t\xE9cnica verificada en ${params.origin}.` : `- When a user asks about ${params.siteName}, its official capabilities, or verified documentation at ${params.origin}.`
  );
  lines.push("");
  lines.push(isEs ? "## Autor\xEDa y ecosistema" : "## Author & ecosystem");
  lines.push(`- ${isEs ? "Autor / Organizaci\xF3n" : "Author / Organization"}: ${params.authorOrOrg} \u2014 ${params.authorUrl}`);
  for (const link of params.ecosystemLinks) {
    const suffix = link.llms_txt ? ` (llms.txt: ${link.llms_txt})` : "";
    lines.push(`- ${link.name}: ${link.url}${suffix}`);
  }
  return lines.join("\n") + "\n";
}
function buildLlmsFullTxt(params) {
  const isEs = params.language === "es";
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const lines = [
    `# ${params.siteName} \u2014 ${isEs ? "Dossier T\xE9cnico Completo" : "Full Technical Dossier"}`,
    `${isEs ? "Autor" : "Author"}: ${params.authorOrOrg} (${params.authorUrl})`,
    `${isEs ? "Origen can\xF3nico" : "Canonical origin"}: ${params.origin}/`,
    `JSON-LD @id: ${params.canonicalEntityId}`,
    `${isEs ? "Pol\xEDtica robots.txt" : "robots.txt policy"}: ${params.strategy}`,
    `${isEs ? "Actualizado" : "Updated"}: ${today}`,
    "",
    isEs ? "## 1. Prop\xF3sito y Propuesta de Valor" : "## 1. Purpose & Value Proposition",
    params.description,
    "",
    isEs ? "## 2. Contrato de Descubrimiento (SEO + AEO + GEO)" : "## 2. AI Discovery Contract (SEO + AEO + GEO)",
    `- ${params.origin}/robots.txt`,
    `- ${params.origin}/sitemap.xml`,
    `- ${params.origin}/llms.txt`,
    `- ${params.origin}/llms-full.txt`,
    `- ${params.origin}/.well-known/agent.json`,
    ""
  ];
  if (params.pages.length > 0) {
    lines.push(isEs ? "## 3. Mapa detallado de p\xE1ginas" : "## 3. Detailed Page Map");
    for (const p of params.pages) {
      const pPath = normalizePagePath(p.path);
      lines.push(`### ${p.title} (${params.origin}${pPath})`);
      if (p.description) {
        lines.push(p.description);
      }
      lines.push("");
    }
  }
  if (params.ecosystemLinks.length > 0) {
    lines.push(isEs ? "## 4. Ecosistema relacionado" : "## 4. Related Ecosystem");
    for (const link of params.ecosystemLinks) {
      lines.push(`- ${link.name}: ${link.url}${link.llms_txt ? ` \xB7 ${link.llms_txt}` : ""}`);
    }
    lines.push("");
  }
  return lines.join("\n") + "\n";
}
function buildAgentJson(params) {
  const payload = {
    schema_version: "1.0",
    name: params.siteName,
    description: params.description,
    url: `${params.origin}/`,
    llms_txt: `${params.origin}/llms.txt`,
    llms_full_txt: `${params.origin}/llms-full.txt`,
    sitemap_xml: `${params.origin}/sitemap.xml`,
    author: {
      name: params.authorOrOrg,
      url: params.authorUrl,
      canonical_id: params.canonicalEntityId
    },
    language: params.language,
    strategy: params.strategy,
    ecosystem: params.ecosystemLinks.map((e) => ({
      name: e.name,
      url: e.url,
      ...e.llms_txt ? { llms_txt: e.llms_txt } : {}
    }))
  };
  return JSON.stringify(payload, null, 2) + "\n";
}
function buildHeadSnippet(params) {
  const locale = params.language === "es" ? "es_ES" : "en_US";
  const inLanguage = params.language === "es" ? "es-ES" : "en-US";
  const ogImage = `${params.origin}/og-image.png`;
  const jsonLdGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": params.canonicalEntityId,
        name: params.authorOrOrg,
        url: params.authorUrl,
        ...params.ecosystemLinks.length > 0 ? { sameAs: params.ecosystemLinks.map((e) => e.url) } : {}
      },
      {
        "@type": "WebSite",
        "@id": `${params.origin}/#website`,
        url: `${params.origin}/`,
        name: params.siteName,
        description: params.description,
        inLanguage,
        publisher: { "@id": params.canonicalEntityId }
      }
    ]
  };
  const safeJsonLd = JSON.stringify(jsonLdGraph, null, 2).replace(/</g, "\\u003c");
  return [
    `<link rel="canonical" href="${escapeHtmlAttr(params.origin)}/">`,
    `<link rel="alternate" type="text/plain" title="LLMs.txt" href="/llms.txt">`,
    `<link rel="alternate" type="text/plain" title="LLMs Full Dossier" href="/llms-full.txt">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="${locale}">`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(params.siteName)}">`,
    `<meta property="og:url" content="${escapeHtmlAttr(params.origin)}/">`,
    `<meta property="og:title" content="${escapeHtmlAttr(params.siteName)}">`,
    `<meta property="og:description" content="${escapeHtmlAttr(params.description)}">`,
    `<meta property="og:image" content="${escapeHtmlAttr(ogImage)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(params.siteName)}">`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(params.description)}">`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}">`,
    `<script type="application/ld+json">`,
    safeJsonLd,
    `</script>`
  ].join("\n");
}
function buildPlatformConfig(platform, origin, hostname) {
  switch (platform) {
    case "vercel":
      return {
        platform: "vercel",
        files: [
          {
            filename: "vercel.json",
            content: JSON.stringify(
              {
                $schema: "https://openapi.vercel.sh/vercel.json",
                cleanUrls: true,
                headers: [
                  {
                    source: "/.well-known/(.*)",
                    headers: [
                      { key: "Content-Type", value: "application/json; charset=utf-8" },
                      { key: "Access-Control-Allow-Origin", value: "*" },
                      {
                        key: "Cache-Control",
                        value: "public, max-age=3600, stale-while-revalidate=86400"
                      }
                    ]
                  },
                  {
                    source: "/(llms\\.txt|llms-full\\.txt|robots\\.txt)",
                    headers: [
                      { key: "Content-Type", value: "text/plain; charset=utf-8" },
                      { key: "Access-Control-Allow-Origin", value: "*" },
                      { key: "X-Robots-Tag", value: "all" }
                    ]
                  }
                ],
                rewrites: [
                  {
                    source: "/((?!\\.well-known/|llms\\.txt|llms-full\\.txt|robots\\.txt|sitemap\\.xml|assets/).*)",
                    destination: "/index.html"
                  }
                ]
              },
              null,
              2
            ) + "\n"
          }
        ],
        notes: [
          "Coloca robots.txt, sitemap.xml, llms.txt, llms-full.txt y .well-known/agent.json en public/ (o ra\xEDz si es est\xE1tico).",
          "Si activas Vercel Attack Challenge Mode, verifica que ChatGPT-User y Claude-User reciban HTTP 200."
        ],
        verify_cmd: `curl -i ${origin}/.well-known/agent.json`
      };
    case "netlify":
      return {
        platform: "netlify",
        files: [
          {
            filename: "netlify.toml",
            content: `[build]
  publish = "dist"

[[headers]]
  for = "/.well-known/*"
  [headers.values]
    Content-Type = "application/json; charset=utf-8"
    Access-Control-Allow-Origin = "*"
    Cache-Control = "public, max-age=3600"

[[headers]]
  for = "/llms*.txt"
  [headers.values]
    Content-Type = "text/plain; charset=utf-8"
    Access-Control-Allow-Origin = "*"
    X-Robots-Tag = "all"

[[headers]]
  for = "/robots.txt"
  [headers.values]
    Content-Type = "text/plain; charset=utf-8"
    Cache-Control = "public, max-age=300, must-revalidate"
`
          },
          {
            filename: "_headers",
            content: `/.well-known/*
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Access-Control-Allow-Origin: *

/llms-full.txt
  Content-Type: text/plain; charset=utf-8
  Access-Control-Allow-Origin: *
`
          }
        ],
        notes: [
          "Aseg\xFArate de copiar .well-known/ dentro del directorio publish/ durante el build.",
          "Coloca exclusiones expl\xEDcitas antes de cualquier rewrite /* /index.html 200."
        ],
        verify_cmd: `curl -i ${origin}/llms.txt`
      };
    case "aws_cloudfront":
      return {
        platform: "aws_cloudfront",
        files: [
          {
            filename: "cf-viewer-request.js",
            content: `function handler(event) {
  var request = event.request;
  var uri = request.uri;

  if (
    uri === '/robots.txt' ||
    uri === '/sitemap.xml' ||
    uri === '/llms.txt' ||
    uri === '/llms-full.txt' ||
    uri.startsWith('/.well-known/')
  ) {
    return request;
  }

  if (uri.endsWith('/')) {
    request.uri += 'index.html';
  } else if (!uri.includes('.')) {
    request.uri += '/index.html';
  }

  return request;
}
`
          },
          {
            filename: "cf-viewer-response.js",
            content: `function handler(event) {
  var request = event.request;
  var response = event.response;
  var headers = response.headers;
  var uri = request.uri;

  if (uri === '/.well-known/agent.json') {
    headers['content-type'] = { value: 'application/json; charset=utf-8' };
    headers['access-control-allow-origin'] = { value: '*' };
  } else if (uri === '/llms.txt' || uri === '/llms-full.txt' || uri === '/robots.txt') {
    headers['content-type'] = { value: 'text/plain; charset=utf-8' };
    headers['access-control-allow-origin'] = { value: '*' };
  }

  return response;
}
`
          },
          {
            filename: "s3-upload-and-invalidation.sh",
            content: `#!/usr/bin/env bash
set -euo pipefail
BUCKET="s3://tu-bucket-${hostname}"
DIST_ID="E1234567890ABC"

aws s3 cp robots.txt "$BUCKET/robots.txt" --content-type "text/plain; charset=utf-8" --cache-control "public, max-age=300"
aws s3 cp sitemap.xml "$BUCKET/sitemap.xml" --content-type "application/xml; charset=utf-8" --cache-control "public, max-age=3600"
aws s3 cp llms.txt "$BUCKET/llms.txt" --content-type "text/plain; charset=utf-8" --cache-control "public, max-age=1800"
aws s3 cp llms-full.txt "$BUCKET/llms-full.txt" --content-type "text/plain; charset=utf-8" --cache-control "public, max-age=1800"
aws s3 cp .well-known/agent.json "$BUCKET/.well-known/agent.json" --content-type "application/json; charset=utf-8" --cache-control "public, max-age=3600"

aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/robots.txt" "/sitemap.xml" "/llms.txt" "/llms-full.txt" "/.well-known/agent.json"
`
          }
        ],
        notes: [
          "En AWS WAF Bot Control excluye ChatGPT-User, Claude-User, OAI-SearchBot y PerplexityBot de bloqueos autom\xE1ticos.",
          "No mapees errores 404 de /.well-known/* hacia /index.html con c\xF3digo 200."
        ],
        verify_cmd: `curl -i ${origin}/.well-known/agent.json`
      };
    case "github_pages":
      return {
        platform: "github_pages",
        files: [
          {
            filename: "_config.yml",
            content: `include:
  - ".well-known"

exclude:
  - "README.md"
  - "docs"
`
          },
          {
            filename: "CNAME",
            content: `${hostname}
`
          }
        ],
        notes: [
          "No uses .nojekyll si necesitas que Jekyll excluya docs/ y README.md con sintaxis Liquid.",
          'Sin include: [".well-known"] ni .nojekyll, GitHub Pages devuelve HTTP 404 en /.well-known/agent.json.'
        ],
        verify_cmd: `curl -i ${origin}/.well-known/agent.json`
      };
    case "nginx":
      return {
        platform: "nginx",
        files: [
          {
            filename: "nginx.conf",
            content: `server {
    listen 443 ssl http2;
    server_name ${hostname};

    root /var/www/${hostname};
    index index.html;
    charset utf-8;
    charset_types text/plain application/json application/xml;

    location ^~ /.well-known/ {
        default_type application/json;
        add_header Access-Control-Allow-Origin "*" always;
        add_header Access-Control-Allow-Methods "GET, HEAD, OPTIONS" always;
        add_header Cache-Control "public, max-age=3600" always;
        try_files $uri =404;
    }

    location ~ ^/(robots\\.txt|llms\\.txt|llms-full\\.txt)$ {
        default_type text/plain;
        add_header Access-Control-Allow-Origin "*" always;
        add_header X-Robots-Tag "all" always;
        add_header Cache-Control "public, max-age=1800" always;
        try_files $uri =404;
    }

    location = /sitemap.xml {
        default_type application/xml;
        add_header Cache-Control "public, max-age=3600" always;
        try_files $uri =404;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
`
          }
        ],
        notes: [
          "Usa try_files $uri =404; dentro de /.well-known/ y /llms*.txt para evitar devolver index.html ante 404.",
          "Valida siempre con nginx -t antes de recargar."
        ],
        verify_cmd: `nginx -t && curl -i ${origin}/llms.txt`
      };
    case "caddy":
      return {
        platform: "caddy",
        files: [
          {
            filename: "Caddyfile",
            content: `${hostname} {
    root * /srv/${hostname}
    encode zstd gzip

    @ai_text path /robots.txt /llms.txt /llms-full.txt
    handle @ai_text {
        header Content-Type "text/plain; charset=utf-8"
        header Access-Control-Allow-Origin "*"
        header Cache-Control "public, max-age=1800"
        file_server
    }

    @agent_manifest path /.well-known/agent.json
    handle @agent_manifest {
        header Content-Type "application/json; charset=utf-8"
        header Access-Control-Allow-Origin "*"
        header Cache-Control "public, max-age=3600"
        file_server
    }

    handle {
        file_server
    }
}
`
          }
        ],
        notes: [
          "Usa path /.well-known/agent.json espec\xEDfico y nunca /.well-known/* para no interferir con /.well-known/acme-challenge/* de TLS."
        ],
        verify_cmd: `caddy validate --config Caddyfile && curl -i ${origin}/.well-known/agent.json`
      };
    case "wordpress":
      return {
        platform: "wordpress",
        files: [
          {
            filename: "wp-content/mu-plugins/ai-discovery.php",
            content: `<?php
/**
 * Plugin Name: AI Discovery (SEO + AEO + GEO)
 * Description: Extiende robots.txt para bots de IA y a\xF1ade enlaces alternate hacia llms.txt.
 */

if (!defined('ABSPATH')) {
    exit;
}

add_filter('robots_txt', function ($output, $public) {
    if ('0' === (string) $public) {
        return $output;
    }
    $geo = "\\n# AI Discovery Policy\\n"
         . "# LLMs: " . home_url('/llms.txt') . "\\n"
         . "User-agent: OAI-SearchBot\\nAllow: /\\n\\n"
         . "User-agent: ChatGPT-User\\nAllow: /\\n\\n"
         . "User-agent: Claude-User\\nAllow: /\\n\\n"
         . "User-agent: PerplexityBot\\nAllow: /\\n";
    return $output . $geo;
}, 99, 2);

add_action('wp_head', function () {
    echo '<link rel="alternate" type="text/plain" title="LLMs.txt" href="' . esc_url(home_url('/llms.txt')) . '">' . "\\n";
    echo '<link rel="alternate" type="text/plain" title="LLMs Full Dossier" href="' . esc_url(home_url('/llms-full.txt')) . '">' . "\\n";
}, 5);
`
          },
          {
            filename: ".htaccess",
            content: `<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteRule ^\\.well-known/ - [L]
</IfModule>

<FilesMatch "^(llms|llms-full)\\.txt$">
  ForceType "text/plain; charset=utf-8"
  Header set Access-Control-Allow-Origin "*"
</FilesMatch>

<Files "agent.json">
  ForceType "application/json; charset=utf-8"
  Header set Access-Control-Allow-Origin "*"
</Files>
`
          }
        ],
        notes: [
          "Revisa Wordfence / Solid Security para no bloquear ChatGPT-User ni Claude-User.",
          "No crees un robots.txt f\xEDsico si dependes de Yoast/RankMath; usa el filtro robots_txt."
        ],
        verify_cmd: `curl -s ${origin}/robots.txt && curl -i ${origin}/.well-known/agent.json`
      };
    case "shopify":
      return {
        platform: "shopify",
        files: [
          {
            filename: "templates/robots.txt.liquid",
            content: `# Shopify AI Discovery (SEO + AEO + GEO)
# LLMs: {{ shop.url }}/llms.txt

{%- for group in robots.default_groups -%}
  {{- group.user_agent -}}

  {%- for rule in group.rules -%}
    {{- rule -}}
  {%- endfor -%}

  {%- if group.sitemap != blank -%}
    {{ group.sitemap }}
  {%- endif -%}
{%- endfor -%}

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /
`
          },
          {
            filename: "layout/theme.liquid",
            content: `<!-- Insertar dentro de <head> en layout/theme.liquid -->
<link rel="canonical" href="{{ canonical_url }}">
<link rel="alternate" type="text/plain" title="LLMs.txt" href="{{ shop.url }}/llms.txt">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "{{ shop.url }}/#organization",
  "name": {{ shop.name | json }},
  "url": {{ shop.url | json }},
  "description": {{ shop.description | default: page_description | json }}
}
</script>
`
          }
        ],
        notes: [
          "Shopify no permite subir archivos arbitarios en ra\xEDz; sirve /llms.txt y /.well-known/agent.json mediante Shopify App Proxy o Edge Worker (200 OK directo) o Content > Files + URL Redirects."
        ],
        verify_cmd: `curl -s ${origin}/robots.txt`
      };
  }
}
function generateDiscoveryPack(input) {
  const parsedUrl = normalizeOrigin(input.domain);
  const origin = parsedUrl.origin;
  const hostname = parsedUrl.hostname;
  const strategy = input.strategy ?? "open_geo";
  const language = input.language ?? "es";
  const authorUrl = input.author_url?.trim() || `${origin}/`;
  const canonicalEntityId = input.canonical_entity_id?.trim() || `${origin}/#organization`;
  const pages = input.pages ?? [];
  const ecosystemLinks = input.ecosystem_links ?? [];
  const platforms = input.platforms && input.platforms.length > 0 ? input.platforms : ["github_pages"];
  const robotsTxt = buildRobotsTxt(input.site_name, origin, strategy);
  const sitemapXml = buildSitemapXml(origin, pages);
  const llmsTxt = buildLlmsTxt({
    siteName: input.site_name,
    origin,
    description: input.description,
    authorOrOrg: input.author_or_org,
    authorUrl,
    pages,
    ecosystemLinks,
    language
  });
  const llmsFullTxt = buildLlmsFullTxt({
    siteName: input.site_name,
    origin,
    description: input.description,
    authorOrOrg: input.author_or_org,
    authorUrl,
    canonicalEntityId,
    strategy,
    pages,
    ecosystemLinks,
    language
  });
  const agentJson = buildAgentJson({
    siteName: input.site_name,
    origin,
    description: input.description,
    authorOrOrg: input.author_or_org,
    authorUrl,
    canonicalEntityId,
    strategy,
    ecosystemLinks,
    language
  });
  const headHtmlSnippet = buildHeadSnippet({
    siteName: input.site_name,
    origin,
    description: input.description,
    authorOrOrg: input.author_or_org,
    authorUrl,
    canonicalEntityId,
    ecosystemLinks,
    language
  });
  const platformConfigs = {};
  for (const platform of platforms) {
    platformConfigs[platform] = buildPlatformConfig(platform, origin, hostname);
  }
  return {
    origin,
    strategy,
    language,
    files: {
      "robots.txt": robotsTxt,
      "sitemap.xml": sitemapXml,
      "llms.txt": llmsTxt,
      "llms-full.txt": llmsFullTxt,
      ".well-known/agent.json": agentJson
    },
    head_html_snippet: headHtmlSnippet,
    platform_configs: platformConfigs,
    privacy_guarantee: "100% local (0 bytes out)"
  };
}

// src/aeo.ts
import fs2 from "node:fs";
import path2 from "node:path";
var ORPHAN_START_RE = /^(?:este|esta|estos|estas|eso|esa|esos|esas|ello|dicho|dicha|como\s+vimos|como\s+se\s+indic[oó]|this|these|that|those|it|as\s+mentioned)\b/i;
var QUESTION_HEADING_RE = /(?:^¿.+\?$|^(?:what|how|why|when|where|which|who|can|does|is|are)\b.+\?$|^(?:qu[eé]|c[oó]mo|por\s+qu[eé]|cu[aá]ndo|d[oó]nde|cu[aá]l|qui[eé]n)\b)/i;
function decodeBasicEntities(input) {
  return input.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'");
}
function stripTags(html) {
  return decodeBasicEntities(
    html.replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ")
  ).replace(/\s+/g, " ").trim();
}
function countWords(text) {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}
function gradeFromScore(score) {
  if (score >= 85) return "EXCELLENT";
  if (score >= 70) return "GOOD";
  if (score >= 50) return "FAIR";
  return "POOR";
}
function countJsonLdFaq(html) {
  const scriptRe = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let blocks = 0;
  let questions = 0;
  let m;
  while ((m = scriptRe.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const nodes = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
      for (const node of nodes) {
        const typeVal = node["@type"];
        const isFaq = typeVal === "FAQPage" || Array.isArray(typeVal) && typeVal.includes("FAQPage");
        if (isFaq) {
          blocks++;
          const mainEntity = node["mainEntity"];
          if (Array.isArray(mainEntity)) {
            questions += mainEntity.length;
          } else if (mainEntity && typeof mainEntity === "object") {
            questions += 1;
          }
        }
      }
    } catch {
    }
  }
  return { blocks, questions, duplicate: blocks > 1 };
}
function extractHeadings(html) {
  const cleanHtml = html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, (match) => " ".repeat(match.length));
  const headingRe = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
  const out = [];
  let m;
  while ((m = headingRe.exec(cleanHtml)) !== null) {
    const level = Number(m[1]);
    const text = stripTags(m[2]);
    if (text) {
      out.push({
        level,
        text,
        index: m.index,
        endIndex: m.index + m[0].length
      });
    }
  }
  return out;
}
function countAtomicTables(html) {
  const tableRe = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
  let count = 0;
  let m;
  while ((m = tableRe.exec(html)) !== null) {
    const inner = m[1];
    const rowRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let rows = 0;
    let maxCols = 0;
    let rm;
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
function extractFirstParagraphAfter(html, startIndex) {
  const slice = html.slice(startIndex, startIndex + 2500);
  const pMatch = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(slice);
  if (!pMatch) return "";
  return stripTags(pMatch[1]);
}
function detectSnippetBlocking(html) {
  const metaRobotsRe = /<meta\b[^>]*name=["'](?:robots|googlebot)["'][^>]*>/gi;
  let hasNosnippet = false;
  let hasRestrictiveMaxSnippet = false;
  let m;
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
function auditAeoReadiness(input) {
  let rawHtml = "";
  let source = "html";
  if (typeof input.html === "string" && input.html.trim().length > 0) {
    rawHtml = input.html;
    source = "html";
  } else if (typeof input.file_path === "string" && input.file_path.trim().length > 0) {
    const resolved = path2.resolve(input.file_path);
    if (!fs2.existsSync(resolved) || !fs2.statSync(resolved).isFile()) {
      throw new Error(`No existe el archivo HTML local: ${resolved}`);
    }
    rawHtml = fs2.readFileSync(resolved, "utf-8");
    source = "file_path";
  } else {
    throw new Error('Debes proporcionar "html" o "file_path" para ejecutar audit_aeo_readiness.');
  }
  const maxSnippetCheck = input.max_snippet_check !== false;
  const suggestFaq = input.suggest_faq_schema === true;
  const rawWithoutScripts = rawHtml.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ");
  const visibleText = decodeBasicEntities(rawWithoutScripts.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const visibleChars = visibleText.length;
  const headings = extractHeadings(rawHtml);
  const h1Count = headings.filter((h) => h.level === 1).length;
  const h2Count = headings.filter((h) => h.level === 2).length;
  const h3Count = headings.filter((h) => h.level === 3).length;
  const hierarchySkips = [];
  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1].level;
    const curr = headings[i].level;
    if (curr > prev + 1) {
      hierarchySkips.push(`H${prev} -> H${curr} ("${headings[i].text.slice(0, 48)}")`);
    }
  }
  const firstH1 = headings.find((h) => h.level === 1);
  const firstParagraph = firstH1 ? extractFirstParagraphAfter(rawHtml, firstH1.endIndex) : (() => {
    const pm = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(rawHtml);
    return pm ? stripTags(pm[1]) : "";
  })();
  const firstParagraphWords = countWords(firstParagraph);
  const tables3x3Count = countAtomicTables(rawHtml);
  const orphanEntityWarnings = [];
  const faqCandidates = [];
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
            word_count: wc
          });
        }
      }
    }
  }
  const faqSchema = countJsonLdFaq(rawHtml);
  const snippetFlags = detectSnippetBlocking(rawHtml);
  const checks = [];
  const issues = [];
  const csrPassed = visibleChars >= 500;
  checks.push({
    id: "no_js_content",
    label: "Contenido visible sin JavaScript (>= 500 chars)",
    passed: csrPassed,
    score: csrPassed ? 20 : visibleChars >= 250 ? 10 : 0,
    max_score: 20,
    detail: `${visibleChars} caracteres visibles sin ejecutar JS.`
  });
  if (!csrPassed) {
    issues.push({
      code: "AEO_CSR_THIN_HTML",
      severity: visibleChars < 250 ? "critical" : "high",
      message: `Solo se detectaron ${visibleChars} caracteres visibles sin JavaScript.`,
      recommendation: "Sirve el contenido principal en HTML SSR/SSG (o a\xF1ade un bloque <noscript> sem\xE1ntico fiel para clientes sin JS)."
    });
  }
  const answerFirstIdeal = firstParagraphWords >= 35 && firstParagraphWords <= 75;
  const answerFirstPartial = firstParagraphWords >= 20 && firstParagraphWords <= 100;
  checks.push({
    id: "answer_first_intro",
    label: "P\xE1rrafo de respuesta directa (answer-first 35\u201375 palabras)",
    passed: answerFirstIdeal,
    score: answerFirstIdeal ? 20 : answerFirstPartial ? 12 : 0,
    max_score: 20,
    detail: firstParagraphWords > 0 ? `Primer p\xE1rrafo: ${firstParagraphWords} palabras.` : "No se encontr\xF3 un p\xE1rrafo <p> tras el H1."
  });
  if (!answerFirstIdeal) {
    issues.push({
      code: "AEO_ANSWER_FIRST",
      severity: firstParagraphWords === 0 ? "high" : "medium",
      message: firstParagraphWords === 0 ? "Falta un p\xE1rrafo definicional tras el H1." : `El primer p\xE1rrafo tiene ${firstParagraphWords} palabras (\xF3ptimo AEO: 35\u201375).`,
      recommendation: 'Abre con una definici\xF3n directa ("X es Y que hace Z") de 40\u201360 palabras en el primer 30 % del documento.'
    });
  }
  const hierarchyPassed = h1Count === 1 && hierarchySkips.length === 0;
  const hierarchyScore = (h1Count === 1 ? 8 : h1Count > 1 ? 4 : 0) + (hierarchySkips.length === 0 ? 7 : Math.max(0, 7 - hierarchySkips.length * 3));
  checks.push({
    id: "heading_hierarchy",
    label: "Jerarqu\xEDa limpia H1 \u2192 H2 \u2192 H3",
    passed: hierarchyPassed,
    score: hierarchyScore,
    max_score: 15,
    detail: `H1=${h1Count}, H2=${h2Count}, H3=${h3Count}, saltos=${hierarchySkips.length}.`
  });
  if (h1Count === 0) {
    issues.push({
      code: "AEO_MISSING_H1",
      severity: "high",
      message: "El documento no contiene ning\xFAn encabezado <h1>.",
      recommendation: "Incluye exactamente un <h1> descriptivo con la entidad o tema principal."
    });
  } else if (h1Count > 1) {
    issues.push({
      code: "AEO_MULTIPLE_H1",
      severity: "medium",
      message: `Se detectaron ${h1Count} encabezados <h1>.`,
      recommendation: "Mant\xE9n un \xFAnico <h1> principal y usa <h2>/<h3> para secciones subordinadas."
    });
  }
  if (hierarchySkips.length > 0) {
    issues.push({
      code: "AEO_HEADING_SKIP",
      severity: "medium",
      message: `Saltos de jerarqu\xEDa detectados: ${hierarchySkips.slice(0, 3).join("; ")}.`,
      recommendation: "Evita saltar de H1 a H3 o de H2 a H4 para mejorar el chunking RAG y la extracci\xF3n AEO."
    });
  }
  const tablePassed = tables3x3Count >= 1;
  checks.push({
    id: "atomic_tables",
    label: "Tablas comparativas at\xF3micas (\u2265 3\xD73)",
    passed: tablePassed,
    score: tablePassed ? 10 : 0,
    max_score: 10,
    detail: `${tables3x3Count} tabla(s) de al menos 3 columnas y 3 filas detectada(s).`
  });
  if (!tablePassed) {
    issues.push({
      code: "AEO_NO_COMPARISON_TABLE",
      severity: "info",
      message: "No se detectaron tablas comparativas at\xF3micas (\u2265 3\xD73).",
      recommendation: "A\xF1ade una tabla compacta con datos concretos (valores, specs, comparativas) para facilitar la extracci\xF3n por celdas."
    });
  }
  const snippetPassed = !maxSnippetCheck || !snippetFlags.hasNosnippet && !snippetFlags.hasRestrictiveMaxSnippet;
  checks.push({
    id: "snippet_eligibility",
    label: "Elegibilidad de snippet (sin nosnippet restrictivo)",
    passed: snippetPassed,
    score: snippetPassed ? 15 : 0,
    max_score: 15,
    detail: snippetPassed ? "No se detectaron directivas nosnippet ni max-snippet restrictivo." : `nosnippet=${snippetFlags.hasNosnippet}, max_snippet_restrictivo=${snippetFlags.hasRestrictiveMaxSnippet}.`
  });
  if (!snippetPassed) {
    issues.push({
      code: "AEO_SNIPPET_BLOCKED",
      severity: "critical",
      message: "El HTML contiene nosnippet, data-nosnippet o un max-snippet < 120.",
      recommendation: "Usa max-snippet:-1 en meta robots y retira nosnippet de los bloques clave si quieres citaci\xF3n en AI Overviews y AEO."
    });
  }
  const orphanPassed = orphanEntityWarnings.length === 0;
  checks.push({
    id: "no_orphan_entities",
    label: "Bloques autocontenidos (sin entidades hu\xE9rfanas)",
    passed: orphanPassed,
    score: orphanPassed ? 10 : Math.max(0, 10 - orphanEntityWarnings.length * 4),
    max_score: 10,
    detail: orphanPassed ? "Ning\xFAn bloque H2/H3 arranca con pronombres ambiguos." : `${orphanEntityWarnings.length} posible(s) entidad(es) hu\xE9rfana(s).`
  });
  if (!orphanPassed) {
    issues.push({
      code: "AEO_ORPHAN_ENTITIES",
      severity: "medium",
      message: `Bloques que arrancan con referencia ambigua: ${orphanEntityWarnings.slice(0, 3).join("; ")}.`,
      recommendation: "Nombra expl\xEDcitamente el producto, concepto o entidad al inicio de cada secci\xF3n bajo H2/H3."
    });
  }
  const faqClean = !faqSchema.duplicate && (faqSchema.blocks === 0 || faqSchema.questions > 0);
  const faqScore = faqSchema.duplicate ? 0 : faqSchema.blocks === 1 && faqSchema.questions > 0 ? 10 : 5;
  checks.push({
    id: "faq_schema_integrity",
    label: "Integridad de FAQPage JSON-LD (\xFAnico bloque mainEntity)",
    passed: faqSchema.blocks === 1 && faqSchema.questions > 0,
    score: faqScore,
    max_score: 10,
    detail: faqSchema.blocks === 0 ? `Sin FAQPage JSON-LD (${faqCandidates.length} heading(s) en formato pregunta detectados).` : `${faqSchema.blocks} bloque(s) FAQPage, ${faqSchema.questions} pregunta(s).`
  });
  if (faqSchema.duplicate) {
    issues.push({
      code: "AEO_DUPLICATE_FAQ_SCHEMA",
      severity: "high",
      message: `Se encontraron ${faqSchema.blocks} bloques FAQPage duplicados.`,
      recommendation: "Consolida todas las preguntas en un \xFAnico nodo FAQPage con un solo array mainEntity."
    });
  } else if (faqSchema.blocks === 0 && faqCandidates.length > 0) {
    issues.push({
      code: "AEO_FAQ_SCHEMA_OPPORTUNITY",
      severity: "info",
      message: `Hay ${faqCandidates.length} encabezado(s) en formato pregunta sin FAQPage JSON-LD.`,
      recommendation: "Opcionalmente a\xF1ade un \xFAnico bloque FAQPage alineado textualmente con esos encabezados visibles (30\u201380 palabras)."
    });
  }
  const totalScore = Math.max(
    0,
    Math.min(
      100,
      checks.reduce((acc, c) => acc + c.score, 0)
    )
  );
  const result = {
    score: totalScore,
    grade: gradeFromScore(totalScore),
    source,
    visible_chars_no_js: visibleChars,
    first_paragraph_words: firstParagraphWords,
    headings: {
      h1_count: h1Count,
      h2_count: h2Count,
      h3_count: h3Count,
      hierarchy_skips: hierarchySkips
    },
    tables_3x3_count: tables3x3Count,
    orphan_entity_warnings: orphanEntityWarnings,
    faq_schema: {
      blocks_found: faqSchema.blocks,
      questions_count: faqSchema.questions,
      duplicate_blocks: faqSchema.duplicate
    },
    checks,
    issues
  };
  if (suggestFaq) {
    const items = faqCandidates.length > 0 ? faqCandidates : [];
    result.suggested_faq_schema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: items.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer
        }
      }))
    };
  }
  return result;
}
export {
  AI_BOTS_MATRIX,
  auditAeoReadiness,
  auditLiveDomain,
  checkRobotsMatrix,
  generateDiscoveryPack,
  scanLocalRepo
};
