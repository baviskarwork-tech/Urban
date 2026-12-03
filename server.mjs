import { createServer } from 'node:http';
import { appendFile, mkdir, readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const dataDir = join(root, 'data');
const screens = {
  'dashboardpage.html': 'dashboard_page', 'dashboardmobile.html': 'dashboard_mobile',
  'exploreservicespage.html': 'explore_services', 'exploreservicesmobile.html': 'explore_services_mobile',
  'graphicdesigndetail.html': 'graphic_design_service_detail', 'graphicdesigndetailmobile.html': 'graphic_design_detail_mobile',
  'itrgstreturndetail.html': 'itr_gst_return_service_detail', 'itrgstreturndetailmobile.html': 'itr_gst_return_detail_mobile',
  'ordertrackingpage.html': 'order_confirmation_tracking', 'ordertrackingmobile.html': 'order_tracking_mobile',
  'userportfoliopage.html': 'user_portfolio_page', 'userportfoliomobile.html': 'user_portfolio_mobile',
};
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 32_000) throw new Error('Request body is too large');
  }
  return JSON.parse(raw || '{}');
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/health' && req.method === 'GET') {
      return send(res, 200, { status: 'ok', service: 'verve-ledger-local-api' });
    }
    if (url.pathname === '/api/requests' && req.method === 'POST') {
      const body = await readJson(req);
      const type = body.type;
      const email = typeof body.email === 'string' ? body.email.trim() : '';
      if (!['inquiry', 'booking'].includes(type) || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return send(res, 400, { error: 'Provide a valid email and request type.' });
      }
      const record = {
        id: `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
        type,
        email,
        name: typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '',
        service: typeof body.service === 'string' ? body.service.trim().slice(0, 120) : '',
        notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 2000) : '',
        tier: typeof body.tier === 'string' ? body.tier.trim().slice(0, 120) : '',
        price: typeof body.price === 'string' ? body.price.trim().slice(0, 40) : '',
        createdAt: new Date().toISOString(),
      };
      await mkdir(dataDir, { recursive: true });
      await appendFile(join(dataDir, 'requests.jsonl'), `${JSON.stringify(record)}\n`, 'utf8');
      return send(res, 201, { ok: true, requestId: record.id });
    }
    if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'API route not found.' });

    let requested = decodeURIComponent(url.pathname);
    if (requested === '/screens') requested = '/index.html';
    const alias = screens[requested.split('/').pop().toLowerCase()];
    if (alias) requested = `/${alias}/code.html`;
    if (requested === '/') requested = '/dashboard_page/code.html';
    const file = resolve(root, `.${normalize(requested)}`);
    if (file !== root && !file.startsWith(root + sep)) return send(res, 403, 'Forbidden', 'text/plain; charset=utf-8');
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
    const contents = await readFile(file);
    res.writeHead(200, { 'content-type': mime[extname(file).toLowerCase()] || 'application/octet-stream' });
    return res.end(contents);
  } catch (error) {
    const status = error instanceof SyntaxError ? 400 : 500;
    return send(res, status, { error: status === 400 ? 'Invalid JSON body.' : 'Local server error.' });
  }
});

const port = Number(process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => console.log(`Verve & Ledger local app: http://localhost:${port}`));
