# ai-discovery-mcp — Servidor MCP de AI Discovery (SEO + AEO + GEO) (`fenix.ninja`)

Servidor **Model Context Protocol (MCP)** determinista sobre `stdio` para auditar, diagnosticar y generar el **Pack SEO + AEO + GEO completo** (`robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `.well-known/agent.json`, `canonical`, `JSON-LD`, `og:image` y preparación **AEO / Answer Engine Optimization**), alineado con la guía oficial **[geo.fenix.ninja](https://geo.fenix.ninja/)**.

### 5 Tools deterministas
- **`audit_live_domain`**: auditoría HTTP/HTTPS segura contra SSRF (dominio público objetivo).
- **`scan_local_repo`**: escáner local de repositorios (9 stacks, detección `.well-known/` en GitHub Pages).
- **`check_robots_matrix`**: parser RFC 9309 local frente a **26 bots oficiales 2026** (OpenAI, Anthropic, Google, Microsoft, Perplexity, Apple, Meta, Amazon, Common Crawl, ByteDance, Mistral y Cohere).
- **`generate_discovery_pack`**: generador local de artefactos y configuraciones para 8 plataformas.
- **`audit_aeo_readiness`**: auditoría local **AEO** (respuesta directa *answer-first*, jerarquía `H1→H2→H3`, texto sin JS, tablas `≥3×3`, `max-snippet`/`nosnippet`, entidades huérfanas, integridad `FAQPage` y generador opcional `suggest_faq_schema`).

> Guía técnica interactiva: **https://geo.fenix.ninja/**

---

## Instalación por IDE / Cliente (`npx`, sin clonar ni compilar)

### Antigravity (`~/.gemini/antigravity/mcp_config.json`) · Cursor (`.cursor/mcp.json`) · Windsurf (`~/.codeium/windsurf/mcp_config.json`) · Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "ai-discovery": {
      "command": "npx",
      "args": ["-y", "github:fenixninja/ai-discovery-mcp"]
    }
  }
}
```

### VS Code / GitHub Copilot (`.vscode/mcp.json`)
> VS Code usa la clave raíz `"servers"` y `"type": "stdio"`.

```json
{
  "servers": {
    "ai-discovery": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "github:fenixninja/ai-discovery-mcp"]
    }
  }
}
```

### Claude Code (CLI)

```bash
claude mcp add ai-discovery -- npx -y github:fenixninja/ai-discovery-mcp
```

### Codex CLI (`~/.codex/config.toml`)

```bash
codex mcp add ai-discovery -- npx -y github:fenixninja/ai-discovery-mcp
```

```toml
[mcp_servers.ai-discovery]
command = "npx"
args = ["-y", "github:fenixninja/ai-discovery-mcp"]
```

### Ecosistema completo `fenix.ninja` (los 3 MCPs en un solo bloque)

```json
{
  "mcpServers": {
    "ai-discovery": {
      "command": "npx",
      "args": ["-y", "github:fenixninja/ai-discovery-mcp"]
    },
    "corporate-ai": {
      "command": "npx",
      "args": ["-y", "github:fenixninja/corporate-ai-mcp"]
    },
    "eu-ai-act": {
      "command": "npx",
      "args": ["-y", "github:fenixninja/eu-ai-act-mcp"]
    }
  }
}
```

---

## Prompts listos para pegar en el chat de tu IA

### 1. Instalar el MCP + lanzar el Onboarding guiado (sin editar JSON a mano)

```text
Instala y configura el servidor MCP "ai-discovery" usando el comando `npx -y github:fenixninja/ai-discovery-mcp` en mi IDE / entorno actual.
Cuando esté conectado, ejecuta el prompt `onboarding-ai-discovery` y hazme las preguntas guiadas paso a paso para:
1) Definir mi política de rastreo (open_geo, dual_split o defensive).
2) Auditar mi dominio y/o repositorio local.
3) Generar mi Pack SEO + AEO + GEO (robots.txt, sitemap.xml, llms.txt, llms-full.txt, .well-known/agent.json y JSON-LD).
```

### 2. Auditoría directa de tu dominio + repositorio (dev / consultor)

```text
Usa el servidor MCP `ai-discovery`:
1. Ejecuta `audit_live_domain` sobre https://MI-DOMINIO.com y comprueba si Cloudflare Managed robots.txt (Bot Preference Sync) o el WAF bloquean a GPTBot, ClaudeBot, ChatGPT-User o Claude-User.
2. Ejecuta `scan_local_repo` sobre este repositorio, `audit_aeo_readiness` sobre mi HTML principal y `check_robots_matrix` sobre mi robots.txt.
3. Dame mi puntuación 0–100, prioriza los fallos críticos y genera los archivos que falten con `generate_discovery_pack`.
```

## 5 Tools Deterministas

| Tool | Red | Qué hace |
|---|---|---|
| **`audit_live_domain`** | HTTP/HTTPS público (anti-SSRF) | Audita un dominio público (`robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `.well-known/agent.json`, `canonical`, `JSON-LD`, `og:image`), detecta **Cloudflare Managed `robots.txt` / `Bot Preference Sync`** y bloqueos `403`/`cf-mitigated` contra `GPTBot`, `ClaudeBot`, `ChatGPT-User` y `Claude-User`, devolviendo score `0–100` y fixes accionables. |
| **`audit_aeo_readiness`** | **100 % local** | Audita la preparación **AEO** (*Answer Engine Optimization*) de un HTML o archivo local: respuesta directa *answer-first* (35–75 palabras), jerarquía `H1→H2→H3`, texto visible sin JS, tablas atómicas (`≥3×3`), `max-snippet`/`nosnippet`, entidades huérfanas, integridad `FAQPage` y generador opcional `suggest_faq_schema`. |
| **`scan_local_repo`** | **100 % local** | Detecta el stack (`github_pages`, `astro`, `nextjs`, `vercel`, `netlify`, `nginx`, `caddy`, `wordpress`, `shopify` o `static_html`), verifica `.nojekyll` / `_config.yml include: [".well-known"]`, artefactos faltantes o rotos y metadatos HTML/JSON-LD. |
| **`check_robots_matrix`** | **100 % local** | Parser RFC 9309 que evalúa `robots.txt` bot a bot frente a la **matriz oficial de 26 bots 2026** (OpenAI, Anthropic, Google, Microsoft, Perplexity, Apple, Meta, Amazon, Common Crawl, ByteDance, Mistral y Cohere) y detecta `Bot Preference Sync` / `Content-Signal`. |
| **`generate_discovery_pack`** | **100 % local** | Genera `robots.txt` (26 bots), `sitemap.xml`, `llms.txt`, `llms-full.txt`, `.well-known/agent.json`, snippet `<head>` con `JSON-LD @graph` y configuraciones listas para producción en **8 plataformas**: Vercel, Netlify, AWS CloudFront, GitHub Pages, Nginx, Caddy, WordPress y Shopify. |

## 3 Prompts de Onboarding Guiado
- **`onboarding-ai-discovery`** — Flujo dual con preguntas guiadas para desarrolladores/consultores + protocolo determinista paso a paso para el agente IA.
- **`auditar-este-repo-geo`** — Audita el repositorio local (`scan_local_repo` + `check_robots_matrix`), contrasta opcionalmente con el dominio en vivo y propone los parches.
- **`diagnosticar-dominio-live`** — Diagnostica un dominio en producción (`audit_live_domain`), mapea bloqueos Cloudflare/Jekyll/SPA y prepara fixes + comandos `curl`.

## 4 MCP Resources (`geo://...`)
- `geo://onboarding-guide` — Cuestionario dual y tabla de decisión (`open_geo` vs `dual_split` vs `defensive`).
- `geo://bots-matrix` — Matriz JSON oficial de los 26 bots de búsqueda e IA (2026).
- `geo://cloudflare-playbooks` — Solución a `Bot Preference Sync`, `403` en `ChatGPT-User`/`Claude-User` y `404` en `.well-known/agent.json` sobre GitHub Pages.
- `geo://platforms-checklist` — Requisitos y trampas comunes en Vercel, Netlify, AWS CloudFront, GitHub Pages, Nginx, Caddy, WordPress y Shopify.

## Desarrollo y build en local

```bash
npm install
npm run typecheck
npm run build
npm test
```

## Privacidad y Licencia
- **Ejecución local:** `audit_aeo_readiness`, `scan_local_repo`, `check_robots_matrix` y `generate_discovery_pack` se ejecutan **100 % en local** sin conexiones salientes.
- **Protección SSRF en `audit_live_domain`:** único tool con red saliente; bloquea por defecto IPs privadas/loopback/link-local (`localhost`, `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`, `::ffff:*`, `fc00::/7`, `fe80::/10`, `*.local`, `*.internal`) y re-valida cada salto de redirección (`redirect: 'manual'`, máx. 5 hops).
- Código bajo licencia **MIT**.

## Ecosistema `fenix.ninja`
- Guía AI Discovery (SEO + AEO + GEO): https://geo.fenix.ninja/
- Catálogo de servidores MCP locales (`0 bytes out`): https://fenix.ninja/mcp/ ([English](https://fenix.ninja/en/mcp/))
- Hub Corporativo & `corporate-ai-mcp`: https://corporate.fenix.ninja/
- Europa (EU AI Act) & `eu-ai-act-mcp`: https://europa.fenix.ninja/herramientas/mcp
- Portfolio principal: https://fenix.ninja/
