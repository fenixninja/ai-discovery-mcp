import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { test, describe } from 'node:test';

import {
  AI_BOTS_MATRIX,
  auditAeoReadiness,
  auditLiveDomain,
  checkRobotsMatrix,
  generateDiscoveryPack,
  scanLocalRepo,
} from '../dist/lib.js';

class NetworkAccessForbiddenError extends Error {
  constructor(target) {
    super(`Outbound network access forbidden in local-only test: ${target}`);
    this.name = 'NetworkAccessForbiddenError';
  }
}

function withNetworkDisabled(fn) {
  const origFetch = globalThis.fetch;
  const origHttpRequest = http.request;
  const origHttpGet = http.get;
  const origHttpsRequest = https.request;
  const origHttpsGet = https.get;

  const blocker = (label) => (...args) => {
    const first = typeof args[0] === 'string' || args[0] instanceof URL ? String(args[0]) : 'request';
    throw new NetworkAccessForbiddenError(`${label}(${first})`);
  };

  globalThis.fetch = blocker('globalThis.fetch');
  http.request = blocker('http.request');
  http.get = blocker('http.get');
  https.request = blocker('https.request');
  https.get = blocker('https.get');

  try {
    return fn();
  } finally {
    globalThis.fetch = origFetch;
    http.request = origHttpRequest;
    http.get = origHttpGet;
    https.request = origHttpsRequest;
    https.get = origHttpsGet;
  }
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeRepoFile(rootDir, relPath, content) {
  const full = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf-8');
}

function buildHealthyHtml(origin, { reversedAttrs = false } = {}) {
  const linkCanonical = reversedAttrs
    ? `<link href='${origin}/' rel='canonical'>`
    : `<link rel="canonical" href="${origin}/">`;
  const linkAlternate = reversedAttrs
    ? `<link href='/llms.txt' type='text/plain' rel='alternate'>`
    : `<link rel="alternate" type="text/plain" title="LLMs.txt" href="/llms.txt">`;
  const metaOgImage = reversedAttrs
    ? `<meta content='${origin}/og.png' property='og:image'>`
    : `<meta property="og:image" content="${origin}/og.png">`;

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Fenix Test Site</title>
  ${linkCanonical}
  ${linkAlternate}
  ${metaOgImage}
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": "${origin}/#org", "name": "Fenix Test" },
      { "@type": "WebSite", "@id": "${origin}/#website", "url": "${origin}/", "name": "Fenix Test" }
    ]
  }
  </script>
</head>
<body>
  <main>
    <h1>AI Discovery Reference Architecture</h1>
    <p>Documentación técnica determinista sobre SEO y GEO para motores de respuesta, crawlers de OpenAI, Anthropic, Perplexity y Google, incluyendo robots.txt, sitemap.xml, llms.txt, llms-full.txt y manifiestos estructurados /.well-known/agent.json con verificación SSRF y despliegue sin fricción.</p>
  </main>
</body>
</html>`;
}

async function startHealthyLocalServer() {
  const server = http.createServer((req, res) => {
    const addr = server.address();
    const origin = `http://127.0.0.1:${addr.port}`;
    const urlPath = (req.url || '/').split('?')[0];

    if (urlPath === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildHealthyHtml(origin));
      return;
    }
    if (urlPath === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(
        [
          'User-agent: *',
          'Allow: /',
          'User-agent: GPTBot',
          'Allow: /',
          'User-agent: ClaudeBot',
          'Allow: /',
          'User-agent: ChatGPT-User',
          'Allow: /',
          'User-agent: Claude-User',
          'Allow: /',
          `Sitemap: ${origin}/sitemap.xml`,
        ].join('\n')
      );
      return;
    }
    if (urlPath === '/sitemap.xml') {
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      res.end(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>`
      );
      return;
    }
    if (urlPath === '/llms.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`# Fenix Test Site\n\n> Resumen para agentes.\n\n- ${origin}/llms-full.txt\n`);
      return;
    }
    if (urlPath === '/llms-full.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`# Fenix Test Site — Full\n\nDocumentación completa para RAG.\n`);
      return;
    }
    if (urlPath === '/.well-known/agent.json') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(
        JSON.stringify({
          schema_version: '1.0',
          name: 'Fenix Test Site',
          description: 'Test manifest',
          url: `${origin}/`,
        })
      );
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return {
    origin: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

describe('1. Zero-Network (0 bytes out) Proof', () => {
  test('scanLocalRepo, checkRobotsMatrix, and generateDiscoveryPack never touch fetch/http/https', () => {
    const tmpRepo = makeTempDir('ai-disc-zero-net-');
    try {
      const pack = withNetworkDisabled(() =>
        generateDiscoveryPack({
          site_name: 'Zero Net Corp',
          domain: 'https://zeronet.example',
          description: 'Testing zero outbound network calls during local generation.',
          author_or_org: 'Zero Net',
          strategy: 'open_geo',
          platforms: ['github_pages', 'vercel'],
        })
      );

      writeRepoFile(tmpRepo, 'robots.txt', pack.files['robots.txt']);
      writeRepoFile(tmpRepo, 'sitemap.xml', pack.files['sitemap.xml']);
      writeRepoFile(tmpRepo, 'llms.txt', pack.files['llms.txt']);
      writeRepoFile(tmpRepo, 'llms-full.txt', pack.files['llms-full.txt']);
      writeRepoFile(tmpRepo, '.well-known/agent.json', pack.files['.well-known/agent.json']);
      writeRepoFile(tmpRepo, '_config.yml', 'include:\n  - ".well-known"\n');
      writeRepoFile(tmpRepo, 'index.html', buildHealthyHtml('https://zeronet.example'));

      const robotsResult = withNetworkDisabled(() =>
        checkRobotsMatrix({ robots_txt: pack.files['robots.txt'] })
      );
      assert.equal(robotsResult.total_bots, 26);
      assert.equal(robotsResult.allowed_count, 26);
      assert.equal(robotsResult.privacy_guarantee, '100% local (0 bytes out)');

      const scanResult = withNetworkDisabled(() =>
        scanLocalRepo({ repo_path: tmpRepo })
      );
      assert.equal(scanResult.status, 'PASS');
      assert.equal(scanResult.privacy_guarantee, '100% local (0 bytes out)');
    } finally {
      fs.rmSync(tmpRepo, { recursive: true, force: true });
    }
  });
});

describe('2. auditLiveDomain', () => {
  test('healthy domain via local HTTP server passes all 8 checks and scores >= 90', async () => {
    const srv = await startHealthyLocalServer();
    try {
      const result = await auditLiveDomain(
        { domain: srv.origin, timeout_ms: 5000 },
        { allowPrivateHosts: true }
      );
      assert.ok(result.score >= 90, `Expected score >= 90, got ${result.score}`);
      assert.equal(result.grade, 'EXCELLENT');
      assert.equal(result.cloudflare_managed_robots_detected, false);
      assert.equal(result.edge_blocks_detected.length, 0);

      const expectedCheckIds = [
        'html_reachable_ssr',
        'canonical_tag',
        'json_ld',
        'og_image',
        'robots_txt',
        'no_cf_managed_robots',
        'bot_access_core_4',
        'sitemap_xml',
        'llms_txt',
        'llms_full_txt',
        'agent_json',
      ];
      for (const id of expectedCheckIds) {
        const chk = result.checks.find((c) => c.id === id);
        assert.ok(chk, `Missing check ${id}`);
        assert.equal(chk.status, 'PASS', `Expected check ${id} to PASS, got ${chk.status}: ${chk.evidence}`);
      }
    } finally {
      await srv.close();
    }
  });

  test('detects Cloudflare Managed robots.txt / Bot Preference Sync and 403 cf-mitigated challenge on core 4 bots', async () => {
    const origin = 'https://cf-blocked.example';
    const fetchMock = async (url, init = {}) => {
      const ua = (init.headers && (init.headers['User-Agent'] || init.headers['user-agent'])) || '';
      const u = new URL(url);

      if (u.pathname === '/' && /GPTBot|ClaudeBot|ChatGPT-User|Claude-User/i.test(ua)) {
        return new Response('<html><title>Just a moment...</title></html>', {
          status: 403,
          headers: {
            'Content-Type': 'text/html',
            server: 'cloudflare',
            'cf-ray': '999999-MAD',
            'cf-mitigated': 'challenge',
          },
        });
      }

      if (u.pathname === '/') {
        return new Response(buildHealthyHtml(origin), {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8', server: 'cloudflare', 'cf-ray': '111-MAD' },
        });
      }

      if (u.pathname === '/robots.txt') {
        return new Response(
          [
            '# Managed by Cloudflare — Bot Preference Sync',
            'User-agent: GPTBot',
            'Content-Signal: ai-train=no',
            'Disallow: /',
            'User-agent: ClaudeBot',
            'Disallow: /',
            'User-agent: *',
            'Allow: /',
          ].join('\n'),
          {
            status: 200,
            headers: { 'Content-Type': 'text/plain; charset=utf-8', server: 'cloudflare' },
          }
        );
      }

      if (u.pathname === '/sitemap.xml') {
        return new Response('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>', {
          status: 200,
          headers: { 'Content-Type': 'application/xml' },
        });
      }
      if (u.pathname === '/llms.txt') {
        return new Response('# Site\n\n> Summary\n', {
          status: 200,
          headers: { 'Content-Type': 'text/plain' },
        });
      }
      if (u.pathname === '/llms-full.txt') {
        return new Response('# Site Full\n\nContent\n', {
          status: 200,
          headers: { 'Content-Type': 'text/plain' },
        });
      }
      if (u.pathname === '/.well-known/agent.json') {
        return new Response(JSON.stringify({ schema_version: '1.0', name: 'CF Site' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        });
      }

      return new Response('Not found', { status: 404 });
    };

    const result = await auditLiveDomain({ domain: origin }, { fetchImpl: fetchMock });

    assert.equal(result.cloudflare_detected, true);
    assert.equal(result.cloudflare_managed_robots_detected, true);
    for (const bot of ['GPTBot', 'ClaudeBot', 'ChatGPT-User', 'Claude-User']) {
      assert.ok(result.edge_blocks_detected.includes(bot), `Expected ${bot} in edge_blocks_detected`);
      const probe = result.bot_probes.find((p) => p.user_agent === bot);
      assert.ok(probe);
      assert.equal(probe.status, 'BLOCKED_BY_EDGE_WAF');
      assert.equal(probe.cf_mitigated, 'challenge');
      assert.equal(probe.http_status, 403);
    }

    // Score drops deterministically: 100 - 8 (no_cf_managed_robots) - 16 (bot_access_core_4) = 76
    assert.equal(result.score, 76);
    assert.ok(
      result.fixes.some((f) => /Bot Preference Sync|Managed robots\.txt/i.test(f.issue)),
      'Expected Cloudflare Managed robots.txt fix'
    );
    assert.ok(
      result.fixes.some((f) => /Super Bot Fight Mode|Block AI Bots/i.test(f.steps.join(' '))),
      'Expected Cloudflare WAF/SBFM fix steps'
    );
  });

  test('SSRF rejection blocks loopback, metadata IP, IPv6 loopback, file://, and redirect-hop SSRF', async () => {
    const ssrfTargets = [
      'http://127.0.0.1',
      'http://169.254.169.254/latest/meta-data/',
      'http://[::1]:8080/',
      'file:///etc/passwd',
    ];

    for (const target of ssrfTargets) {
      await assert.rejects(
        () => auditLiveDomain({ domain: target }, { allowPrivateHosts: false }),
        /(SSRF|Esquema no permitido)/i,
        `Expected SSRF/scheme rejection for ${target}`
      );
    }

    // Redirect-hop SSRF: public URL responds 302 Location: http://169.254.169.254/latest/meta-data/
    const redirectFetch = async (url) => {
      const u = new URL(url);
      if (u.hostname === '169.254.169.254') {
        throw new Error('SSRF bypass occurred: fetch was called on metadata IP!');
      }
      return new Response(null, {
        status: 302,
        headers: { Location: 'http://169.254.169.254/latest/meta-data/' },
      });
    };

    await assert.rejects(
      () =>
        auditLiveDomain(
          { domain: 'https://public-redirector.example' },
          { fetchImpl: redirectFetch, allowPrivateHosts: false }
        ),
      /SSRF/i
    );
  });

  test('SSRF trailing DNS root dot regression blocks localhost./, *.internal./, *.local./, ./, and 302 redirect bypass', async () => {
    const trailingDotTargets = [
      'http://localhost./',
      'http://myhost.internal./',
      'http://myhost.local./',
      'http://./',
    ];

    for (const target of trailingDotTargets) {
      let called = false;
      const guardFetch = async () => {
        called = true;
        throw new Error(`fetchImpl should not be called for ${target}`);
      };
      await assert.rejects(
        () => auditLiveDomain({ domain: target }, { fetchImpl: guardFetch, allowPrivateHosts: false }),
        /(SSRF|Hostname)/i,
        `Expected SSRF/hostname rejection for trailing-dot target ${target}`
      );
      assert.equal(called, false, `fetchImpl must not be called for ${target}`);
    }

    // Redirect bypass: 302 Location: http://localhost./secret
    let fetchCalls = 0;
    const redirectFetch = async (url) => {
      fetchCalls += 1;
      const u = new URL(url);
      if (u.hostname === 'localhost' || u.hostname === 'localhost.') {
        throw new Error('SSRF bypass occurred: fetchImpl invoked on http://localhost./secret');
      }
      return new Response(null, {
        status: 302,
        headers: { Location: 'http://localhost./secret' },
      });
    };

    await assert.rejects(
      () =>
        auditLiveDomain(
          { domain: 'https://public-redirector-dot.example' },
          { fetchImpl: redirectFetch, allowPrivateHosts: false }
        ),
      /SSRF/i
    );
    // Note: auditLiveDomain fires 6 initial endpoint fetches in parallel; none may follow the 302 to localhost./secret
    assert.ok(fetchCalls >= 1 && fetchCalls <= 6, `Expected only initial hop fetches, got ${fetchCalls}`);
  });

  test('attribute-order-agnostic <link> and <meta> parsing (href before rel, single quotes)', async () => {
    const origin = 'https://attrs-order.example';
    const fetchMock = async (url) => {
      const u = new URL(url);
      if (u.pathname === '/') {
        return new Response(buildHealthyHtml(origin, { reversedAttrs: true }), {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
      if (u.pathname === '/robots.txt') {
        return new Response('User-agent: *\nAllow: /\n', {
          status: 200,
          headers: { 'Content-Type': 'text/plain' },
        });
      }
      if (u.pathname === '/sitemap.xml') {
        return new Response('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>', {
          status: 200,
          headers: { 'Content-Type': 'application/xml' },
        });
      }
      if (u.pathname === '/llms.txt') {
        return new Response('# Reversed Attrs\n\n> Summary\n', {
          status: 200,
          headers: { 'Content-Type': 'text/plain' },
        });
      }
      if (u.pathname === '/llms-full.txt') {
        return new Response('# Full\n\nBody\n', {
          status: 200,
          headers: { 'Content-Type': 'text/plain' },
        });
      }
      if (u.pathname === '/.well-known/agent.json') {
        return new Response(JSON.stringify({ schema_version: '1.0', name: 'Attr Site' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        });
      }
      return new Response('Not found', { status: 404 });
    };

    const result = await auditLiveDomain({ domain: origin }, { fetchImpl: fetchMock });
    assert.equal(result.checks.find((c) => c.id === 'canonical_tag')?.status, 'PASS');
    assert.equal(result.checks.find((c) => c.id === 'og_image')?.status, 'PASS');
    assert.equal(result.checks.find((c) => c.id === 'json_ld')?.status, 'PASS');
    assert.equal(result.score, 100);
  });
});

describe('3. scanLocalRepo', () => {
  const stackCases = [
    { stack: 'github_pages', files: { '_config.yml': 'include:\n  - ".well-known"\n', CNAME: 'site.example\n' } },
    { stack: 'astro', files: { 'astro.config.mjs': 'export default {};\n', 'package.json': '{"dependencies":{"astro":"^5.0.0"}}' } },
    { stack: 'nextjs', files: { 'next.config.mjs': 'export default {};\n', 'package.json': '{"dependencies":{"next":"^15.0.0"}}' } },
    { stack: 'vercel', files: { 'vercel.json': '{"cleanUrls":true}' } },
    { stack: 'netlify', files: { 'netlify.toml': '[build]\n  publish = "dist"\n' } },
    { stack: 'nginx', files: { 'nginx.conf': 'server { listen 80; location ^~ /.well-known/ { try_files $uri =404; } location ~ ^/(robots\\.txt|llms\\.txt|llms-full\\.txt)$ { try_files $uri =404; } }' } },
    { stack: 'caddy', files: { Caddyfile: 'example.com {\n  @agent path /.well-known/agent.json\n  file_server\n}\n' } },
    { stack: 'wordpress', files: { 'wp-config.php': '<?php // wp\n' } },
    { stack: 'shopify', files: { 'templates/robots.txt.liquid': 'User-agent: *\nAllow: /\n', 'layout/theme.liquid': '<head><link rel="canonical" href="{{ canonical_url }}"></head>' } },
  ];

  for (const tc of stackCases) {
    test(`detects stack "${tc.stack}" cleanly in isolated temp fixture`, () => {
      const dir = makeTempDir(`ai-disc-stack-${tc.stack}-`);
      try {
        for (const [rel, content] of Object.entries(tc.files)) {
          writeRepoFile(dir, rel, content);
        }
        const res = scanLocalRepo({ repo_path: dir });
        assert.ok(
          res.detected_stacks.includes(tc.stack),
          `Expected detected_stacks to include ${tc.stack}, got ${JSON.stringify(res.detected_stacks)}`
        );
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    });
  }

  test('detects missing .nojekyll / _config.yml include: [".well-known"] on GitHub Pages as critical', () => {
    const dir = makeTempDir('ai-disc-gh-hidden-');
    try {
      writeRepoFile(dir, 'CNAME', 'hidden.example\n');
      writeRepoFile(dir, '_config.yml', 'title: Hidden Well-Known\n');
      writeRepoFile(dir, 'robots.txt', 'User-agent: *\nAllow: /\n');
      writeRepoFile(dir, 'sitemap.xml', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
      writeRepoFile(dir, 'llms.txt', '# Hidden\n\n> Summary\n');
      writeRepoFile(dir, 'llms-full.txt', '# Hidden Full\n\nText\n');
      writeRepoFile(dir, '.well-known/agent.json', JSON.stringify({ schema_version: '1.0', name: 'Hidden' }));
      writeRepoFile(dir, 'index.html', buildHealthyHtml('https://hidden.example'));

      const res = scanLocalRepo({ repo_path: dir });
      assert.notEqual(res.status, 'PASS');
      assert.ok(res.critical_issues >= 1);
      const ghIssue = res.issues.find((i) => i.id === 'missing_nojekyll_or_jekyll_include');
      assert.ok(ghIssue, 'Expected missing_nojekyll_or_jekyll_include issue');
      assert.equal(ghIssue.severity, 'critical');
      assert.equal(res.artifacts.github_pages_wellknown_visibility.valid, false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('detects broken .well-known/agent.json and invalid sitemap.xml', () => {
    const dir = makeTempDir('ai-disc-broken-');
    try {
      writeRepoFile(dir, 'robots.txt', 'User-agent: *\nAllow: /\n');
      writeRepoFile(dir, 'sitemap.xml', '<html><body>Not XML</body></html>');
      writeRepoFile(dir, 'llms.txt', '# Broken\n');
      writeRepoFile(dir, 'llms-full.txt', '# Broken Full\n');
      writeRepoFile(dir, '.well-known/agent.json', '{ invalid json');
      writeRepoFile(dir, 'index.html', buildHealthyHtml('https://broken.example'));

      const res = scanLocalRepo({ repo_path: dir });
      assert.equal(res.status, 'FAIL');
      assert.equal(res.artifacts.agent_json.valid, false);
      assert.equal(res.artifacts.sitemap_xml.valid, false);
      assert.ok(res.issues.some((i) => i.id === 'invalid_agent_json' && i.severity === 'critical'));
      assert.ok(res.issues.some((i) => i.id === 'invalid_sitemap_xml' && i.severity === 'high'));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('passes cleanly on ecosystem repos /home/fenix/Documentos/fenix.ninja and /home/fenix/Documentos/ai-discovery-guide', () => {
    for (const repoPath of [
      '/home/fenix/Documentos/fenix.ninja',
      '/home/fenix/Documentos/ai-discovery-guide',
    ]) {
      const res = scanLocalRepo({ repo_path: repoPath });
      assert.equal(res.status, 'PASS', `Expected PASS on ${repoPath}, got ${res.status} with issues: ${JSON.stringify(res.issues)}`);
      assert.equal(res.critical_issues, 0, `Unexpected critical issues on ${repoPath}`);
      assert.equal(res.high_issues, 0, `Unexpected high issues on ${repoPath}`);
      assert.equal(res.artifacts.robots_txt.valid, true);
      assert.equal(res.artifacts.sitemap_xml.valid, true);
      assert.equal(res.artifacts.llms_txt.valid, true);
      assert.equal(res.artifacts.llms_full_txt.valid, true);
      assert.equal(res.artifacts.agent_json.valid, true);
      assert.equal(res.artifacts.github_pages_wellknown_visibility.valid, true);
    }
  });
});

describe('4. checkRobotsMatrix', () => {
  test('evaluates all 26 bots across open_geo, dual_split, and defensive strategies', () => {
    assert.equal(AI_BOTS_MATRIX.length, 26);

    const openPack = generateDiscoveryPack({
      site_name: 'Open',
      domain: 'https://open.example',
      description: 'Open GEO policy test site',
      author_or_org: 'Fenix',
      strategy: 'open_geo',
    });
    const openRes = checkRobotsMatrix({ robots_txt: openPack.files['robots.txt'] });
    assert.equal(openRes.total_bots, 26);
    assert.equal(openRes.allowed_count, 26);
    assert.equal(openRes.blocked_count, 0);
    assert.equal(openRes.strategy_detected, 'OPEN_GEO');

    const dualPack = generateDiscoveryPack({
      site_name: 'Dual',
      domain: 'https://dual.example',
      description: 'Dual strategy test site',
      author_or_org: 'Fenix',
      strategy: 'dual_split',
    });
    const dualRes = checkRobotsMatrix({ robots_txt: dualPack.files['robots.txt'] });
    assert.equal(dualRes.total_bots, 26);
    assert.equal(dualRes.strategy_detected, 'DUAL_STRATEGY');
    const byUa = new Map(dualRes.bots.map((b) => [b.user_agent, b.status]));
    assert.equal(byUa.get('GPTBot'), 'DISALLOW');
    assert.equal(byUa.get('ClaudeBot'), 'DISALLOW');
    assert.equal(byUa.get('OAI-SearchBot'), 'ALLOW');
    assert.equal(byUa.get('ChatGPT-User'), 'ALLOW');
    assert.equal(byUa.get('Claude-User'), 'ALLOW');
    assert.equal(byUa.get('PerplexityBot'), 'ALLOW');

    const defPack = generateDiscoveryPack({
      site_name: 'Def',
      domain: 'https://def.example',
      description: 'Defensive strategy test site',
      author_or_org: 'Fenix',
      strategy: 'defensive',
    });
    const defRes = checkRobotsMatrix({ robots_txt: defPack.files['robots.txt'] });
    assert.equal(defRes.total_bots, 26);
    assert.equal(defRes.allowed_count, 0);
    assert.equal(defRes.blocked_count, 26);
    assert.equal(defRes.strategy_detected, 'DEFENSIVE_BLOCK');
  });

  test('handles UTF-8 BOM, CRLF, empty robots.txt, Content-Signal, and Cloudflare Bot Preference Sync', () => {
    const emptyRes = checkRobotsMatrix({ robots_txt: '   \r\n  ' });
    assert.equal(emptyRes.allowed_count, 26);
    assert.equal(emptyRes.strategy_detected, 'OPEN_GEO');

    const cfRobots =
      '\uFEFF# Managed by Cloudflare\r\n' +
      '# Bot Preference Sync enabled\r\n' +
      'User-agent: *\r\n' +
      'Content-Signal: search=yes, ai-train=no\r\n' +
      'Allow: /\r\n\r\n' +
      'User-agent: GPTBot\r\n' +
      'Disallow: /\r\n' +
      'Sitemap: https://cf.example/sitemap.xml\r\n';

    const cfRes = checkRobotsMatrix({ robots_txt: cfRobots });
    assert.equal(cfRes.cloudflare_managed_detected, true);
    assert.ok(cfRes.cloudflare_signals.length >= 2);
    assert.deepEqual(cfRes.sitemaps, ['https://cf.example/sitemap.xml']);
    assert.equal(cfRes.bots.find((b) => b.user_agent === 'GPTBot')?.status, 'DISALLOW');
    assert.equal(cfRes.bots.find((b) => b.user_agent === 'OAI-SearchBot')?.status, 'ALLOW');
  });

  test('/home/fenix/Documentos/fenix.ninja/robots.txt returns 26/26 ALLOW', () => {
    const robotsTxt = fs.readFileSync('/home/fenix/Documentos/fenix.ninja/robots.txt', 'utf-8');
    const res = checkRobotsMatrix({ robots_txt: robotsTxt });
    assert.equal(res.total_bots, 26);
    assert.equal(res.allowed_count, 26, `Blocked bots: ${JSON.stringify(res.summary)}`);
    assert.equal(res.blocked_count, 0);
    assert.equal(res.strategy_detected, 'OPEN_GEO');
  });
});

describe('5. generateDiscoveryPack', () => {
  test('generates valid artifacts with XML/HTML/JSON-LD escaping and configs for all 8 platforms', () => {
    const allPlatforms = [
      'vercel',
      'netlify',
      'aws_cloudfront',
      'github_pages',
      'nginx',
      'caddy',
      'wordpress',
      'shopify',
    ];

    const pack = generateDiscoveryPack({
      site_name: 'Acme & Co "GEO" <Test>',
      domain: 'https://acme.example',
      description: 'Descripción con </script><script>alert(1)</script> y caracteres & especiales "quoted"',
      author_or_org: 'Acme Org',
      author_url: 'https://acme.example/about',
      canonical_entity_id: 'https://acme.example/#org',
      strategy: 'open_geo',
      platforms: allPlatforms,
      pages: [
        { path: '/docs?a=1&b=2', title: 'Docs & API', description: 'API Reference', priority: 0.9 },
      ],
      ecosystem_links: [
        { name: 'Guide', url: 'https://geo.fenix.ninja/', llms_txt: 'https://geo.fenix.ninja/llms.txt' },
      ],
      language: 'es',
    });

    assert.equal(pack.origin, 'https://acme.example');
    assert.equal(pack.privacy_guarantee, '100% local (0 bytes out)');

    // 1. robots.txt
    assert.ok(pack.files['robots.txt'].includes('Sitemap: https://acme.example/sitemap.xml'));
    const rEval = checkRobotsMatrix({ robots_txt: pack.files['robots.txt'] });
    assert.equal(rEval.allowed_count, 26);

    // 2. sitemap.xml with XML escaping
    const sitemap = pack.files['sitemap.xml'];
    assert.ok(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
    assert.ok(sitemap.includes('https://acme.example/docs?a=1&amp;b=2'));
    assert.ok(!sitemap.includes('?a=1&b=2<'));

    // 3. llms.txt & llms-full.txt
    assert.ok(pack.files['llms.txt'].startsWith('# Acme & Co'));
    assert.ok(pack.files['llms-full.txt'].includes('JSON-LD @id: https://acme.example/#org'));

    // 4. .well-known/agent.json
    const agent = JSON.parse(pack.files['.well-known/agent.json']);
    assert.equal(agent.schema_version, '1.0');
    assert.equal(agent.author.canonical_id, 'https://acme.example/#org');
    assert.equal(agent.ecosystem.length, 1);

    // 5. head_html_snippet with HTML attribute escaping & \u003c-safe JSON-LD
    const head = pack.head_html_snippet;
    assert.ok(head.includes('rel="canonical"'));
    assert.ok(head.includes('&quot;GEO&quot; &lt;Test&gt;'));
    const ldMatch = head.match(/<script type="application\/ld\+json">\n([\s\S]*?)\n<\/script>/);
    assert.ok(ldMatch, 'Expected JSON-LD script block in head_html_snippet');
    assert.ok(!ldMatch[1].includes('</script>'), 'JSON-LD must escape < as \\u003c to prevent breakout');
    assert.ok(ldMatch[1].includes('\\u003c/script>'));
    const ldParsed = JSON.parse(ldMatch[1]);
    assert.equal(ldParsed['@graph'][0]['@id'], 'https://acme.example/#org');

    // 6. All 8 platforms present with non-empty config files
    for (const plat of allPlatforms) {
      const cfg = pack.platform_configs[plat];
      assert.ok(cfg, `Missing platform config for ${plat}`);
      assert.equal(cfg.platform, plat);
      assert.ok(cfg.files.length >= 1, `Expected >= 1 config file for ${plat}`);
      for (const f of cfg.files) {
        assert.ok(f.filename.length > 0 && f.content.trim().length > 0);
      }
    }
  });
});

describe('auditAeoReadiness (100% local)', () => {
  test('scores healthy AEO HTML high and generates suggested FAQPage JSON-LD', () => {
    const html = `<!doctype html><html lang="es"><head>
      <meta name="robots" content="index, follow, max-snippet:-1">
      <title>Guía AEO</title>
    </head><body>
      <h1>Guía práctica de Answer Engine Optimization</h1>
      <p>Answer Engine Optimization es la disciplina técnica que estructura respuestas directas, tablas comparativas compactas y marcado semántico limpio para que motores de respuesta como Google AI Overviews, ChatGPT Search y Perplexity extraigan datos precisos sin ambigüedad y con alto nivel de confianza en cada cita.</p>
      <h2>¿Qué es AEO y cómo funciona?</h2>
      <p>AEO organiza el contenido en bloques autocontenidos con definiciones directas de cuarenta a sesenta palabras, jerarquía limpia de encabezados y datos verificables listos para extracción literal.</p>
      <h2>Comparativa rápida de capas</h2>
      <table>
        <thead><tr><th>Capa</th><th>Unidad</th><th>KPI</th></tr></thead>
        <tbody>
          <tr><td>SEO</td><td>Página</td><td>Clics orgánicos</td></tr>
          <tr><td>AEO</td><td>Respuesta</td><td>Snippets y AI Overviews</td></tr>
          <tr><td>GEO</td><td>Pasaje</td><td>Share of Model</td></tr>
        </tbody>
      </table>
    </body></html>`;
    const res = withNetworkDisabled(() => auditAeoReadiness({ html, suggest_faq_schema: true }));
    assert.ok(res.score >= 85, `Expected >=85, got ${res.score}`);
    assert.equal(res.headings.h1_count, 1);
    assert.equal(res.headings.hierarchy_skips.length, 0);
    assert.equal(res.tables_3x3_count, 1);
    assert.equal(res.orphan_entity_warnings.length, 0);
    assert.ok(res.suggested_faq_schema);
    assert.equal(res.suggested_faq_schema['@type'], 'FAQPage');
    assert.equal(res.suggested_faq_schema.mainEntity.length, 1);
  });

  test('flags CSR empty HTML, nosnippet, heading skip, orphan entities and duplicate FAQPage', () => {
    const html = `<!doctype html><html><head>
      <meta name="robots" content="nosnippet">
      <script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Q1"}]}</script>
      <script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Q2"}]}</script>
    </head><body>
      <h1>Solo título</h1>
      <h3>Salto directo</h3>
      <p>Este sistema no explica de qué habla.</p>
    </body></html>`;
    const res = withNetworkDisabled(() => auditAeoReadiness({ html }));
    assert.ok(res.score < 50, `Expected <50, got ${res.score}`);
    const codes = new Set(res.issues.map((i) => i.code));
    assert.ok(codes.has('AEO_CSR_THIN_HTML'));
    assert.ok(codes.has('AEO_SNIPPET_BLOCKED'));
    assert.ok(codes.has('AEO_HEADING_SKIP'));
    assert.ok(codes.has('AEO_ORPHAN_ENTITIES'));
    assert.ok(codes.has('AEO_DUPLICATE_FAQ_SCHEMA'));
  });
});
