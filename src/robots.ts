import { AI_BOTS_MATRIX, type AiBotSpec, type BotCategory } from './bots.js';

export type RobotsStrategy =
  | 'OPEN_GEO'
  | 'DUAL_STRATEGY'
  | 'DEFENSIVE_BLOCK'
  | 'MIXED_CUSTOM';

export interface RobotsBotEvaluation {
  user_agent: string;
  operator: string;
  category: BotCategory;
  allowed: boolean;
  status: 'ALLOW' | 'DISALLOW';
  matched_agent: string | null;
  matched_rule: string | null;
  reason: string;
  recommendation: string;
}

export interface CheckRobotsMatrixInput {
  robots_txt: string;
  target_path?: string;
}

export interface CheckRobotsMatrixResult {
  target_path: string;
  total_bots: number;
  allowed_count: number;
  blocked_count: number;
  strategy_detected: RobotsStrategy;
  cloudflare_managed_detected: boolean;
  cloudflare_signals: string[];
  sitemaps: string[];
  llms_references: string[];
  bots: RobotsBotEvaluation[];
  summary: {
    openai_blocked: string[];
    anthropic_blocked: string[];
    google_blocked: string[];
    perplexity_blocked: string[];
    apple_blocked: string[];
    other_blocked: string[];
  };
  privacy_guarantee: '100% local (0 bytes out)';
}

interface RobotsRule {
  directive: 'allow' | 'disallow';
  pattern: string;
  rawLine: string;
}

interface RobotsGroup {
  agents: string[];
  rules: RobotsRule[];
}

function normalizeTargetPath(targetPath?: string): string {
  const raw = (targetPath ?? '/').trim();
  if (!raw) return '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

function stripComment(line: string): string {
  const hashIdx = line.indexOf('#');
  if (hashIdx === -1) return line.trim();
  return line.slice(0, hashIdx).trim();
}

function compileRobotsPattern(pattern: string): RegExp {
  const hasEndAnchor = pattern.endsWith('$');
  const body = hasEndAnchor ? pattern.slice(0, -1) : pattern;
  let regexStr = '^';
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch === '*') {
      regexStr += '.*';
    } else {
      regexStr += ch.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  if (hasEndAnchor) {
    regexStr += '$';
  }
  return new RegExp(regexStr);
}

function evaluateRulesForPath(
  rules: RobotsRule[],
  targetPath: string
): { allowed: boolean; matchedRule: RobotsRule | null } {
  let bestRule: RobotsRule | null = null;
  let bestLength = -1;

  for (const rule of rules) {
    // Per RFC 9309: empty Disallow means allow all (does not match/block); empty Allow is ignored.
    if (!rule.pattern) continue;

    const regex = compileRobotsPattern(rule.pattern);
    if (!regex.test(targetPath)) continue;

    const len = rule.pattern.length;
    if (
      len > bestLength ||
      (len === bestLength && rule.directive === 'allow' && bestRule?.directive === 'disallow')
    ) {
      bestLength = len;
      bestRule = rule;
    }
  }

  if (!bestRule) {
    return { allowed: true, matchedRule: null };
  }

  return {
    allowed: bestRule.directive === 'allow',
    matchedRule: bestRule,
  };
}

function buildRecommendation(bot: AiBotSpec, allowed: boolean): string {
  if (allowed) {
    return `Permitido (${bot.categoryLabel}). Coherente con visibilidad en ${bot.operator}.`;
  }
  if (bot.recommendedDual === 'Allow') {
    return `Bloqueado actualmente. Para no perder citas en vivo ni búsqueda (${bot.categoryLabel}), cambia a Allow: / y verifica que el WAF no devuelva 403.`;
  }
  return `Bloqueado actualmente (${bot.categoryLabel}). Aceptable en estrategia dual si deseas excluir entrenamiento; cámbialo a Allow: / si buscas apertura GEO total.`;
}

function parseRobotsTxt(rawInput: string) {
  const normalized = rawInput
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  const lines = normalized.split('\n');
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  const llmsReferences: string[] = [];
  const cloudflareSignals = new Set<string>();

  let currentAgents: string[] = [];
  let currentRules: RobotsRule[] = [];
  let hasSeenRules = false;

  const flushGroup = () => {
    if (currentAgents.length > 0) {
      groups.push({
        agents: currentAgents,
        rules: currentRules,
      });
    }
    currentAgents = [];
    currentRules = [];
    hasSeenRules = false;
  };

  for (const rawLine of lines) {
    const trimmedRaw = rawLine.trim();

    if (/managed by cloudflare/i.test(trimmedRaw)) {
      cloudflareSignals.add('Managed by Cloudflare');
    }
    if (/bot preference sync/i.test(trimmedRaw)) {
      cloudflareSignals.add('Bot Preference Sync');
    }
    if (/ai crawl control/i.test(trimmedRaw)) {
      cloudflareSignals.add('Cloudflare AI Crawl Control');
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

    const colonIdx = clean.indexOf(':');
    if (colonIdx === -1) {
      continue;
    }

    const field = clean.slice(0, colonIdx).trim().toLowerCase();
    const value = clean.slice(colonIdx + 1).trim();

    if (field === 'sitemap') {
      if (value && !sitemaps.includes(value)) {
        sitemaps.push(value);
      }
      continue;
    }

    if (field === 'user-agent') {
      if (hasSeenRules) {
        flushGroup();
      }
      if (value) {
        currentAgents.push(value.toLowerCase());
      }
      continue;
    }

    if (field === 'allow' || field === 'disallow') {
      hasSeenRules = true;
      if (currentAgents.length > 0) {
        currentRules.push({
          directive: field,
          pattern: value,
          rawLine: `${field === 'allow' ? 'Allow' : 'Disallow'}: ${value}`,
        });
      }
      continue;
    }

    // Non-standard directives (e.g. Content-Signal, Crawl-delay) do not participate in Allow/Disallow matching,
    // though they do belong to the active group structurally.
    if (field === 'content-signal') {
      hasSeenRules = true;
      continue;
    }

    if (field === 'crawl-delay') {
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
    cloudflareSignals: Array.from(cloudflareSignals),
  };
}

function classifyStrategy(evaluations: RobotsBotEvaluation[]): RobotsStrategy {
  const byUa = new Map(evaluations.map((b) => [b.user_agent, b.allowed]));
  const allowedCount = evaluations.filter((b) => b.allowed).length;
  const blockedCount = evaluations.length - allowedCount;

  if (blockedCount === 0) {
    return 'OPEN_GEO';
  }

  if (allowedCount === 0) {
    return 'DEFENSIVE_BLOCK';
  }

  const aiSearchFetchAllowed =
    Boolean(byUa.get('OAI-SearchBot')) &&
    Boolean(byUa.get('ChatGPT-User')) &&
    Boolean(byUa.get('Claude-User')) &&
    Boolean(byUa.get('PerplexityBot'));

  const coreTrainingBlocked =
    !byUa.get('GPTBot') && !byUa.get('ClaudeBot');

  if (aiSearchFetchAllowed && coreTrainingBlocked) {
    return 'DUAL_STRATEGY';
  }

  const allAiBlocked =
    !byUa.get('GPTBot') &&
    !byUa.get('OAI-SearchBot') &&
    !byUa.get('ChatGPT-User') &&
    !byUa.get('ClaudeBot') &&
    !byUa.get('Claude-User') &&
    !byUa.get('PerplexityBot');

  if (allAiBlocked) {
    return 'DEFENSIVE_BLOCK';
  }

  return 'MIXED_CUSTOM';
}

export function checkRobotsMatrix(input: CheckRobotsMatrixInput): CheckRobotsMatrixResult {
  const targetPath = normalizeTargetPath(input.target_path);
  const parsed = parseRobotsTxt(input.robots_txt ?? '');

  const bots: RobotsBotEvaluation[] = AI_BOTS_MATRIX.map((bot) => {
    if (parsed.normalizedEmpty) {
      return {
        user_agent: bot.userAgent,
        operator: bot.operator,
        category: bot.category,
        allowed: true,
        status: 'ALLOW',
        matched_agent: null,
        matched_rule: null,
        reason: 'robots.txt vacío o ausente: RFC 9309 permite rastreo completo por defecto.',
        recommendation: buildRecommendation(bot, true),
      };
    }

    const uaLower = bot.userAgent.toLowerCase();
    const exactGroups = parsed.groups.filter((g) => g.agents.includes(uaLower));
    const wildcardGroups = parsed.groups.filter((g) => g.agents.includes('*'));

    let selectedGroups: RobotsGroup[] = [];
    let matchedAgent: string | null = null;

    if (exactGroups.length > 0) {
      selectedGroups = exactGroups;
      matchedAgent = bot.userAgent;
    } else if (wildcardGroups.length > 0) {
      selectedGroups = wildcardGroups;
      matchedAgent = '*';
    }

    if (selectedGroups.length === 0) {
      return {
        user_agent: bot.userAgent,
        operator: bot.operator,
        category: bot.category,
        allowed: true,
        status: 'ALLOW',
        matched_agent: null,
        matched_rule: null,
        reason: `Sin grupo específico ni comodín (*) aplicable a ${bot.userAgent}; permitido por defecto (RFC 9309).`,
        recommendation: buildRecommendation(bot, true),
      };
    }

    const mergedRules = selectedGroups.flatMap((g) => g.rules);
    const outcome = evaluateRulesForPath(mergedRules, targetPath);
    const matchedRuleText = outcome.matchedRule ? outcome.matchedRule.rawLine : null;

    const reason = outcome.matchedRule
      ? `Grupo "${matchedAgent}" coincide con "${outcome.matchedRule.rawLine}" para la ruta "${targetPath}".`
      : `Grupo "${matchedAgent}" sin regla restrictiva coincidente para "${targetPath}"; permitido por RFC 9309.`;

    return {
      user_agent: bot.userAgent,
      operator: bot.operator,
      category: bot.category,
      allowed: outcome.allowed,
      status: outcome.allowed ? 'ALLOW' : 'DISALLOW',
      matched_agent: matchedAgent,
      matched_rule: matchedRuleText,
      reason,
      recommendation: buildRecommendation(bot, outcome.allowed),
    };
  });

  const allowedCount = bots.filter((b) => b.allowed).length;
  const blockedCount = bots.length - allowedCount;

  const summary = {
    openai_blocked: bots
      .filter((b) => !b.allowed && b.operator === 'OpenAI')
      .map((b) => b.user_agent),
    anthropic_blocked: bots
      .filter((b) => !b.allowed && b.operator === 'Anthropic')
      .map((b) => b.user_agent),
    google_blocked: bots
      .filter((b) => !b.allowed && b.operator === 'Google')
      .map((b) => b.user_agent),
    perplexity_blocked: bots
      .filter((b) => !b.allowed && b.operator === 'Perplexity AI')
      .map((b) => b.user_agent),
    apple_blocked: bots
      .filter((b) => !b.allowed && b.operator === 'Apple')
      .map((b) => b.user_agent),
    other_blocked: bots
      .filter(
        (b) =>
          !b.allowed &&
          !['OpenAI', 'Anthropic', 'Google', 'Perplexity AI', 'Apple'].includes(b.operator)
      )
      .map((b) => b.user_agent),
  };

  return {
    target_path: targetPath,
    total_bots: bots.length,
    allowed_count: allowedCount,
    blocked_count: blockedCount,
    strategy_detected: parsed.normalizedEmpty ? 'OPEN_GEO' : classifyStrategy(bots),
    cloudflare_managed_detected: parsed.cloudflareSignals.length > 0,
    cloudflare_signals: parsed.cloudflareSignals,
    sitemaps: parsed.sitemaps,
    llms_references: parsed.llmsReferences,
    bots,
    summary,
    privacy_guarantee: '100% local (0 bytes out)',
  };
}
