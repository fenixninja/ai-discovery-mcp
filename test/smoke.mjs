import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const bin = path.join(root, 'dist', 'index.js');

async function startEphemeralSite() {
  const server = http.createServer((req, res) => {
    const addr = server.address();
    const origin = `http://127.0.0.1:${addr.port}`;
    const urlPath = (req.url || '/').split('?')[0];

    if (urlPath === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html>
<html lang="es">
<head>
  <link rel="canonical" href="${origin}/">
  <link rel="alternate" type="text/plain" href="/llms.txt">
  <meta property="og:image" content="${origin}/og.png">
  <script type="application/ld+json">
  { "@context": "https://schema.org", "@type": "WebSite", "@id": "${origin}/#website", "url": "${origin}/" }
  </script>
</head>
<body>
  <main>
    <h1>AI Discovery MCP Smoke Server</h1>
    <p>Servidor efímero de verificación end-to-end sobre stdio JSON-RPC para validar audit_live_domain contra un endpoint local controlado sin dependencias externas ni tráfico hacia Internet.</p>
  </main>
</body>
</html>`);
      return;
    }
    if (urlPath === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
      return;
    }
    if (urlPath === '/sitemap.xml') {
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      res.end(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>`);
      return;
    }
    if (urlPath === '/llms.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('# Smoke Site\n\n> Test summary\n');
      return;
    }
    if (urlPath === '/llms-full.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('# Smoke Site Full\n\nFull markdown dossier.\n');
      return;
    }
    if (urlPath === '/.well-known/agent.json') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify({ schema_version: '1.0', name: 'Smoke Site', url: `${origin}/` }));
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return {
    origin: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

const site = await startEphemeralSite();
const proc = spawn(process.execPath, [bin], {
  stdio: ['pipe', 'pipe', 'pipe'],
  env: { ...process.env, AI_DISCOVERY_ALLOW_LOCALHOST: '1' },
});

let buffer = '';
const pending = new Map();
let stderrLog = '';

proc.stderr.on('data', (chunk) => {
  stderrLog += chunk.toString('utf-8');
});

proc.stdout.setEncoding('utf-8');
proc.stdout.on('data', (chunk) => {
  buffer += chunk;
  const lines = buffer.split('\n');
  buffer = lines.pop() || '';
  for (const line of lines) {
    if (!line.trim()) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && pending.has(msg.id)) {
      const resolve = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  }
});

let nextId = 1;
function rpc(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${method}. stderr=${stderrLog}`)), 10000);
    pending.set(id, (msg) => {
      clearTimeout(timer);
      if (msg.error) reject(new Error(`${method} error: ${JSON.stringify(msg.error)}`));
      else resolve(msg.result);
    });
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
}

try {
  // 1. initialize
  const init = await rpc('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'smoke-test', version: '1.0.0' },
  });
  proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  assert.equal(init.serverInfo.name, 'ai-discovery-mcp');

  // 2. tools/list -> exact 5 tools
  const toolsRes = await rpc('tools/list');
  const toolNames = toolsRes.tools.map((t) => t.name).sort();
  assert.deepEqual(toolNames, [
    'audit_aeo_readiness',
    'audit_live_domain',
    'check_robots_matrix',
    'generate_discovery_pack',
    'scan_local_repo',
  ]);

  // 3. prompts/list -> all 3 onboarding prompts + prompts/get
  const promptsRes = await rpc('prompts/list');
  const promptNames = promptsRes.prompts.map((p) => p.name).sort();
  assert.deepEqual(promptNames, [
    'auditar-este-repo-geo',
    'diagnosticar-dominio-live',
    'onboarding-ai-discovery',
  ]);

  const promptGetRes = await rpc('prompts/get', {
    name: 'onboarding-ai-discovery',
    arguments: { target: 'https://fenix.ninja', role: 'consultant' },
  });
  assert.ok(promptGetRes.messages.length >= 1);
  assert.ok(promptGetRes.messages[0].content.text.includes('fenix.ninja'));
  assert.ok(promptGetRes.messages[0].content.text.includes('Consultor'));

  // 4. resources/list -> all 4 geo:// resources + resources/read
  const resourcesRes = await rpc('resources/list');
  const resourceUris = resourcesRes.resources.map((r) => r.uri).sort();
  assert.deepEqual(resourceUris, [
    'geo://bots-matrix',
    'geo://cloudflare-playbooks',
    'geo://onboarding-guide',
    'geo://platforms-checklist',
  ]);

  const botsRes = await rpc('resources/read', { uri: 'geo://bots-matrix' });
  const botsJson = JSON.parse(botsRes.contents[0].text);
  assert.equal(botsJson.total_bots, 26);

  // 5. tools/call across all 5 tools
  // 5a. check_robots_matrix
  const fenixRobots = fs.readFileSync('/home/fenix/Documentos/fenix.ninja/robots.txt', 'utf-8');
  const robotsCall = await rpc('tools/call', {
    name: 'check_robots_matrix',
    arguments: { robots_txt: fenixRobots },
  });
  assert.ok(!robotsCall.isError);
  const robotsData = JSON.parse(robotsCall.content[0].text);
  assert.equal(robotsData.allowed_count, 26);
  assert.equal(robotsData.total_bots, 26);

  // 5b. scan_local_repo on /home/fenix/Documentos/fenix.ninja
  const scanCall = await rpc('tools/call', {
    name: 'scan_local_repo',
    arguments: { repo_path: '/home/fenix/Documentos/fenix.ninja' },
  });
  assert.ok(!scanCall.isError);
  const scanData = JSON.parse(scanCall.content[0].text);
  assert.equal(scanData.status, 'PASS');
  assert.equal(scanData.critical_issues, 0);
  assert.equal(scanData.high_issues, 0);

  // 5c. generate_discovery_pack
  const packCall = await rpc('tools/call', {
    name: 'generate_discovery_pack',
    arguments: {
      site_name: 'Smoke Test Org',
      domain: 'https://smoke.example',
      description: 'Smoke test pack generation over MCP stdio',
      author_or_org: 'Smoke Author',
      platforms: ['vercel', 'github_pages'],
    },
  });
  assert.ok(!packCall.isError);
  const packData = JSON.parse(packCall.content[0].text);
  assert.equal(packData.origin, 'https://smoke.example');
  assert.ok(packData.platform_configs.vercel);
  assert.ok(packData.platform_configs.github_pages);

  // 5d. audit_live_domain against local ephemeral HTTP server
  const auditCall = await rpc('tools/call', {
    name: 'audit_live_domain',
    arguments: { domain: site.origin, timeout_ms: 5000 },
  });
  assert.ok(!auditCall.isError);
  const auditData = JSON.parse(auditCall.content[0].text);
  assert.ok(auditData.score >= 90, `Expected audit score >= 90, got ${auditData.score}`);
  assert.equal(auditData.grade, 'EXCELLENT');

  // 5e. audit_aeo_readiness (100% local)
  const aeoCall = await rpc('tools/call', {
    name: 'audit_aeo_readiness',
    arguments: {
      file_path: '/home/fenix/Documentos/ai-discovery-guide/index.html',
      suggest_faq_schema: true,
    },
  });
  assert.ok(!aeoCall.isError);
  const aeoData = JSON.parse(aeoCall.content[0].text);
  assert.ok(aeoData.visible_chars_no_js > 5000);
  assert.ok(aeoData.tables_3x3_count >= 1);
  assert.equal(aeoData.faq_schema.blocks_found, 1);
  assert.ok(aeoData.suggested_faq_schema && aeoData.suggested_faq_schema['@type'] === 'FAQPage');

  console.log(
    `SMOKE TEST PASSED: ${toolNames.length} tools, ${promptNames.length} prompts, ${resourceUris.length} resources, all MCP stdio JSON-RPC checks OK!`
  );
} finally {
  proc.kill();
  await site.close();
}
