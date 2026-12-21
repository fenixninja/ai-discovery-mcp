import dns from 'node:dns/promises';
import net from 'node:net';
import { checkRobotsMatrix, type CheckRobotsMatrixResult } from './robots.js';

const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB
const NEUTRAL_USER_AGENT = 'ai-discovery-mcp/1.0 (+https://geo.fenix.ninja/)';
const CORE_BOTS = ['GPTBot', 'ClaudeBot', 'ChatGPT-User', 'Claude-User'] as const;
const EXTENDED_BOTS = ['OAI-SearchBot', 'PerplexityBot'] as const;

export interface AuditLiveDomainInput {
  domain: string;
  timeout_ms?: number;
}

export interface AuditLiveDomainOptions {
  fetchImpl?: typeof fetch;
  allowPrivateHosts?: boolean;
}

export type AuditCheckStatus = 'PASS' | 'WARN' | 'FAIL';

export interface AuditCheckBreakdown {
  id: string;
  label: string;
  weight: number;
  earned: number;
  status: AuditCheckStatus;
  evidence: string;
  fix: string;
}

export type BotProbeVerdict =
  | 'ALLOW'
  | 'BLOCKED_BY_ROBOTS'
  | 'BLOCKED_BY_EDGE_WAF'
  | 'ERROR';

export interface BotProbeResult {
  user_agent: string;
  core_mandatory: boolean;
  robots_txt_allowed: boolean;
  http_status: number | null;
  cf_mitigated: string | null;
  edge_blocked: boolean;
  status: BotProbeVerdict;
  evidence: string;
}

export interface ActionableFix {
  priority: 'P0' | 'P1' | 'P2';
  issue: string;
  steps: string[];
  verify_cmd: string;
}

export interface AuditLiveDomainResult {
  domain: string;
  normalized_origin: string;
  audited_at_utc: string;
  score: number;
  grade: 'EXCELLENT' | 'GOOD' | 'NEEDS_WORK' | 'CRITICAL';
  cloudflare_detected: boolean;
  cloudflare_managed_robots_detected: boolean;
  edge_blocks_detected: string[];
  checks: AuditCheckBreakdown[];
  robots_matrix: CheckRobotsMatrixResult | null;
  bot_probes: BotProbeResult[];
  fixes: ActionableFix[];
}

interface SafeFetchResponse {
  ok: boolean;
  status: number;
  finalUrl: string;
  headers: Headers;
  contentType: string;
  body: string;
  truncated: boolean;
  error?: string;
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function expandIpv6(ip: string): string[] | null {
  const zoneIdx = ip.indexOf('%');
  const clean = (zoneIdx === -1 ? ip : ip.slice(0, zoneIdx)).toLowerCase();
  const halves = clean.split('::');
  if (halves.length > 2) return null;

  const parsePart = (part: string): string[] | null => {
    if (!part) return [];
    const tokens = part.split(':');
    const out: string[] = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const tok = tokens[i];
      if (tok.includes('.')) {
        if (i !== tokens.length - 1) return null;
        const octets = tok.split('.').map((o) => Number.parseInt(o, 10));
        if (octets.length !== 4 || octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
          return null;
        }
        out.push(((octets[0] << 8) | octets[1]).toString(16).padStart(4, '0'));
        out.push(((octets[2] << 8) | octets[3]).toString(16).padStart(4, '0'));
      } else {
        if (!/^[0-9a-f]{1,4}$/i.test(tok)) return null;
        out.push(tok.padStart(4, '0'));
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
  return [...left, ...Array<string>(missing).fill('0000'), ...right];
}

function isPrivateIpv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    return true;
  }
  const groups = expandIpv6(lower);
  if (!groups) return true;

  const joined = groups.join(':');
  // :: (unspecified) or ::1 (loopback)
  if (joined === '0000:0000:0000:0000:0000:0000:0000:0000') return true;
  if (joined === '0000:0000:0000:0000:0000:0000:0000:0001') return true;
  // ::ffff:0:0/96 (IPv4-mapped IPv6)
  if (joined.startsWith('0000:0000:0000:0000:0000:ffff:')) return true;

  const first = Number.parseInt(groups[0], 16);
  // fc00::/7 (Unique local addresses)
  if ((first & 0xfe00) === 0xfc00) return true;
  // fe80::/10 (Link-local)
  if ((first & 0xffc0) === 0xfe80) return true;
  // ff00::/8 (Multicast)
  if ((first & 0xff00) === 0xff00) return true;

  return false;
}

function isPrivateOrBlockedIp(ip: string): boolean {
  const ipVer = net.isIP(ip);
  if (ipVer === 4) return isPrivateIpv4(ip);
  if (ipVer === 6) return isPrivateIpv6(ip);
  return false;
}

function assertPublicTargetUrl(urlObj: URL, allowPrivateHosts: boolean): void {
  if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
    throw new Error(
      `Esquema no permitido (${urlObj.protocol}): solo se aceptan URLs http:// o https://.`
    );
  }
  if (urlObj.username !== '' || urlObj.password !== '') {
    throw new Error(
      'URL rechazada por seguridad: no se permiten credenciales embebidas (user:pass@host).'
    );
  }
  const hostname = urlObj.hostname
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '')
    .toLowerCase();
  if (!hostname) {
    throw new Error('Hostname vacío o inválido en la URL objetivo.');
  }

  if (allowPrivateHosts) {
    return;
  }

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localdomain')
  ) {
    throw new Error(
      `Destino bloqueado por protección SSRF (${hostname}): no se permiten hosts locales o internos.`
    );
  }

  if (/^\d+$/.test(hostname) || /^0x[0-9a-f]+$/i.test(hostname)) {
    throw new Error(
      `Destino bloqueado por protección SSRF (${hostname}): formato numérico de IP no permitido.`
    );
  }

  const ipVer = net.isIP(hostname);
  if (ipVer !== 0 && isPrivateOrBlockedIp(hostname)) {
    throw new Error(
      `Destino bloqueado por protección SSRF (${hostname}): dirección IP privada, loopback o link-local.`
    );
  }
}

async function assertResolvedDnsPublic(
  urlObj: URL,
  allowPrivateHosts: boolean,
  hasCustomFetch: boolean
): Promise<void> {
  if (allowPrivateHosts || hasCustomFetch) return;
  const hostname = urlObj.hostname
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '')
    .toLowerCase();
  if (!hostname || net.isIP(hostname) !== 0) return;

  try {
    const records = await dns.lookup(hostname, { all: true });
    for (const rec of records) {
      if (isPrivateOrBlockedIp(rec.address)) {
        throw new Error(
          `Destino bloqueado por protección SSRF: ${hostname} resuelve a IP privada/interna (${rec.address}).`
        );
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('SSRF')) {
      throw err;
    }
    // Let fetch handle NXDOMAIN / transient DNS errors cleanly.
  }
}

function normalizeTargetDomain(rawDomain: string): URL {
  const trimmed = rawDomain.trim();
  if (!trimmed) {
    throw new Error('El parámetro domain es obligatorio.');
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`URL o dominio inválido: "${rawDomain}".`);
  }

  return parsed;
}

async function readBoundedBody(res: Response): Promise<{ text: string; truncated: boolean }> {
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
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
          await reader.cancel().catch(() => {});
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
      text: new TextDecoder('utf-8').decode(combined),
      truncated,
    };
  }

  // Fallback for minimal mocked Response objects in tests
  const raw = await res.text();
  if (Buffer.byteLength(raw, 'utf-8') > MAX_BODY_BYTES) {
    return {
      text: Buffer.from(raw, 'utf-8').subarray(0, MAX_BODY_BYTES).toString('utf-8'),
      truncated: true,
    };
  }
  return { text: raw, truncated: false };
}

async function safeFetchManualRedirects(
  targetUrl: string,
  userAgent: string,
  timeoutMs: number,
  fetchFn: typeof fetch,
  allowPrivateHosts: boolean,
  hasCustomFetch: boolean
): Promise<SafeFetchResponse> {
  let currentUrl = new URL(targetUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    assertPublicTargetUrl(currentUrl, allowPrivateHosts);
    await assertResolvedDnsPublic(currentUrl, allowPrivateHosts, hasCustomFetch);

    let res: Response;
    try {
      res = await fetchFn(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': userAgent,
          Accept: 'text/html,application/xhtml+xml,application/json,text/plain,application/xml,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      return {
        ok: false,
        status: 0,
        finalUrl: currentUrl.toString(),
        headers: new Headers(),
        contentType: '',
        body: '',
        truncated: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      await res.body?.cancel().catch(() => {});

      if (!location) {
        return {
          ok: false,
          status: res.status,
          finalUrl: currentUrl.toString(),
          headers: res.headers,
          contentType: res.headers.get('content-type') ?? '',
          body: '',
          truncated: false,
          error: `Redirección HTTP ${res.status} sin cabecera Location.`,
        };
      }

      if (hop === MAX_REDIRECTS) {
        return {
          ok: false,
          status: res.status,
          finalUrl: currentUrl.toString(),
          headers: res.headers,
          contentType: res.headers.get('content-type') ?? '',
          body: '',
          truncated: false,
          error: `Límite máximo de redirecciones excedido (> ${MAX_REDIRECTS}).`,
        };
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        return {
          ok: false,
          status: res.status,
          finalUrl: currentUrl.toString(),
          headers: res.headers,
          contentType: '',
          body: '',
          truncated: false,
          error: `Cabecera Location inválida en redirección: ${location}`,
        };
      }

      assertPublicTargetUrl(nextUrl, allowPrivateHosts);
      currentUrl = nextUrl;
      continue;
    }

    const { text, truncated } = await readBoundedBody(res);
    const contentType = res.headers.get('content-type') ?? '';
    return {
      ok: res.status >= 200 && res.status < 300,
      status: res.status,
      finalUrl: currentUrl.toString(),
      headers: res.headers,
      contentType,
      body: text,
      truncated,
    };
  }

  return {
    ok: false,
    status: 0,
    finalUrl: currentUrl.toString(),
    headers: new Headers(),
    contentType: '',
    body: '',
    truncated: false,
    error: 'Flujo de redirecciones terminado inesperadamente.',
  };
}

function parseTagAttributes(tagStr: string): Record<string, string> {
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

function extractHtmlSignals(html: string) {
  let canonicalUrl: string | null = null;
  let alternateLlmsHref: string | null = null;
  let ogImageUrl: string | null = null;
  let jsonLdValid = false;
  let jsonLdHasSchemaContext = false;

  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const attrs = parseTagAttributes(tag);
    const relTokens = (attrs['rel'] ?? '').toLowerCase().split(/\s+/);
    const href = attrs['href'] ?? '';
    const type = (attrs['type'] ?? '').toLowerCase();

    if (relTokens.includes('canonical') && href) {
      canonicalUrl = href;
    }
    if (
      relTokens.includes('alternate') &&
      (type.includes('text/plain') || type.includes('text/markdown') || /llms(?:-full)?\.txt/i.test(href))
    ) {
      alternateLlmsHref = href;
    }
  }

  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const attrs = parseTagAttributes(tag);
    const prop = (attrs['property'] ?? '').toLowerCase();
    const name = (attrs['name'] ?? '').toLowerCase();
    const content = attrs['content'] ?? '';
    if ((prop === 'og:image' || name === 'og:image') && content) {
      ogImageUrl = content;
    }
  }

  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let scriptMatch: RegExpExecArray | null;
  while ((scriptMatch = scriptRegex.exec(html)) !== null) {
    const attrs = parseTagAttributes(`<script ${scriptMatch[1]}>`);
    const type = (attrs['type'] ?? '').toLowerCase();
    if (type !== 'application/ld+json') continue;

    const rawJson = scriptMatch[2].trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        jsonLdValid = true;
        if (
          Boolean(parsed['@context']) &&
          (Boolean(parsed['@type']) || Array.isArray(parsed['@graph']))
        ) {
          jsonLdHasSchemaContext = true;
        }
      }
    } catch {
      // invalid JSON-LD block
    }
  }

  const visibleText = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    canonicalUrl,
    alternateLlmsHref,
    ogImageUrl,
    jsonLdValid,
    jsonLdHasSchemaContext,
    visibleTextChars: visibleText.length,
  };
}

function isHtmlContentType(ct: string): boolean {
  return /\btext\/html\b|\bapplication\/xhtml\+xml\b/i.test(ct);
}

function detectEdgeWafBlock(res: SafeFetchResponse): {
  blocked: boolean;
  cfMitigated: string | null;
  reason: string;
} {
  const cfMitigated = res.headers.get('cf-mitigated');
  if (cfMitigated) {
    return {
      blocked: true,
      cfMitigated,
      reason: `Cabecera cf-mitigated: ${cfMitigated} (HTTP ${res.status})`,
    };
  }
  if (res.status === 403 || res.status === 401 || res.status === 429 || res.status === 503) {
    return {
      blocked: true,
      cfMitigated: null,
      reason: `HTTP ${res.status} en el edge/WAF`,
    };
  }
  if (
    /Just a moment\.\.\.|\/cdn-cgi\/challenge-platform|Attention Required!\s*\|\s*Cloudflare/i.test(
      res.body
    )
  ) {
    return {
      blocked: true,
      cfMitigated: null,
      reason: `Página de reto/challenge Cloudflare detectada (HTTP ${res.status})`,
    };
  }
  return {
    blocked: false,
    cfMitigated: null,
    reason: `HTTP ${res.status}`,
  };
}

export async function auditLiveDomain(
  input: AuditLiveDomainInput,
  options?: AuditLiveDomainOptions
): Promise<AuditLiveDomainResult> {
  const timeoutMs = Math.min(20000, Math.max(1000, input.timeout_ms ?? 8000));
  const allowPrivateHosts =
    options?.allowPrivateHosts ?? process.env.AI_DISCOVERY_ALLOW_LOCALHOST === '1';
  const hasCustomFetch = Boolean(options?.fetchImpl);
  const fetchFn = options?.fetchImpl ?? globalThis.fetch;

  const initialUrl = normalizeTargetDomain(input.domain);
  assertPublicTargetUrl(initialUrl, allowPrivateHosts);
  const normalizedOrigin = initialUrl.origin;

  // Fetch core endpoints in parallel
  const [homeRes, robotsRes, sitemapRes, llmsRes, llmsFullRes, agentRes] =
    await Promise.all([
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
      ),
    ]);

  // Probe the 4 mandatory bots + 2 extended bots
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
      ),
    }))
  );

  // Detect Cloudflare overall presence
  const allHeaders = [homeRes.headers, robotsRes.headers, ...probeResponses.map((p) => p.res.headers)];
  const cloudflareDetected = allHeaders.some((h) => {
    const server = (h.get('server') ?? '').toLowerCase();
    return (
      server.includes('cloudflare') ||
      Boolean(h.get('cf-ray')) ||
      Boolean(h.get('cf-cache-status')) ||
      Boolean(h.get('cf-mitigated'))
    );
  });

  // Analyze HTML
  const homeIsHtml = homeRes.ok && (isHtmlContentType(homeRes.contentType) || /<html\b/i.test(homeRes.body));
  const htmlSignals = homeIsHtml
    ? extractHtmlSignals(homeRes.body)
    : {
        canonicalUrl: null,
        alternateLlmsHref: null,
        ogImageUrl: null,
        jsonLdValid: false,
        jsonLdHasSchemaContext: false,
        visibleTextChars: 0,
      };

  // Analyze robots.txt
  const robotsValidFile =
    robotsRes.ok &&
    !isHtmlContentType(robotsRes.contentType) &&
    !/^\s*<!doctype\s+html/i.test(robotsRes.body);
  const robotsMatrix = robotsValidFile
    ? checkRobotsMatrix({ robots_txt: robotsRes.body, target_path: '/' })
    : null;

  const cfManagedRobotsDetected = Boolean(
    robotsMatrix?.cloudflare_managed_detected ||
      (robotsValidFile &&
        /(managed by cloudflare|bot preference sync|ai crawl control|content-signal\s*:)/i.test(
          robotsRes.body
        ))
  );

  // Evaluate bot probes
  const robotsBotMap = new Map(
    (robotsMatrix?.bots ?? []).map((b) => [b.user_agent, b.allowed])
  );
  const edgeBlocksDetected: string[] = [];

  const botProbes: BotProbeResult[] = probeResponses.map(({ botUa, res }) => {
    const isCore = (CORE_BOTS as readonly string[]).includes(botUa);
    const robotsAllowed = robotsMatrix ? (robotsBotMap.get(botUa) ?? true) : true;

    if (res.error || res.status === 0) {
      return {
        user_agent: botUa,
        core_mandatory: isCore,
        robots_txt_allowed: robotsAllowed,
        http_status: res.status || null,
        cf_mitigated: res.headers.get('cf-mitigated'),
        edge_blocked: false,
        status: 'ERROR',
        evidence: res.error ?? 'Error de red al consultar el origen.',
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
        status: 'BLOCKED_BY_EDGE_WAF',
        evidence: edgeCheck.reason,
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
        status: 'BLOCKED_BY_ROBOTS',
        evidence: `Edge HTTP ${res.status}, pero bloqueado por robots.txt (Disallow).`,
      };
    }

    return {
      user_agent: botUa,
      core_mandatory: isCore,
      robots_txt_allowed: true,
      http_status: res.status,
      cf_mitigated: null,
      edge_blocked: false,
      status: res.ok ? 'ALLOW' : 'ERROR',
      evidence: res.ok
        ? `HTTP ${res.status} en el edge + permitido en robots.txt.`
        : `HTTP ${res.status} inesperado.`,
    };
  });

  // Build deterministic 100-point rubric checks
  const checks: AuditCheckBreakdown[] = [];
  const fixes: ActionableFix[] = [];

  // 1. html_reachable_ssr (12 pts)
  let htmlEarned = 0;
  let htmlStatus: AuditCheckStatus = 'FAIL';
  if (homeRes.ok && homeIsHtml) {
    if (htmlSignals.visibleTextChars >= 250) {
      htmlEarned = 12;
      htmlStatus = 'PASS';
    } else {
      htmlEarned = 6;
      htmlStatus = 'WARN';
      fixes.push({
        priority: 'P1',
        issue: `HTML inicial escaso (${htmlSignals.visibleTextChars} chars visibles sin JS)`,
        steps: [
          'Habilitar SSR/SSG/prerender para entregar título, H1 y resumen en el primer byte HTML.',
          'Mantener <link rel="alternate" type="text/plain" href="/llms.txt"> en <head>.',
        ],
        verify_cmd: `curl -s ${normalizedOrigin}/ | grep -iE "<h1|canonical|llms.txt"`,
      });
    }
  } else {
    fixes.push({
      priority: 'P0',
      issue: `Página principal inaccesible o no HTML (${homeRes.error ?? `HTTP ${homeRes.status}`})`,
      steps: [
        'Verificar DNS, TLS y que GET / responda HTTP 200 text/html.',
      ],
      verify_cmd: `curl -i ${normalizedOrigin}/ | head -n 15`,
    });
  }
  checks.push({
    id: 'html_reachable_ssr',
    label: 'HTML accesible y contenido SSR sin JS',
    weight: 12,
    earned: htmlEarned,
    status: htmlStatus,
    evidence: homeRes.ok
      ? `HTTP ${homeRes.status} (${homeRes.contentType || 'sin Content-Type'}), ${htmlSignals.visibleTextChars} chars visibles sin JS.`
      : `Fallo en GET /: ${homeRes.error ?? `HTTP ${homeRes.status}`}`,
    fix: 'Entregar HTML semántico >= 250 chars en el primer byte HTTP 200.',
  });

  // 2. canonical_tag (8 pts)
  const canonicalIsHttp = Boolean(
    htmlSignals.canonicalUrl && /^https?:\/\//i.test(htmlSignals.canonicalUrl)
  );
  const canonicalEarned = canonicalIsHttp ? 8 : htmlSignals.canonicalUrl ? 4 : 0;
  const canonicalStatus: AuditCheckStatus = canonicalIsHttp
    ? 'PASS'
    : htmlSignals.canonicalUrl
      ? 'WARN'
      : 'FAIL';
  if (canonicalStatus !== 'PASS') {
    fixes.push({
      priority: 'P1',
      issue: 'Etiqueta <link rel="canonical"> ausente o sin URL http(s) absoluta',
      steps: [
        `Añadir <link rel="canonical" href="${normalizedOrigin}/"> dentro de <head>.`,
      ],
      verify_cmd: `curl -s ${normalizedOrigin}/ | grep -i canonical`,
    });
  }
  checks.push({
    id: 'canonical_tag',
    label: 'Etiqueta canonical absoluta',
    weight: 8,
    earned: canonicalEarned,
    status: canonicalStatus,
    evidence: htmlSignals.canonicalUrl
      ? `canonical="${htmlSignals.canonicalUrl}"`
      : 'No se encontró <link rel="canonical"> en el HTML inicial.',
    fix: `Declarar <link rel="canonical" href="${normalizedOrigin}/"> en <head>.`,
  });

  // 3. json_ld (10 pts)
  const jsonLdEarned = htmlSignals.jsonLdValid
    ? htmlSignals.jsonLdHasSchemaContext
      ? 10
      : 8
    : 0;
  const jsonLdStatus: AuditCheckStatus =
    jsonLdEarned === 10 ? 'PASS' : jsonLdEarned > 0 ? 'WARN' : 'FAIL';
  if (jsonLdStatus !== 'PASS') {
    fixes.push({
      priority: 'P1',
      issue: 'JSON-LD Schema.org ausente, inválido o incompleto',
      steps: [
        'Insertar <script type="application/ld+json"> con @context "https://schema.org", @type y @id canónico.',
      ],
      verify_cmd: `curl -s ${normalizedOrigin}/ | grep -i "application/ld+json"`,
    });
  }
  checks.push({
    id: 'json_ld',
    label: 'Datos estructurados JSON-LD Schema.org',
    weight: 10,
    earned: jsonLdEarned,
    status: jsonLdStatus,
    evidence: htmlSignals.jsonLdValid
      ? htmlSignals.jsonLdHasSchemaContext
        ? 'JSON-LD válido con @context y @type/@graph.'
        : 'JSON-LD parseable pero falta @context o @type/@graph.'
      : 'No se encontró bloque <script type="application/ld+json"> parseable.',
    fix: 'Añadir bloque JSON-LD válido con @context, @type/@graph y @id unificado.',
  });

  // 4. og_image (6 pts)
  const hasOgImage = Boolean(htmlSignals.ogImageUrl);
  if (!hasOgImage) {
    fixes.push({
      priority: 'P2',
      issue: 'Falta meta og:image para tarjetas sociales y previews de agentes',
      steps: [`Añadir <meta property="og:image" content="${normalizedOrigin}/og-image.png"> en <head>.`],
      verify_cmd: `curl -s ${normalizedOrigin}/ | grep -i "og:image"`,
    });
  }
  checks.push({
    id: 'og_image',
    label: 'Metadato OpenGraph og:image',
    weight: 6,
    earned: hasOgImage ? 6 : 0,
    status: hasOgImage ? 'PASS' : 'FAIL',
    evidence: htmlSignals.ogImageUrl
      ? `og:image="${htmlSignals.ogImageUrl}"`
      : 'No se detectó <meta property="og:image">.',
    fix: 'Definir <meta property="og:image"> con URL pública accesible HTTP 200.',
  });

  // 5. robots_txt (10 pts)
  if (!robotsValidFile) {
    fixes.push({
      priority: 'P0',
      issue: '/robots.txt ausente o devuelto como HTML fallback',
      steps: [
        'Publicar /robots.txt con Content-Type: text/plain; charset=utf-8.',
        'Declarar Allow: / para bots de búsqueda/IA y enlazar Sitemap.',
      ],
      verify_cmd: `curl -i ${normalizedOrigin}/robots.txt`,
    });
  }
  checks.push({
    id: 'robots_txt',
    label: 'Disponibilidad de /robots.txt no HTML',
    weight: 10,
    earned: robotsValidFile ? 10 : 0,
    status: robotsValidFile ? 'PASS' : 'FAIL',
    evidence: robotsValidFile
      ? `HTTP ${robotsRes.status} (${robotsRes.contentType}), ${robotsMatrix?.allowed_count ?? 14}/14 bots permitidos (${robotsMatrix?.strategy_detected ?? 'OPEN_GEO'}).`
      : `Fallo en /robots.txt: ${robotsRes.error ?? `HTTP ${robotsRes.status} (${robotsRes.contentType || 'sin tipo'})`}`,
    fix: 'Servir /robots.txt válido con Content-Type text/plain.',
  });

  // 6. no_cf_managed_robots (8 pts)
  if (cfManagedRobotsDetected) {
    fixes.push({
      priority: 'P0',
      issue: 'Cloudflare Managed robots.txt / Bot Preference Sync está sobrescribiendo tu origen',
      steps: [
        'Cloudflare Dashboard -> Security -> Bots / AI Crawl Control: desactivar "Managed robots.txt" / "Bot Preference Sync".',
        `Cloudflare Caching -> Configuration -> Purge Custom URL: ${normalizedOrigin}/robots.txt`,
      ],
      verify_cmd: `curl -s ${normalizedOrigin}/robots.txt`,
    });
  }
  checks.push({
    id: 'no_cf_managed_robots',
    label: 'Sin sobrescritura Cloudflare Managed robots.txt / Bot Preference Sync',
    weight: 8,
    earned: cfManagedRobotsDetected ? 0 : 8,
    status: cfManagedRobotsDetected ? 'FAIL' : 'PASS',
    evidence: cfManagedRobotsDetected
      ? `Detectadas señales de Cloudflare Managed robots.txt / Bot Preference Sync (${robotsMatrix?.cloudflare_signals.join(', ') || 'Content-Signal'}).`
      : 'Sin indicios de sobrescritura automática en /robots.txt.',
    fix: 'Desactivar Managed robots.txt / Bot Preference Sync en Cloudflare AI Crawl Control.',
  });

  // 7. bot_access_core_4 (16 pts: 4 pts each for GPTBot, ClaudeBot, ChatGPT-User, Claude-User)
  const coreProbes = botProbes.filter((p) => p.core_mandatory);
  const coreEarned = coreProbes.reduce((acc, p) => acc + (p.status === 'ALLOW' ? 4 : 0), 0);
  const coreBlockedEdge = coreProbes.filter((p) => p.status === 'BLOCKED_BY_EDGE_WAF');
  const coreBlockedRobots = coreProbes.filter((p) => p.status === 'BLOCKED_BY_ROBOTS');

  if (coreBlockedEdge.length > 0) {
    const names = coreBlockedEdge.map((b) => b.user_agent).join(', ');
    fixes.push({
      priority: 'P0',
      issue: `Bloqueo accidental en Edge/WAF (403/Challenge) contra ${names}`,
      steps: [
        'En Cloudflare Security -> Bots: cambiar "Block AI Bots" a "Do not block" (o permitir bots verificados).',
        'En Security -> WAF -> Custom Rules: añadir regla Skip Super Bot Fight Mode para ChatGPT-User, Claude-User, OAI-SearchBot y PerplexityBot en GET/HEAD públicos.',
      ],
      verify_cmd: `curl -s -o /dev/null -w "%{http_code}\\n" -A "ChatGPT-User/1.0" ${normalizedOrigin}/`,
    });
  }
  if (coreBlockedRobots.length > 0) {
    const trainingBlocked = coreBlockedRobots.filter((b) =>
      ['GPTBot', 'ClaudeBot'].includes(b.user_agent)
    );
    const fetchBlocked = coreBlockedRobots.filter((b) =>
      ['ChatGPT-User', 'Claude-User'].includes(b.user_agent)
    );
    if (fetchBlocked.length > 0) {
      fixes.push({
        priority: 'P0',
        issue: `robots.txt bloquea fetchers interactivos (${fetchBlocked.map((b) => b.user_agent).join(', ')})`,
        steps: ['Añadir Allow: / para ChatGPT-User y Claude-User en robots.txt para permitir citas bajo demanda.'],
        verify_cmd: `curl -s ${normalizedOrigin}/robots.txt`,
      });
    } else if (trainingBlocked.length > 0) {
      fixes.push({
        priority: 'P2',
        issue: `robots.txt bloquea bots de entrenamiento (${trainingBlocked.map((b) => b.user_agent).join(', ')}) — posible estrategia dual`,
        steps: [
          'Si es intencional (Dual Strategy), mantener así; si deseas máxima visibilidad en entrenamiento fundacional (Open GEO), cambiar a Allow: /.',
        ],
        verify_cmd: `curl -s ${normalizedOrigin}/robots.txt`,
      });
    }
  }

  checks.push({
    id: 'bot_access_core_4',
    label: 'Acceso efectivo GPTBot, ClaudeBot, ChatGPT-User y Claude-User',
    weight: 16,
    earned: coreEarned,
    status: coreEarned === 16 ? 'PASS' : coreEarned >= 8 ? 'WARN' : 'FAIL',
    evidence: coreProbes
      .map((p) => `${p.user_agent}: ${p.status} (HTTP ${p.http_status ?? 'ERR'})`)
      .join(' | '),
    fix: 'Permitir HTTP 200 en el edge y en robots.txt para los agentes requeridos por tu estrategia.',
  });

  // 8. sitemap_xml (8 pts)
  const sitemapValid =
    sitemapRes.ok &&
    !isHtmlContentType(sitemapRes.contentType) &&
    /<(urlset|sitemapindex)\b/i.test(sitemapRes.body);
  if (!sitemapValid) {
    fixes.push({
      priority: 'P1',
      issue: '/sitemap.xml ausente o XML inválido',
      steps: ['Publicar /sitemap.xml UTF-8 válido con <urlset> y enlazarlo en /robots.txt.'],
      verify_cmd: `curl -i ${normalizedOrigin}/sitemap.xml | head -n 15`,
    });
  }
  checks.push({
    id: 'sitemap_xml',
    label: 'Sitemap XML válido (/sitemap.xml)',
    weight: 8,
    earned: sitemapValid ? 8 : 0,
    status: sitemapValid ? 'PASS' : 'FAIL',
    evidence: sitemapValid
      ? `HTTP ${sitemapRes.status} XML válido (<urlset>/<sitemapindex>).`
      : `Fallo en /sitemap.xml: ${sitemapRes.error ?? `HTTP ${sitemapRes.status}`}`,
    fix: 'Servir /sitemap.xml con Content-Type application/xml y estructura <urlset> válida.',
  });

  // 9. llms_txt (8 pts)
  const llmsValid =
    llmsRes.ok &&
    !isHtmlContentType(llmsRes.contentType) &&
    /\btext\/(plain|markdown)\b/i.test(llmsRes.contentType || 'text/plain') &&
    llmsRes.body.trim().length > 0;
  if (!llmsValid) {
    fixes.push({
      priority: 'P1',
      issue: '/llms.txt ausente o devuelto como HTML fallback',
      steps: [
        'Publicar /llms.txt siguiendo llmstxt.org con Content-Type: text/plain; charset=utf-8.',
        'Enlazar <link rel="alternate" type="text/plain" href="/llms.txt"> en <head>.',
      ],
      verify_cmd: `curl -i ${normalizedOrigin}/llms.txt`,
    });
  }
  checks.push({
    id: 'llms_txt',
    label: 'Índice ejecutivo /llms.txt (text/plain o text/markdown)',
    weight: 8,
    earned: llmsValid ? 8 : 0,
    status: llmsValid ? 'PASS' : 'FAIL',
    evidence: llmsValid
      ? `HTTP ${llmsRes.status} (${llmsRes.contentType}), ${llmsRes.body.trim().length} chars.`
      : `Fallo en /llms.txt: ${llmsRes.error ?? `HTTP ${llmsRes.status} (${llmsRes.contentType || 'sin tipo'})`}`,
    fix: 'Servir /llms.txt en texto plano/Markdown sin fallback a index.html.',
  });

  // 10. llms_full_txt (6 pts)
  const llmsFullValid =
    llmsFullRes.ok &&
    !isHtmlContentType(llmsFullRes.contentType) &&
    /\btext\/(plain|markdown)\b/i.test(llmsFullRes.contentType || 'text/plain') &&
    llmsFullRes.body.trim().length > 0;
  if (!llmsFullValid) {
    fixes.push({
      priority: 'P2',
      issue: '/llms-full.txt ausente o devuelto como HTML',
      steps: ['Publicar /llms-full.txt con el dossier técnico completo en Markdown.'],
      verify_cmd: `curl -i ${normalizedOrigin}/llms-full.txt | head -n 15`,
    });
  }
  checks.push({
    id: 'llms_full_txt',
    label: 'Dossier completo /llms-full.txt',
    weight: 6,
    earned: llmsFullValid ? 6 : 0,
    status: llmsFullValid ? 'PASS' : 'FAIL',
    evidence: llmsFullValid
      ? `HTTP ${llmsFullRes.status} (${llmsFullRes.contentType}), ${llmsFullRes.body.trim().length} chars.`
      : `Fallo en /llms-full.txt: ${llmsFullRes.error ?? `HTTP ${llmsFullRes.status}`}`,
    fix: 'Servir /llms-full.txt en text/plain o text/markdown.',
  });

  // 11. agent_json (8 pts)
  let agentJsonParsed = false;
  let agentHasCorsWildcard = false;
  if (agentRes.ok && !isHtmlContentType(agentRes.contentType)) {
    try {
      const parsed = JSON.parse(agentRes.body);
      if (parsed && typeof parsed === 'object') {
        agentJsonParsed = true;
        const acao = agentRes.headers.get('access-control-allow-origin') ?? '';
        agentHasCorsWildcard = acao.includes('*');
      }
    } catch {
      agentJsonParsed = false;
    }
  }
  const agentEarned = agentJsonParsed ? (agentHasCorsWildcard ? 8 : 6) : 0;
  const agentStatus: AuditCheckStatus =
    agentEarned === 8 ? 'PASS' : agentEarned === 6 ? 'WARN' : 'FAIL';

  if (!agentJsonParsed) {
    fixes.push({
      priority: 'P1',
      issue: `/.well-known/agent.json inaccesible o inválido (HTTP ${agentRes.status || 'ERR'})`,
      steps: [
        'Si usas GitHub Pages (Jekyll), añade `include: [".well-known"]` en _config.yml para evitar 404.',
        'Servir /.well-known/agent.json con Content-Type: application/json; charset=utf-8 y Access-Control-Allow-Origin: *.',
      ],
      verify_cmd: `curl -i ${normalizedOrigin}/.well-known/agent.json`,
    });
  } else if (!agentHasCorsWildcard) {
    fixes.push({
      priority: 'P2',
      issue: '/.well-known/agent.json carece de cabecera CORS Access-Control-Allow-Origin: *',
      steps: ['Configurar Access-Control-Allow-Origin: * en tu CDN/servidor para /.well-known/agent.json.'],
      verify_cmd: `curl -I ${normalizedOrigin}/.well-known/agent.json`,
    });
  }

  checks.push({
    id: 'agent_json',
    label: 'Manifiesto /.well-known/agent.json + CORS *',
    weight: 8,
    earned: agentEarned,
    status: agentStatus,
    evidence: agentJsonParsed
      ? `HTTP ${agentRes.status} JSON válido (${agentHasCorsWildcard ? 'con CORS *' : 'sin Access-Control-Allow-Origin: *'}).`
      : `Fallo en /.well-known/agent.json: ${agentRes.error ?? `HTTP ${agentRes.status}`}`,
    fix: 'Publicar JSON válido en /.well-known/agent.json con CORS *.',
  });

  const score = checks.reduce((acc, c) => acc + c.earned, 0);
  const grade: AuditLiveDomainResult['grade'] =
    score >= 90
      ? 'EXCELLENT'
      : score >= 75
        ? 'GOOD'
        : score >= 50
          ? 'NEEDS_WORK'
          : 'CRITICAL';

  const priorityOrder: Record<ActionableFix['priority'], number> = { P0: 0, P1: 1, P2: 2 };
  fixes.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  return {
    domain: input.domain,
    normalized_origin: normalizedOrigin,
    audited_at_utc: new Date().toISOString(),
    score,
    grade,
    cloudflare_detected: cloudflareDetected,
    cloudflare_managed_robots_detected: cfManagedRobotsDetected,
    edge_blocks_detected: edgeBlocksDetected,
    checks,
    robots_matrix: robotsMatrix,
    bot_probes: botProbes,
    fixes,
  };
}
