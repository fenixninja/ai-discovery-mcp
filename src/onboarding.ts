import { AI_BOTS_MATRIX } from './bots.js';

export type OnboardingRole = 'agent' | 'developer' | 'consultant';

export function buildOnboardingPromptText(args: {
  target?: string;
  role?: OnboardingRole;
}): string {
  const role: OnboardingRole = args.role ?? 'developer';
  const targetLabel = args.target?.trim() || 'no especificado aún (preguntar al usuario)';

  const roleHeader =
    role === 'agent'
      ? 'Modo Agente IA: ejecuta el protocolo determinista sin inventar datos y pregunta al humano solo lo que falte tras inspeccionar el entorno.'
      : role === 'consultant'
        ? 'Modo Consultor SEO/GEO: guía al cliente negocio por negocio con preguntas ejecutivas y traduce sus respuestas a artefactos técnicos verificables.'
        : 'Modo Desarrollador: combina preguntas rápidas de arquitectura con ejecución automática sobre el repositorio local y/o dominio en producción.';

  return [
    `Onboarding guiado de AI Discovery (SEO + AEO + GEO) — Objetivo: ${targetLabel}`,
    roleHeader,
    '',
    '### Bloque A — Preguntas guiadas para el desarrollador o consultor',
    'Formula o confirma estos 5 puntos antes de emitir el Pack final:',
    '1. **Dominio público y subdominios:** ¿Cuál es la URL canónica (`https://...`) y existen subdominios antiguos que requieran puente `noindex, follow + canonical`?',
    '2. **Stack y capa Edge/WAF:** ¿En qué plataforma despliegas (`vercel`, `netlify`, `aws_cloudfront`, `github_pages`, `nginx`, `caddy`, `wordpress`, `shopify`) y pasa por Cloudflare / WAF?',
    '3. **Estrategia de bots IA:** ¿Prefieres `open_geo` (máxima citación y visibilidad), `dual_split` (bloquear training como `GPTBot`/`ClaudeBot` pero permitir `OAI-SearchBot`/`ChatGPT-User`/`Claude-User`/`PerplexityBot`) o `defensive`?',
    '4. **Rutas clave e identidad canónica:** ¿Qué páginas son prioritarias, quién es el autor/organización y cuál es su `@id` JSON-LD canónico?',
    '5. **Repositorio local:** ¿Dispones de ruta local al código fuente para ejecutar auditoría sin red (`0 bytes out`)?',
    '',
    '### Bloque B — Protocolo determinista para el agente IA',
    'Ejecuta las tools de `ai-discovery-mcp` en este orden exacto:',
    '1. Si hay repositorio local disponible: llama a `scan_local_repo` (`0 bytes out`) para detectar stack, `.well-known/agent.json`, Jekyll `.nojekyll`/`_config.yml`, HTML/JSON-LD y fallos de plataforma.',
    '2. Si existe `robots.txt` local: evalúa sus reglas sobre los 14 bots con `check_robots_matrix` (`0 bytes out`).',
    '3. Si el dominio ya está desplegado en público: llama a `audit_live_domain` para detectar `Cloudflare Managed robots.txt` (`Bot Preference Sync`), bloqueos `403`/`cf-mitigated` contra `ChatGPT-User`/`Claude-User`/`GPTBot`/`ClaudeBot` y cabeceras MIME/CORS reales.',
    '4. Con los datos validados, llama a `generate_discovery_pack` (`0 bytes out`) indicando `strategy` y `platforms` para generar `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `.well-known/agent.json`, `head_html_snippet` y la configuración exacta del stack.',
    '5. Entrega un plan priorizado (P0/P1/P2) y los comandos `curl` de verificación final.',
    '',
    'Recursos de referencia disponibles: `geo://onboarding-guide`, `geo://bots-matrix`, `geo://cloudflare-playbooks`, `geo://platforms-checklist`.',
  ].join('\n');
}

export function buildAuditRepoPromptText(args: {
  repo_path?: string;
  live_domain?: string;
}): string {
  const repoPath = args.repo_path?.trim() || '.';
  const liveDomain = args.live_domain?.trim();

  return [
    `Audita el repositorio local "${repoPath}" para AI Discovery (SEO + AEO + GEO) siguiendo este flujo determinista:`,
    `1. Ejecuta \`scan_local_repo\` sobre \`${repoPath}\` (100 % local, 0 bytes out) para detectar el stack, verificar \`robots.txt\`, \`sitemap.xml\`, \`llms.txt\`, \`llms-full.txt\`, \`.well-known/agent.json\`, visibilidad Jekyll (\`.nojekyll\` o \`_config.yml include: [".well-known"]\`) y metadatos HTML/JSON-LD.`,
    '2. Si el repo contiene `robots.txt`, inspecciona los 14 bots con `check_robots_matrix` para detectar bloqueos accidentales a búsqueda o fetch bajo demanda (`OAI-SearchBot`, `ChatGPT-User`, `Claude-User`, `PerplexityBot`).',
    liveDomain
      ? `3. Compara el repo frente a producción ejecutando \`audit_live_domain\` sobre \`${liveDomain}\` para detectar discrepancias introducidas por Cloudflare (\`Bot Preference Sync\`, \`403\`/\`cf-mitigated\`, caché antigua o 404 en \`.well-known/agent.json\`).`
      : '3. Pregunta si existe un dominio público desplegado para contrastar con `audit_live_domain` (opcional).',
    '4. Si faltan archivos o existen errores críticos/altos, llama a `generate_discovery_pack` con el stack detectado para proponer los archivos exactos y parches listos para aplicar.',
    '5. Presenta el score actual (0-100), los hallazgos críticos/altos con sus fixes exactos y comandos `curl` de comprobación.',
  ].join('\n');
}

export function buildDiagnoseDomainPromptText(args: { domain: string }): string {
  return [
    `Diagnostica el dominio público "${args.domain}" en producción siguiendo este protocolo:`,
    `1. Ejecuta \`audit_live_domain\` sobre \`${args.domain}\` para inspeccionar \`GET /\`, \`robots.txt\`, \`sitemap.xml\`, \`llms.txt\`, \`llms-full.txt\`, \`.well-known/agent.json\` y probar acceso real con \`GPTBot\`, \`ClaudeBot\`, \`ChatGPT-User\`, \`Claude-User\`, \`OAI-SearchBot\` y \`PerplexityBot\`.`,
    '2. Mapea cualquier síntoma detectado contra el recurso `geo://cloudflare-playbooks` y `geo://platforms-checklist`:',
    '   - `robots.txt` distinto al origen o con `Content-Signal` / `Bot Preference Sync` -> desactivar Managed robots.txt en Cloudflare AI Crawl Control + Purge Cache.',
    '   - HTTP `403` o `cf-mitigated: challenge` en `ChatGPT-User` / `Claude-User` -> desactivar Block AI Bots o crear excepción WAF Skip Super Bot Fight Mode.',
    '   - HTTP `404` en `/.well-known/agent.json` sobre GitHub Pages -> añadir `include: [".well-known"]` en `_config.yml`.',
    '   - HTML vacío (< 250 chars sin JS) -> aplicar SSR/prerender + `<link rel="alternate" type="text/plain" href="/llms.txt">`.',
    '3. Si faltan artefactos, genera el pack completo con `generate_discovery_pack` y entrega los pasos P0/P1/P2 junto con los comandos `curl` de validación.',
  ].join('\n');
}

export const GEO_ONBOARDING_GUIDE_MD = `# Guía de Onboarding AI Discovery (SEO + AEO + GEO) — \`ai-discovery-mcp\`

> Referencia operativa alineada con [geo.fenix.ninja](https://geo.fenix.ninja/). Diseñada para guiar tanto a **desarrolladores / consultores** como a **agentes de IA**.

## 1. Cuestionario Dual (Desarrollador / Consultor ↔ Agente IA)

| Paso | Pregunta para el humano (Desarrollador / Consultor) | Acción determinista del Agente IA |
|---|---|---|
| 1 | ¿Cuál es el dominio canónico (\`https://...\`) y qué subdominios existen? | Normalizar origen y verificar redirecciones/puentes |
| 2 | ¿Tienes repositorio local disponible? | Ejecutar \`scan_local_repo\` (**0 bytes out**) |
| 3 | ¿Qué plataforma usas (Vercel, Netlify, CloudFront, GH Pages, Nginx, Caddy, WordPress, Shopify) y hay Cloudflare delante? | Revisar \`geo://platforms-checklist\` y \`geo://cloudflare-playbooks\` |
| 4 | ¿Qué política de bots prefieres (\`open_geo\`, \`dual_split\` o \`defensive\`)? | Evaluar \`robots.txt\` actual con \`check_robots_matrix\` (14 bots) |
| 5 | ¿El dominio ya está en vivo? | Ejecutar \`audit_live_domain\` y detectar 403 WAF / Bot Preference Sync |
| 6 | ¿Qué rutas clave y \`@id\` JSON-LD identifican la entidad? | Generar artefactos y config con \`generate_discovery_pack\` (**0 bytes out**) |

## 2. Tabla de Decisión de Estrategia (\`open_geo\` vs \`dual_split\` vs \`defensive\`)

| Estrategia | Training (\`GPTBot\`, \`ClaudeBot\`, \`Google-Extended\`, \`CCBot\`) | Search / Fetch (\`OAI-SearchBot\`, \`ChatGPT-User\`, \`Claude-User\`, \`PerplexityBot\`) | Cuándo elegirla |
|---|---|---|---|
| **\`open_geo\`** | \`Allow\` | \`Allow\` | Documentación técnica, SaaS B2B, dev-tools, portfolios y marcas que buscan máxima citación y cero alucinaciones. |
| **\`dual_split\`** | \`Disallow\` | \`Allow\` | Medios editoriales, SaaS consolidados o e-commerce que excluyen entrenamiento pero quieren citas con enlace en vivo. |
| **\`defensive\`** | \`Disallow\` | \`Disallow\` | Intranets, portales privados o contenido bajo muro de suscripción estricto. |

## 3. Reglas de oro
- **Nunca confíes solo en el \`robots.txt\` de tu repo:** Cloudflare \`Bot Preference Sync\` o \`Super Bot Fight Mode\` pueden alterarlo o devolver \`403\` en el edge.
- **GitHub Pages + \`.well-known/\`:** Jekyll ignora carpetas con punto inicial; usa \`_config.yml\` con \`include: [".well-known"]\` (y \`exclude: ["README.md", "docs"]\`) o \`.nojekyll\`.
- **SPAs CSR:** si tu \`index.html\` es un esqueleto JS vacío, ofrece SSR/prerender y enlaza \`/llms.txt\` con \`<link rel="alternate" type="text/plain">\`.
`;

export function getGeoBotsMatrixJson(): string {
  return JSON.stringify(
    {
      source: 'https://geo.fenix.ninja/',
      total_bots: AI_BOTS_MATRIX.length,
      bots: AI_BOTS_MATRIX,
    },
    null,
    2
  );
}

export const GEO_CLOUDFLARE_PLAYBOOKS_MD = `# Playbooks de Edge, Cloudflare y GitHub Pages

## 1. Cloudflare sobrescribe \`/robots.txt\` (\`Bot Preference Sync\` / \`Managed robots.txt\`)
- **Síntoma:** \`curl -s https://tu-dominio/robots.txt\` muestra \`# Managed by Cloudflare\`, \`Bot Preference Sync\` o directivas \`Content-signal:\` que no existen en tu repositorio.
- **Solución:**
  1. Entra en **Cloudflare Dashboard → Security → Bots / AI Crawl Control**.
  2. Desactiva **Managed robots.txt / Bot Preference Sync** para que prevalezca el archivo de tu origen.
  3. Ve a **Caching → Configuration → Purge Cache → Custom Purge** y purga \`https://tu-dominio/robots.txt\`.

## 2. HTTP \`403\` / \`cf-mitigated: challenge\` contra \`ChatGPT-User\` y \`Claude-User\`
- **Síntoma:** \`curl -i -A "ChatGPT-User/1.0" https://tu-dominio/\` devuelve \`HTTP 403\` con \`cf-mitigated: challenge\`.
- **Causa:** *Block AI Bots* o *Super Bot Fight Mode (SBFM)* bloquean peticiones automáticas sin navegador completo.
- **Solución:**
  1. En **Security → Bots**, cambia **Block AI Bots** a **Do not block** (o **Allow verified**).
  2. Si SBFM sigue bloqueando fetchers interactivos, crea una **WAF Custom Rule**:
     - Expresión: \`(http.user_agent contains "ChatGPT-User") or (http.user_agent contains "Claude-User") or (http.user_agent contains "OAI-SearchBot") or (http.user_agent contains "PerplexityBot")\`
     - Acción: **Skip** → *Super Bot Fight Mode* (limitado a \`GET\`/\`HEAD\` públicos).

## 3. GitHub Pages: \`HTTP 404\` en \`/.well-known/agent.json\` y \`Liquid Exception\`
- **Causa:** Jekyll omite directorios que empiezan por punto (\`.well-known/\`) salvo configuración explícita, y procesa llaves \`{{ ... }}\` en \`docs/\` o \`README.md\`.
- **Solución (\`_config.yml\` en la raíz del repositorio):**
\`\`\`yaml
include:
  - ".well-known"

exclude:
  - "README.md"
  - "docs"
\`\`\`
*(Alternativa sin Jekyll: fichero vacío \`.nojekyll\` en la raíz si no usas plantillas Jekyll).*
`;

export const GEO_PLATFORMS_CHECKLIST_MD = `# Checklist de AI Discovery por Plataforma (8 Stacks)

Requisitos comunes en cualquier infraestructura:
- \`/robots.txt\` → \`200 OK\`, \`text/plain; charset=utf-8\`
- \`/sitemap.xml\` → \`200 OK\`, \`application/xml; charset=utf-8\`
- \`/llms.txt\` y \`/llms-full.txt\` → \`200 OK\`, \`text/plain; charset=utf-8\` (nunca fallback HTML)
- \`/.well-known/agent.json\` → \`200 OK\`, \`application/json; charset=utf-8\` + \`Access-Control-Allow-Origin: *\`

## 1. Vercel (\`vercel.json\`)
- Colocar estáticos en \`public/\` (Next.js/Astro/Vite) o raíz.
- Fijar \`headers\` UTF-8 + CORS \`*\` para \`/.well-known/(.*)\` y \`/(llms\\.txt|llms-full\\.txt|robots\\.txt)\`.
- En \`rewrites\` SPA catch-all, excluir \`.well-known/\`, \`llms.txt\`, \`llms-full.txt\`, \`robots.txt\` y \`sitemap.xml\`.

## 2. Netlify (\`netlify.toml\` / \`_headers\`)
- Asegurar que el build copia \`.well-known/\` dentro del directorio \`publish\`.
- Declarar \`[[headers]]\` para \`/.well-known/*\` y \`/llms*.txt\` antes de cualquier fallback SPA \`/* /index.html 200\`.

## 3. AWS CloudFront (+ S3)
- Subir artefactos con \`--content-type\` explícito en S3 y añadir CloudFront Function \`viewer-response\` para CORS \`*\`.
- No mapear errores 403/404 hacia \`/index.html\` con estado 200 para \`/.well-known/*\`.
- Invalidar caché en CloudFront y revisar excepciones WAF Bot Control para \`ChatGPT-User\` y \`Claude-User\`.

## 4. GitHub Pages (\`_config.yml\` + \`CNAME\`)
- Añadir \`include: [".well-known"]\` y \`exclude: ["README.md", "docs"]\` en \`_config.yml\` (o \`.nojekyll\`).
- Verificar DNS \`CNAME\` de primer nivel y HTTPS forzado.

## 5. Nginx
- Declarar bloques \`location ^~ /.well-known/\` y \`location ~ ^/(robots\\.txt|llms\\.txt|llms-full\\.txt)$\` con \`try_files $uri =404;\` (evita devolver \`index.html\` con 200 ante 404).
- Validar con \`nginx -t\`.

## 6. Caddy (\`Caddyfile\`)
- Usar matcher específico \`path /.well-known/agent.json\` y **nunca** \`/.well-known/*\` con \`Content-Type: application/json\`, para no romper \`/.well-known/acme-challenge/*\` de renovación TLS.
- Validar con \`caddy validate --config Caddyfile\`.

## 7. WordPress
- Extender \`robots.txt\` vía filtro \`add_filter('robots_txt', ...)\` en un mu-plugin (sin conflicto con Yoast/RankMath).
- Permitir \`.well-known/\` en \`.htaccess\` y revisar reglas de Wordfence / Solid Security para \`ChatGPT-User\` y \`Claude-User\`.

## 8. Shopify
- Personalizar \`templates/robots.txt.liquid\` con \`Allow: /\` para \`OAI-SearchBot\`, \`ChatGPT-User\`, \`ClaudeBot\`, \`Claude-User\`, \`PerplexityBot\` y \`Google-Extended\`.
- Añadir \`<link rel="alternate" type="text/plain" href="{{ shop.url }}/llms.txt">\` y JSON-LD en \`layout/theme.liquid\`.
- Exponer \`/llms.txt\` y \`/.well-known/agent.json\` con \`200 OK\` directo vía Shopify App Proxy / Edge Worker (o Files + URL Redirects).
`;
