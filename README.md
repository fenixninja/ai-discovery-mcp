# ai-discovery-mcp — Servidor MCP de AI Discovery (SEO + GEO) (`fenix.ninja`)

Servidor **Model Context Protocol (MCP)** determinista sobre `stdio` para auditar, diagnosticar y generar el **Pack SEO + GEO completo** (`robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `.well-known/agent.json`, `canonical`, `JSON-LD` y `og:image`), alineado con la guía oficial **[geo.fenix.ninja](https://geo.fenix.ninja/)**.

> Guía técnica interactiva: **https://geo.fenix.ninja/**

---

## Instalación rápida (`npx`, sin clonar ni compilar)

Pega este bloque en la configuración MCP de **Claude Desktop**, **Cursor**, **Windsurf**, **VS Code** o **Antigravity**:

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

## 4 Tools Deterministas

| Tool | Red | Qué hace |
|---|---|---|
| **`audit_live_domain`** | HTTP/HTTPS público (anti-SSRF) | Audita un dominio público (`robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `.well-known/agent.json`, `canonical`, `JSON-LD`, `og:image`), detecta **Cloudflare Managed `robots.txt` / `Bot Preference Sync`** y bloqueos `403`/`cf-mitigated` contra `GPTBot`, `ClaudeBot`, `ChatGPT-User` y `Claude-User`, devolviendo score `0–100` y fixes accionables. |
| **`scan_local_repo`** | **100 % local (`0 bytes out`)** | Detecta el stack (`github_pages`, `astro`, `nextjs`, `vercel`, `netlify`, `nginx`, `caddy`, `wordpress`, `shopify` o `static_html`), verifica `.nojekyll` / `_config.yml include: [".well-known"]`, artefactos faltantes o rotos y metadatos HTML/JSON-LD. |
| **`check_robots_matrix`** | **100 % local (`0 bytes out`)** | Parser RFC 9309 que evalúa `robots.txt` bot a bot frente a la **matriz oficial de 14 bots** (OpenAI, Anthropic, Google, Perplexity, Apple, Common Crawl, Amazon, Meta) y detecta `Bot Preference Sync` / `Content-Signal`. |
| **`generate_discovery_pack`** | **100 % local (`0 bytes out`)** | Genera `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `.well-known/agent.json`, snippet `<head>` con `JSON-LD @graph` y configuraciones listas para producción en **8 plataformas**: Vercel, Netlify, AWS CloudFront, GitHub Pages, Nginx, Caddy, WordPress y Shopify. |

## 3 Prompts de Onboarding Guiado
- **`onboarding-ai-discovery`** — Flujo dual con preguntas guiadas para desarrolladores/consultores + protocolo determinista paso a paso para el agente IA.
- **`auditar-este-repo-geo`** — Audita el repositorio local (`scan_local_repo` + `check_robots_matrix`), contrasta opcionalmente con el dominio en vivo y propone los parches.
- **`diagnosticar-dominio-live`** — Diagnostica un dominio en producción (`audit_live_domain`), mapea bloqueos Cloudflare/Jekyll/SPA y prepara fixes + comandos `curl`.

## 4 MCP Resources (`geo://...`)
- `geo://onboarding-guide` — Cuestionario dual y tabla de decisión (`open_geo` vs `dual_split` vs `defensive`).
- `geo://bots-matrix` — Matriz JSON oficial de los 14 bots de búsqueda e IA.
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
- **Garantía `0 bytes out`:** `scan_local_repo`, `check_robots_matrix` y `generate_discovery_pack` se ejecutan **100 % en local** sin conexiones salientes.
- **Protección SSRF en `audit_live_domain`:** único tool con red saliente; bloquea por defecto IPs privadas/loopback/link-local (`localhost`, `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`, `::ffff:*`, `fc00::/7`, `fe80::/10`, `*.local`, `*.internal`) y re-valida cada salto de redirección (`redirect: 'manual'`, máx. 5 hops).
- Código bajo licencia **MIT**.

## Ecosistema `fenix.ninja`
- Guía AI Discovery (SEO + GEO): https://geo.fenix.ninja/
- Hub Corporativo & `corporate-ai-mcp`: https://corporate.fenix.ninja/
- Europa (EU AI Act) & `eu-ai-act-mcp`: https://europa.fenix.ninja/herramientas/mcp
- Portfolio principal: https://fenix.ninja/
