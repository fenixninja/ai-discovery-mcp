import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  auditAeoReadiness,
  auditLiveDomain,
  checkRobotsMatrix,
  generateDiscoveryPack,
  scanLocalRepo,
} from './lib.js';
import {
  GEO_CLOUDFLARE_PLAYBOOKS_MD,
  GEO_ONBOARDING_GUIDE_MD,
  GEO_PLATFORMS_CHECKLIST_MD,
  buildAuditRepoPromptText,
  buildDiagnoseDomainPromptText,
  buildOnboardingPromptText,
  getGeoBotsMatrixJson,
} from './onboarding.js';

const server = new McpServer({
  name: 'ai-discovery-mcp',
  version: '1.1.0',
});

function jsonResult(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errorResult(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return {
    isError: true,
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify({ error: true, message }, null, 2),
      },
    ],
  };
}

// ==================== 5 DETERMINISTIC MCP TOOLS ====================

// 1. audit_live_domain (Outbound HTTP/HTTPS only; SSRF-safe)
server.tool(
  'audit_live_domain',
  'Audita por HTTP/HTTPS directo un dominio público (robots.txt, sitemap.xml, llms.txt, llms-full.txt, .well-known/agent.json, canonical, JSON-LD, og:image), detecta Cloudflare Managed robots.txt / Bot Preference Sync y bloqueos contra GPTBot, ClaudeBot, ChatGPT-User y Claude-User, devolviendo score 0-100 y fixes accionables.',
  {
    domain: z
      .string()
      .min(1)
      .describe('Dominio público o URL base a auditar (ej. "geo.fenix.ninja" o "https://fenix.ninja")'),
    timeout_ms: z
      .number()
      .int()
      .min(1000)
      .max(20000)
      .default(8000)
      .describe('Timeout HTTP por petición en milisegundos'),
  },
  async (args) => {
    try {
      const result = await auditLiveDomain(args);
      return jsonResult(result);
    } catch (err) {
      return errorResult(err);
    }
  }
);

// 2. scan_local_repo (100% local, 0 bytes out)
server.tool(
  'scan_local_repo',
  'Escáner 100 % local (0 bytes out) que detecta el stack del repositorio (GitHub Pages, Astro, Next.js, Vercel, Netlify, Nginx, Caddy, WordPress, Shopify), valida .nojekyll / _config.yml include [".well-known"], robots.txt, sitemap.xml, llms.txt, llms-full.txt, .well-known/agent.json y metadatos HTML/JSON-LD.',
  {
    repo_path: z
      .string()
      .min(1)
      .describe('Ruta absoluta o relativa al repositorio local a auditar'),
  },
  async (args) => {
    try {
      const result = scanLocalRepo(args);
      return jsonResult(result);
    } catch (err) {
      return errorResult(err);
    }
  }
);

// 3. check_robots_matrix (100% local)
server.tool(
  'check_robots_matrix',
  'Parser RFC 9309 100 % local que evalúa un robots.txt bot a bot frente a la matriz oficial de 26 bots de IA (OpenAI, Anthropic, Google, Microsoft, Perplexity, Apple, Common Crawl, Amazon, Meta, ByteDance, Mistral y Cohere) y detecta señales de Cloudflare Managed robots.txt / Bot Preference Sync.',
  {
    robots_txt: z
      .string()
      .describe('Contenido textual completo de robots.txt a evaluar'),
    target_path: z
      .string()
      .default('/')
      .describe('Ruta HTTP a evaluar contra las reglas (por defecto "/")'),
  },
  async (args) => {
    try {
      const result = checkRobotsMatrix(args);
      return jsonResult(result);
    } catch (err) {
      return errorResult(err);
    }
  }
);

// 4. generate_discovery_pack (100% local)
server.tool(
  'generate_discovery_pack',
  'Generador 100 % local del Pack SEO + AEO + GEO completo: robots.txt (26 bots), sitemap.xml, llms.txt, llms-full.txt, .well-known/agent.json, snippet <head> (canonical, alternate, OpenGraph y JSON-LD @graph) y configuración lista para Vercel, Netlify, AWS CloudFront, GitHub Pages, Nginx, Caddy, WordPress y Shopify.',
  {
    site_name: z.string().min(1).describe('Nombre del sitio o empresa'),
    domain: z.string().min(1).describe('Dominio o URL canónica (ej. "https://acme.com")'),
    description: z.string().min(5).describe('Descripción clara de qué hace el negocio/producto'),
    author_or_org: z.string().min(1).describe('Nombre de la persona u organización autora'),
    author_url: z.string().optional().describe('URL canónica del autor u organización'),
    canonical_entity_id: z
      .string()
      .optional()
      .describe('Opcional: @id JSON-LD compartido (ej. "https://fenix.ninja/#person")'),
    strategy: z
      .enum(['open_geo', 'dual_split', 'defensive'])
      .default('open_geo')
      .describe('Política de bots: open_geo (Allow todos), dual_split (Disallow training, Allow search/fetch) o defensive'),
    platforms: z
      .array(
        z.enum([
          'vercel',
          'netlify',
          'aws_cloudfront',
          'github_pages',
          'nginx',
          'caddy',
          'wordpress',
          'shopify',
        ])
      )
      .default(['github_pages'])
      .describe('Plataformas para las que generar configuración lista para producción'),
    pages: z
      .array(
        z.object({
          path: z.string(),
          title: z.string(),
          description: z.string().optional(),
          priority: z.number().min(0).max(1).optional(),
          changefreq: z.enum(['daily', 'weekly', 'monthly', 'yearly']).optional(),
        })
      )
      .optional(),
    ecosystem_links: z
      .array(
        z.object({
          name: z.string(),
          url: z.string(),
          llms_txt: z.string().optional(),
        })
      )
      .optional(),
    language: z.enum(['es', 'en']).default('es'),
  },
  async (args) => {
    try {
      const result = generateDiscoveryPack(args);
      return jsonResult(result);
    } catch (err) {
      return errorResult(err);
    }
  }
);

// 5. audit_aeo_readiness (100% local)
server.tool(
  'audit_aeo_readiness',
  'Auditoría AEO (Answer Engine Optimization) 100 % local sin llamadas externas: evalúa respuesta directa answer-first (35–75 palabras), jerarquía H1→H2→H3, contenido visible sin JavaScript, tablas comparativas atómicas (>=3×3), elegibilidad max-snippet/nosnippet, entidades huérfanas e integridad de FAQPage JSON-LD, con generador opcional de esqueleto FAQPage.',
  {
    html: z
      .string()
      .optional()
      .describe('Contenido HTML crudo a evaluar (alternativa a file_path)'),
    file_path: z
      .string()
      .optional()
      .describe('Ruta a un archivo HTML local a evaluar'),
    max_snippet_check: z
      .boolean()
      .default(true)
      .describe('Comprobar directivas nosnippet, data-nosnippet y max-snippet restrictivo'),
    suggest_faq_schema: z
      .boolean()
      .default(false)
      .describe('Si es true, genera un esqueleto FAQPage JSON-LD a partir de encabezados H2/H3 en forma de pregunta'),
  },
  async (args) => {
    try {
      const result = auditAeoReadiness(args);
      return jsonResult(result);
    } catch (err) {
      return errorResult(err);
    }
  }
);

// ==================== 3 GUIDED ONBOARDING PROMPTS ====================

server.prompt(
  'onboarding-ai-discovery',
  'Flujo guiado dual (preguntas para desarrollador/consultor + protocolo determinista para el agente IA) para auditar y desplegar el Pack SEO + AEO + GEO completo.',
  {
    target: z.string().optional().describe('Dominio o ruta local del proyecto objetivo'),
    role: z
      .enum(['agent', 'developer', 'consultant'])
      .default('developer')
      .describe('Audiencia principal de la sesión (agent, developer o consultant)'),
  },
  ({ target, role }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: buildOnboardingPromptText({ target, role }),
        },
      },
    ],
  })
);

server.prompt(
  'auditar-este-repo-geo',
  'Audita el repositorio abierto en local (scan_local_repo + check_robots_matrix), contrasta con producción si existe dominio live y genera los artefactos faltantes.',
  {
    repo_path: z.string().optional().describe('Ruta del repositorio local a auditar'),
    live_domain: z.string().optional().describe('Dominio público desplegado para contrastar con el origen'),
  },
  ({ repo_path, live_domain }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: buildAuditRepoPromptText({ repo_path, live_domain }),
        },
      },
    ],
  })
);

server.prompt(
  'diagnosticar-dominio-live',
  'Diagnostica un dominio público en vivo con audit_live_domain, detecta Cloudflare Bot Preference Sync o 403 contra ChatGPT-User/Claude-User y prepara fixes + comandos curl.',
  {
    domain: z.string().describe('Dominio público o URL base a diagnosticar'),
  },
  ({ domain }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: buildDiagnoseDomainPromptText({ domain }),
        },
      },
    ],
  })
);

// ==================== 4 MCP RESOURCES (geo://...) ====================

server.resource('onboarding-guide', 'geo://onboarding-guide', async (uri) => ({
  contents: [
    {
      uri: uri.href,
      mimeType: 'text/markdown',
      text: GEO_ONBOARDING_GUIDE_MD,
    },
  ],
}));

server.resource('bots-matrix', 'geo://bots-matrix', async (uri) => ({
  contents: [
    {
      uri: uri.href,
      mimeType: 'application/json',
      text: getGeoBotsMatrixJson(),
    },
  ],
}));

server.resource('cloudflare-playbooks', 'geo://cloudflare-playbooks', async (uri) => ({
  contents: [
    {
      uri: uri.href,
      mimeType: 'text/markdown',
      text: GEO_CLOUDFLARE_PLAYBOOKS_MD,
    },
  ],
}));

server.resource('platforms-checklist', 'geo://platforms-checklist', async (uri) => ({
  contents: [
    {
      uri: uri.href,
      mimeType: 'text/markdown',
      text: GEO_PLATFORMS_CHECKLIST_MD,
    },
  ],
}));

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('ai-discovery-mcp fatal error:', err);
  process.exit(1);
});
