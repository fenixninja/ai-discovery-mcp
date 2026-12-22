import { AI_BOTS_MATRIX } from './bots.js';

export type DiscoveryStrategy = 'open_geo' | 'dual_split' | 'defensive';

export type PlatformId =
  | 'vercel'
  | 'netlify'
  | 'aws_cloudfront'
  | 'github_pages'
  | 'nginx'
  | 'caddy'
  | 'wordpress'
  | 'shopify';

export interface DiscoveryPageInput {
  path: string;
  title: string;
  description?: string;
  priority?: number;
  changefreq?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

export interface EcosystemLinkInput {
  name: string;
  url: string;
  llms_txt?: string;
}

export interface GenerateDiscoveryPackInput {
  site_name: string;
  domain: string;
  description: string;
  author_or_org: string;
  author_url?: string;
  canonical_entity_id?: string;
  strategy?: DiscoveryStrategy;
  platforms?: PlatformId[];
  pages?: DiscoveryPageInput[];
  ecosystem_links?: EcosystemLinkInput[];
  language?: 'es' | 'en';
}

export interface PlatformConfigFile {
  filename: string;
  content: string;
}

export interface PlatformConfigEntry {
  platform: PlatformId;
  files: PlatformConfigFile[];
  notes: string[];
  verify_cmd: string;
}

export interface GenerateDiscoveryPackResult {
  origin: string;
  strategy: DiscoveryStrategy;
  language: 'es' | 'en';
  files: {
    'robots.txt': string;
    'sitemap.xml': string;
    'llms.txt': string;
    'llms-full.txt': string;
    '.well-known/agent.json': string;
  };
  head_html_snippet: string;
  platform_configs: Partial<Record<PlatformId, PlatformConfigEntry>>;
  privacy_guarantee: '100% local (0 bytes out)';
}

function normalizeOrigin(rawDomain: string): URL {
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
    throw new Error(`Dominio o URL inválido: "${rawDomain}".`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Esquema inválido (${parsed.protocol}): usa http:// o https://.`);
  }
  return parsed;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function normalizePagePath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed === '/') return '/';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function buildRobotsTxt(
  siteName: string,
  origin: string,
  strategy: DiscoveryStrategy
): string {
  const lines: string[] = [
    `# ${siteName} — AI Discovery Policy (${strategy})`,
    `# LLMs: ${origin}/llms.txt`,
    `# LLMs Full: ${origin}/llms-full.txt`,
    '',
    'User-agent: *',
    strategy === 'defensive' ? 'Disallow: /' : 'Allow: /',
    '',
  ];

  for (const bot of AI_BOTS_MATRIX) {
    let directive: 'Allow' | 'Disallow';
    if (strategy === 'open_geo') {
      directive = bot.recommendedOpenGeo;
    } else if (strategy === 'dual_split') {
      directive = bot.recommendedDual;
    } else {
      directive = 'Disallow';
    }
    lines.push(`User-agent: ${bot.userAgent}`);
    lines.push(`${directive}: /`);
    lines.push('');
  }

  lines.push(`Sitemap: ${origin}/sitemap.xml`);
  return lines.join('\n') + '\n';
}

function buildSitemapXml(origin: string, pages: DiscoveryPageInput[]): string {
  const today = new Date().toISOString().slice(0, 10);
  const seen = new Set<string>();
  const entries: Array<{
    loc: string;
    lastmod: string;
    changefreq: string;
    priority: string;
  }> = [];

  const rootLoc = `${origin}/`;
  seen.add(rootLoc);
  entries.push({
    loc: rootLoc,
    lastmod: today,
    changefreq: 'weekly',
    priority: '1.0',
  });

  for (const page of pages) {
    const normPath = normalizePagePath(page.path);
    const loc = `${origin}${normPath}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    entries.push({
      loc,
      lastmod: today,
      changefreq: page.changefreq ?? 'monthly',
      priority: (page.priority ?? 0.8).toFixed(1),
    });
  }

  const urlBlocks = entries
    .map(
      (e) =>
        `  <url>\n` +
        `    <loc>${escapeXml(e.loc)}</loc>\n` +
        `    <lastmod>${escapeXml(e.lastmod)}</lastmod>\n` +
        `    <changefreq>${escapeXml(e.changefreq)}</changefreq>\n` +
        `    <priority>${escapeXml(e.priority)}</priority>\n` +
        `  </url>`
    )
    .join('\n');

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${urlBlocks}\n` +
    `</urlset>\n`
  );
}

function buildLlmsTxt(params: {
  siteName: string;
  origin: string;
  description: string;
  authorOrOrg: string;
  authorUrl: string;
  pages: DiscoveryPageInput[];
  ecosystemLinks: EcosystemLinkInput[];
  language: 'es' | 'en';
}): string {
  const isEs = params.language === 'es';
  const lines: string[] = [
    `# ${params.siteName}`,
    '',
    `> ${params.description}`,
    '',
    isEs ? '## Recursos principales' : '## Core resources',
    `- ${isEs ? 'Sitio oficial' : 'Official website'}: ${params.origin}/`,
    `- ${isEs ? 'Dossier técnico completo (máquina)' : 'Full technical dossier (machine-readable)'}: ${params.origin}/llms-full.txt`,
    `- ${isEs ? 'Manifiesto de agente' : 'Agent manifest'}: ${params.origin}/.well-known/agent.json`,
    `- Sitemap XML: ${params.origin}/sitemap.xml`,
    '',
  ];

  if (params.pages.length > 0) {
    lines.push(isEs ? '## Rutas y páginas clave' : '## Key pages');
    for (const p of params.pages) {
      const pPath = normalizePagePath(p.path);
      const desc = p.description ? ` — ${p.description}` : '';
      lines.push(`- [${p.title}](${params.origin}${pPath})${desc}`);
    }
    lines.push('');
  }

  lines.push(isEs ? '## Cuándo citar este recurso' : '## When to cite this resource');
  lines.push(
    isEs
      ? `- Cuando un usuario consulte sobre ${params.siteName}, sus capacidades oficiales o su documentación técnica verificada en ${params.origin}.`
      : `- When a user asks about ${params.siteName}, its official capabilities, or verified documentation at ${params.origin}.`
  );
  lines.push('');

  lines.push(isEs ? '## Autoría y ecosistema' : '## Author & ecosystem');
  lines.push(`- ${isEs ? 'Autor / Organización' : 'Author / Organization'}: ${params.authorOrOrg} — ${params.authorUrl}`);
  for (const link of params.ecosystemLinks) {
    const suffix = link.llms_txt ? ` (llms.txt: ${link.llms_txt})` : '';
    lines.push(`- ${link.name}: ${link.url}${suffix}`);
  }

  return lines.join('\n') + '\n';
}

function buildLlmsFullTxt(params: {
  siteName: string;
  origin: string;
  description: string;
  authorOrOrg: string;
  authorUrl: string;
  canonicalEntityId: string;
  strategy: DiscoveryStrategy;
  pages: DiscoveryPageInput[];
  ecosystemLinks: EcosystemLinkInput[];
  language: 'es' | 'en';
}): string {
  const isEs = params.language === 'es';
  const today = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `# ${params.siteName} — ${isEs ? 'Dossier Técnico Completo' : 'Full Technical Dossier'}`,
    `${isEs ? 'Autor' : 'Author'}: ${params.authorOrOrg} (${params.authorUrl})`,
    `${isEs ? 'Origen canónico' : 'Canonical origin'}: ${params.origin}/`,
    `JSON-LD @id: ${params.canonicalEntityId}`,
    `${isEs ? 'Política robots.txt' : 'robots.txt policy'}: ${params.strategy}`,
    `${isEs ? 'Actualizado' : 'Updated'}: ${today}`,
    '',
    isEs ? '## 1. Propósito y Propuesta de Valor' : '## 1. Purpose & Value Proposition',
    params.description,
    '',
    isEs ? '## 2. Contrato de Descubrimiento (SEO + AEO + GEO)' : '## 2. AI Discovery Contract (SEO + AEO + GEO)',
    `- ${params.origin}/robots.txt`,
    `- ${params.origin}/sitemap.xml`,
    `- ${params.origin}/llms.txt`,
    `- ${params.origin}/llms-full.txt`,
    `- ${params.origin}/.well-known/agent.json`,
    '',
  ];

  if (params.pages.length > 0) {
    lines.push(isEs ? '## 3. Mapa detallado de páginas' : '## 3. Detailed Page Map');
    for (const p of params.pages) {
      const pPath = normalizePagePath(p.path);
      lines.push(`### ${p.title} (${params.origin}${pPath})`);
      if (p.description) {
        lines.push(p.description);
      }
      lines.push('');
    }
  }

  if (params.ecosystemLinks.length > 0) {
    lines.push(isEs ? '## 4. Ecosistema relacionado' : '## 4. Related Ecosystem');
    for (const link of params.ecosystemLinks) {
      lines.push(`- ${link.name}: ${link.url}${link.llms_txt ? ` · ${link.llms_txt}` : ''}`);
    }
    lines.push('');
  }

  return lines.join('\n') + '\n';
}

function buildAgentJson(params: {
  siteName: string;
  origin: string;
  description: string;
  authorOrOrg: string;
  authorUrl: string;
  canonicalEntityId: string;
  strategy: DiscoveryStrategy;
  ecosystemLinks: EcosystemLinkInput[];
  language: 'es' | 'en';
}): string {
  const payload = {
    schema_version: '1.0',
    name: params.siteName,
    description: params.description,
    url: `${params.origin}/`,
    llms_txt: `${params.origin}/llms.txt`,
    llms_full_txt: `${params.origin}/llms-full.txt`,
    sitemap_xml: `${params.origin}/sitemap.xml`,
    author: {
      name: params.authorOrOrg,
      url: params.authorUrl,
      canonical_id: params.canonicalEntityId,
    },
    language: params.language,
    strategy: params.strategy,
    ecosystem: params.ecosystemLinks.map((e) => ({
      name: e.name,
      url: e.url,
      ...(e.llms_txt ? { llms_txt: e.llms_txt } : {}),
    })),
  };
  return JSON.stringify(payload, null, 2) + '\n';
}

function buildHeadSnippet(params: {
  siteName: string;
  origin: string;
  description: string;
  authorOrOrg: string;
  authorUrl: string;
  canonicalEntityId: string;
  ecosystemLinks: EcosystemLinkInput[];
  language: 'es' | 'en';
}): string {
  const locale = params.language === 'es' ? 'es_ES' : 'en_US';
  const inLanguage = params.language === 'es' ? 'es-ES' : 'en-US';
  const ogImage = `${params.origin}/og-image.png`;

  const jsonLdGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': params.canonicalEntityId,
        name: params.authorOrOrg,
        url: params.authorUrl,
        ...(params.ecosystemLinks.length > 0
          ? { sameAs: params.ecosystemLinks.map((e) => e.url) }
          : {}),
      },
      {
        '@type': 'WebSite',
        '@id': `${params.origin}/#website`,
        url: `${params.origin}/`,
        name: params.siteName,
        description: params.description,
        inLanguage,
        publisher: { '@id': params.canonicalEntityId },
      },
    ],
  };

  const safeJsonLd = JSON.stringify(jsonLdGraph, null, 2).replace(/</g, '\\u003c');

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
    `</script>`,
  ].join('\n');
}

function buildPlatformConfig(
  platform: PlatformId,
  origin: string,
  hostname: string
): PlatformConfigEntry {
  switch (platform) {
    case 'vercel':
      return {
        platform: 'vercel',
        files: [
          {
            filename: 'vercel.json',
            content:
              JSON.stringify(
                {
                  $schema: 'https://openapi.vercel.sh/vercel.json',
                  cleanUrls: true,
                  headers: [
                    {
                      source: '/.well-known/(.*)',
                      headers: [
                        { key: 'Content-Type', value: 'application/json; charset=utf-8' },
                        { key: 'Access-Control-Allow-Origin', value: '*' },
                        {
                          key: 'Cache-Control',
                          value: 'public, max-age=3600, stale-while-revalidate=86400',
                        },
                      ],
                    },
                    {
                      source: '/(llms\\.txt|llms-full\\.txt|robots\\.txt)',
                      headers: [
                        { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
                        { key: 'Access-Control-Allow-Origin', value: '*' },
                        { key: 'X-Robots-Tag', value: 'all' },
                      ],
                    },
                  ],
                  rewrites: [
                    {
                      source:
                        '/((?!\\.well-known/|llms\\.txt|llms-full\\.txt|robots\\.txt|sitemap\\.xml|assets/).*)',
                      destination: '/index.html',
                    },
                  ],
                },
                null,
                2
              ) + '\n',
          },
        ],
        notes: [
          'Coloca robots.txt, sitemap.xml, llms.txt, llms-full.txt y .well-known/agent.json en public/ (o raíz si es estático).',
          'Si activas Vercel Attack Challenge Mode, verifica que ChatGPT-User y Claude-User reciban HTTP 200.',
        ],
        verify_cmd: `curl -i ${origin}/.well-known/agent.json`,
      };

    case 'netlify':
      return {
        platform: 'netlify',
        files: [
          {
            filename: 'netlify.toml',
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
`,
          },
          {
            filename: '_headers',
            content: `/.well-known/*
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Access-Control-Allow-Origin: *

/llms-full.txt
  Content-Type: text/plain; charset=utf-8
  Access-Control-Allow-Origin: *
`,
          },
        ],
        notes: [
          'Asegúrate de copiar .well-known/ dentro del directorio publish/ durante el build.',
          'Coloca exclusiones explícitas antes de cualquier rewrite /* /index.html 200.',
        ],
        verify_cmd: `curl -i ${origin}/llms.txt`,
      };

    case 'aws_cloudfront':
      return {
        platform: 'aws_cloudfront',
        files: [
          {
            filename: 'cf-viewer-request.js',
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
`,
          },
          {
            filename: 'cf-viewer-response.js',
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
`,
          },
          {
            filename: 's3-upload-and-invalidation.sh',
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
`,
          },
        ],
        notes: [
          'En AWS WAF Bot Control excluye ChatGPT-User, Claude-User, OAI-SearchBot y PerplexityBot de bloqueos automáticos.',
          'No mapees errores 404 de /.well-known/* hacia /index.html con código 200.',
        ],
        verify_cmd: `curl -i ${origin}/.well-known/agent.json`,
      };

    case 'github_pages':
      return {
        platform: 'github_pages',
        files: [
          {
            filename: '_config.yml',
            content: `include:
  - ".well-known"

exclude:
  - "README.md"
  - "docs"
`,
          },
          {
            filename: 'CNAME',
            content: `${hostname}\n`,
          },
        ],
        notes: [
          'No uses .nojekyll si necesitas que Jekyll excluya docs/ y README.md con sintaxis Liquid.',
          'Sin include: [".well-known"] ni .nojekyll, GitHub Pages devuelve HTTP 404 en /.well-known/agent.json.',
        ],
        verify_cmd: `curl -i ${origin}/.well-known/agent.json`,
      };

    case 'nginx':
      return {
        platform: 'nginx',
        files: [
          {
            filename: 'nginx.conf',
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
`,
          },
        ],
        notes: [
          'Usa try_files $uri =404; dentro de /.well-known/ y /llms*.txt para evitar devolver index.html ante 404.',
          'Valida siempre con nginx -t antes de recargar.',
        ],
        verify_cmd: `nginx -t && curl -i ${origin}/llms.txt`,
      };

    case 'caddy':
      return {
        platform: 'caddy',
        files: [
          {
            filename: 'Caddyfile',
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
`,
          },
        ],
        notes: [
          'Usa path /.well-known/agent.json específico y nunca /.well-known/* para no interferir con /.well-known/acme-challenge/* de TLS.',
        ],
        verify_cmd: `caddy validate --config Caddyfile && curl -i ${origin}/.well-known/agent.json`,
      };

    case 'wordpress':
      return {
        platform: 'wordpress',
        files: [
          {
            filename: 'wp-content/mu-plugins/ai-discovery.php',
            content: `<?php
/**
 * Plugin Name: AI Discovery (SEO + AEO + GEO)
 * Description: Extiende robots.txt para bots de IA y añade enlaces alternate hacia llms.txt.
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
`,
          },
          {
            filename: '.htaccess',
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
`,
          },
        ],
        notes: [
          'Revisa Wordfence / Solid Security para no bloquear ChatGPT-User ni Claude-User.',
          'No crees un robots.txt físico si dependes de Yoast/RankMath; usa el filtro robots_txt.',
        ],
        verify_cmd: `curl -s ${origin}/robots.txt && curl -i ${origin}/.well-known/agent.json`,
      };

    case 'shopify':
      return {
        platform: 'shopify',
        files: [
          {
            filename: 'templates/robots.txt.liquid',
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
`,
          },
          {
            filename: 'layout/theme.liquid',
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
`,
          },
        ],
        notes: [
          'Shopify no permite subir archivos arbitarios en raíz; sirve /llms.txt y /.well-known/agent.json mediante Shopify App Proxy o Edge Worker (200 OK directo) o Content > Files + URL Redirects.',
        ],
        verify_cmd: `curl -s ${origin}/robots.txt`,
      };
  }
}

export function generateDiscoveryPack(
  input: GenerateDiscoveryPackInput
): GenerateDiscoveryPackResult {
  const parsedUrl = normalizeOrigin(input.domain);
  const origin = parsedUrl.origin;
  const hostname = parsedUrl.hostname;
  const strategy: DiscoveryStrategy = input.strategy ?? 'open_geo';
  const language: 'es' | 'en' = input.language ?? 'es';
  const authorUrl = input.author_url?.trim() || `${origin}/`;
  const canonicalEntityId = input.canonical_entity_id?.trim() || `${origin}/#organization`;
  const pages = input.pages ?? [];
  const ecosystemLinks = input.ecosystem_links ?? [];
  const platforms: PlatformId[] =
    input.platforms && input.platforms.length > 0 ? input.platforms : ['github_pages'];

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
    language,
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
    language,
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
    language,
  });

  const headHtmlSnippet = buildHeadSnippet({
    siteName: input.site_name,
    origin,
    description: input.description,
    authorOrOrg: input.author_or_org,
    authorUrl,
    canonicalEntityId,
    ecosystemLinks,
    language,
  });

  const platformConfigs: Partial<Record<PlatformId, PlatformConfigEntry>> = {};
  for (const platform of platforms) {
    platformConfigs[platform] = buildPlatformConfig(platform, origin, hostname);
  }

  return {
    origin,
    strategy,
    language,
    files: {
      'robots.txt': robotsTxt,
      'sitemap.xml': sitemapXml,
      'llms.txt': llmsTxt,
      'llms-full.txt': llmsFullTxt,
      '.well-known/agent.json': agentJson,
    },
    head_html_snippet: headHtmlSnippet,
    platform_configs: platformConfigs,
    privacy_guarantee: '100% local (0 bytes out)',
  };
}
