import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { appendFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { basename, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const dataDir = join(root, 'data');
const uploadsDir = join(dataDir, 'uploads');
const catalogFile = join(dataDir, 'catalog.json');
const ordersFile = join(dataDir, 'orders.json');
const requestsLogFile = join(dataDir, 'requests.jsonl');
const partnersLogFile = join(dataDir, 'partners.jsonl');

const screens = {
  'dashboardpage.html': 'dashboard_page', 'dashboardmobile.html': 'dashboard_mobile',
  'exploreservicespage.html': 'explore_services', 'exploreservicesmobile.html': 'explore_services_mobile',
  'graphicdesigndetail.html': 'graphic_design_service_detail', 'graphicdesigndetailmobile.html': 'graphic_design_detail_mobile',
  'itrgstreturndetail.html': 'itr_gst_return_service_detail', 'itrgstreturndetailmobile.html': 'itr_gst_return_detail_mobile',
  'accountingtaxdetail.html': 'itr_gst_return_service_detail', 'accountingtaxdetailmobile.html': 'itr_gst_return_detail_mobile',
  'materialtradingdetail.html': 'material_trading_service_detail', 'materialtradingdetailmobile.html': 'material_trading_detail_mobile',
  'projectengineeringdetail.html': 'project_engineering_service_detail', 'projectengineeringdetailmobile.html': 'project_engineering_detail_mobile',
  'ordertrackingpage.html': 'order_confirmation_tracking', 'ordertrackingmobile.html': 'order_tracking_mobile',
  'userportfoliopage.html': 'user_portfolio_page', 'userportfoliomobile.html': 'user_portfolio_mobile',
  'admin.html': 'admin_portal', 'joinus.html': 'partner_onboarding', 'portal.html': 'client_portal',
};

const LEGACY_DETAIL_SLUG = {
  'graphicdesigndetail.html': 'branding-creative',
  'graphicdesigndetailmobile.html': 'branding-creative',
  'itrgstreturndetail.html': 'accounts-documentation',
  'itrgstreturndetailmobile.html': 'accounts-documentation',
  'accountingtaxdetail.html': 'accounts-documentation',
  'accountingtaxdetailmobile.html': 'accounts-documentation',
  'materialtradingdetail.html': 'purchase-procurement',
  'materialtradingdetailmobile.html': 'purchase-procurement',
  'projectengineeringdetail.html': 'admin-operations',
  'projectengineeringdetailmobile.html': 'admin-operations',
};

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const COUPONS = {
  ARVIX10: { type: 'percent', value: 10, maxDiscount: 2000, minSubtotal: 1000, pillars: null, minItems: 1, firstTimeOnly: true, label: '10% off first booking (up to ₹2,000)' },
  WELCOME10: { type: 'percent', value: 10, maxDiscount: 2000, minSubtotal: 1000, pillars: null, minItems: 1, firstTimeOnly: true, label: '10% off first booking (up to ₹2,000)' },
  BUNDLE15: { type: 'percent', value: 15, maxDiscount: 4500, minSubtotal: 10000, pillars: null, minItems: 2, label: '15% off multi-service bundles above ₹10,000' },
  ACCOUNTS500: { type: 'flat', value: 500, maxDiscount: 500, minSubtotal: 1499, pillars: ['accounts-documentation', 'hr-recruitment'], minItems: 1, label: 'Flat ₹500 off Accounts & HR compliance' },
  GSTPRO500: { type: 'flat', value: 500, maxDiscount: 500, minSubtotal: 1499, pillars: ['accounts-documentation', 'hr-recruitment'], minItems: 1, label: 'Flat ₹500 off Accounts & GST plans' },
  KISHOR5: { type: 'percent', value: 5, maxDiscount: 1500, minSubtotal: 1000, pillars: null, minItems: 1, label: '5% referral off via Kishor Gaikwad' },
  HARSHAD5: { type: 'percent', value: 5, maxDiscount: 1500, minSubtotal: 1000, pillars: null, minItems: 1, label: '5% referral off via Harshad Borse' },
  SAGAR5: { type: 'percent', value: 5, maxDiscount: 1500, minSubtotal: 1000, pillars: null, minItems: 1, label: '5% referral off via Sagar Baviskar' },
  PAVAN5: { type: 'percent', value: 5, maxDiscount: 1500, minSubtotal: 1000, pillars: null, minItems: 1, label: '5% referral off via Pavan Tungar' },
  AKSHAY5: { type: 'percent', value: 5, maxDiscount: 1500, minSubtotal: 1000, pillars: null, minItems: 1, label: '5% referral off via Akshay Pote' },
  AKASH5: { type: 'percent', value: 5, maxDiscount: 1500, minSubtotal: 1000, pillars: null, minItems: 1, label: '5% referral off via Akash Gawari' },
  VIKRAM5: { type: 'percent', value: 5, maxDiscount: 1500, minSubtotal: 1000, pillars: null, minItems: 1, label: '5% referral off via Vikram Dhongade' },
  AMIT5: { type: 'percent', value: 5, maxDiscount: 1500, minSubtotal: 1000, pillars: null, minItems: 1, label: '5% referral off via Amit Chalke' },
};

const STAGE_LABELS = ['Request Logged', 'Docs & Scope Verified', 'In Progress / Review', 'Final Delivery'];
const otpStore = new Map();
const sessionStore = new Map();

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

async function readJsonBody(req, limit = 6_000_000) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > limit) throw new Error('Request body is too large');
  }
  return JSON.parse(raw || '{}');
}

function parsePriceNumber(priceInput) {
  if (typeof priceInput === 'number' && Number.isFinite(priceInput)) return Math.max(0, Math.round(priceInput));
  const digits = String(priceInput || '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

async function loadCatalog() {
  const text = await readFile(catalogFile, 'utf8');
  return JSON.parse(text);
}

function buildSubserviceLookup(catalog) {
  const map = new Map();
  for (const svc of catalog.services || []) {
    for (const sub of svc.subservices || []) map.set(sub.id, { ...sub, serviceTitle: svc.title });
  }
  return map;
}

async function loadOrders() {
  try {
    const raw = await readFile(ordersFile, 'utf8');
    const list = JSON.parse(raw);
    return list.map((o) => (o.id === 'req_demo_0418' ? { ...o, orderNumber: 'ARV-2026-0418' } : o));
  } catch {
    const seeded = [{
      id: 'req_demo_0418',
      orderNumber: 'ARV-2026-0418',
      type: 'booking',
      email: 'aarav@northstarstudio.in',
      name: 'Aarav Mehta',
      phone: '+91 98204 51290',
      location: 'pune',
      service: 'Branding & Creative Services',
      tier: 'Graphic Design & Print Collateral',
      specialist: 'Kishor Gaikwad',
      specialistId: 'kishor-gaikwad',
      notes: '8 launch social creatives + D2C mono-carton packaging dieline.',
      checklist: ['Brand logo in SVG or PNG', 'Primary campaign copy & offer CTA'],
      items: [{ id: 'graphic-design', title: 'Graphic Design & Print Collateral', service: 'Branding & Creative Services', pillar: 'branding-creative', specialist: 'Kishor Gaikwad', price: 6500, sla: '3 days' }],
      subtotal: 6500,
      bundleDiscount: 0,
      couponCode: '',
      couponDiscount: 0,
      taxableAmount: 6500,
      gstAmount: 1170,
      totalPayable: 7670,
      stageIndex: 2,
      statusLabel: 'Docs & Scope Verified',
      paymentStatus: 'pending',
      receiptNumber: '',
      files: [{ name: 'northstar-logo-pack.svg', size: 18420, uploadedAt: '2026-12-03T10:00:00.000Z', demo: true }],
      createdAt: '2026-12-03T10:00:00.000Z',
    }];
    await mkdir(dataDir, { recursive: true });
    await writeFile(ordersFile, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
}

async function saveOrders(orders) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(ordersFile, JSON.stringify(orders, null, 2), 'utf8');
}

function validateAndPrice({ items, subtotal, couponCode, email, existingOrders }) {
  const cleanItems = Array.isArray(items) ? items : [];
  const computedSubtotal = cleanItems.length > 0
    ? cleanItems.reduce((sum, it) => sum + parsePriceNumber(it.price) * Math.max(1, Number(it.qty || 1)), 0)
    : parsePriceNumber(subtotal);

  const distinctPillars = new Set(cleanItems.map((it) => it.pillar).filter(Boolean));
  let bundleRate = 0;
  if (cleanItems.length >= 3 && distinctPillars.size >= 2) bundleRate = 0.10;
  else if (cleanItems.length >= 2) bundleRate = 0.05;

  const bundleDiscount = Math.round(computedSubtotal * bundleRate);
  const afterBundle = Math.max(0, computedSubtotal - bundleDiscount);

  const rawCode = typeof couponCode === 'string' ? couponCode.trim().toUpperCase() : '';
  let couponError = '';
  let couponDiscount = 0;
  let couponMeta = null;

  if (rawCode) {
    const rule = COUPONS[rawCode];
    if (!rule) {
      couponError = `Coupon "${rawCode}" is not recognized.`;
    } else if (computedSubtotal < rule.minSubtotal) {
      couponError = `Coupon "${rawCode}" requires a minimum order of ₹${rule.minSubtotal.toLocaleString('en-IN')}.`;
    } else if (rule.minItems > 1 && cleanItems.length < rule.minItems) {
      couponError = `Coupon "${rawCode}" applies to bundles with at least ${rule.minItems} services.`;
    } else if (rule.pillars && cleanItems.length > 0 && !cleanItems.some((it) => rule.pillars.includes(it.pillar))) {
      couponError = `Coupon "${rawCode}" applies only to Accounts & HR Compliance plans.`;
    } else if (rule.firstTimeOnly && email && (existingOrders || []).some((o) => o.email.toLowerCase() === email.toLowerCase() && o.couponCode === rawCode)) {
      couponError = `Coupon "${rawCode}" has already been used by ${email}.`;
    } else {
      const rawDiscount = rule.type === 'flat' ? rule.value : Math.round((afterBundle * rule.value) / 100);
      couponDiscount = Math.min(afterBundle, rule.maxDiscount || rawDiscount, rawDiscount);
      couponMeta = { code: rawCode, label: rule.label };
    }
  }

  const taxableAmount = Math.max(0, afterBundle - couponDiscount);
  const gstAmount = Math.round(taxableAmount * 0.18);
  const totalPayable = taxableAmount + gstAmount;
  return { subtotal: computedSubtotal, bundleRate, bundleDiscount, couponCode: couponMeta ? couponMeta.code : '', couponLabel: couponMeta ? couponMeta.label : '', couponDiscount, couponError, taxableAmount, gstAmount, totalPayable };
}

function getSessionFromReq(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim() || req.headers['x-session-token'] || '';
  return token ? sessionStore.get(String(token)) || null : null;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  try {
    if (p === '/api/health' && req.method === 'GET') {
      return send(res, 200, { status: 'ok', service: 'arvix-consultancy-api' });
    }

    if (p === '/api/catalog' && req.method === 'GET') {
      const catalog = await loadCatalog();
      return send(res, 200, catalog);
    }

    if (p === '/api/coupons/validate' && req.method === 'POST') {
      const body = await readJsonBody(req, 64_000);
      const orders = await loadOrders();
      const result = validateAndPrice({
        items: body.items,
        subtotal: body.subtotal,
        couponCode: body.code || body.couponCode,
        email: body.email,
        existingOrders: orders,
      });
      if (result.couponError) return send(res, 400, { valid: false, error: result.couponError });
      if (!result.couponCode) return send(res, 400, { valid: false, error: 'Enter a promo code to apply.' });
      return send(res, 200, { valid: true, ...result });
    }

    if (p === '/api/auth/request-otp' && req.method === 'POST') {
      const body = await readJsonBody(req, 16_000);
      const identifier = String(body.email || body.identifier || '').trim().toLowerCase();
      if (!identifier || identifier.length < 4) return send(res, 400, { error: 'Enter a valid email or mobile number.' });
      const catalog = await loadCatalog();
      const matchedSpecialist = (catalog.specialists || []).find((s) => `${s.firstName.toLowerCase()}@arvixconsultancy.in` === identifier || s.id === identifier);
      const code = String(Math.floor(100000 + Math.random() * 900000));
      otpStore.set(identifier, { code, role: matchedSpecialist || identifier === 'admin@arvixconsultancy.in' ? 'admin' : 'client', specialistName: matchedSpecialist ? matchedSpecialist.name : '', expiresAt: Date.now() + 10 * 60_000 });
      return send(res, 200, { ok: true, identifier, devOtp: code, message: 'Verification code generated (local dev OTP shown below).' });
    }

    if (p === '/api/auth/verify-otp' && req.method === 'POST') {
      const body = await readJsonBody(req, 16_000);
      const identifier = String(body.email || body.identifier || '').trim().toLowerCase();
      const otp = String(body.otp || body.code || '').trim();
      const adminPasskey = String(body.passkey || '').trim();
      let role = 'client';
      let specialistName = '';

      if (adminPasskey && ['ARVIX-ADMIN-2026', 'HB-ADMIN-2026', 'VL-ADMIN-2026'].includes(adminPasskey)) {
        role = 'admin';
      } else {
        const entry = otpStore.get(identifier);
        if (!entry || entry.expiresAt < Date.now() || entry.code !== otp) {
          return send(res, 401, { error: 'Invalid or expired verification code.' });
        }
        role = entry.role;
        specialistName = entry.specialistName;
        otpStore.delete(identifier);
      }

      const token = randomBytes(24).toString('hex');
      const session = { token, email: identifier || 'admin@arvixconsultancy.in', role, specialistName, createdAt: new Date().toISOString() };
      sessionStore.set(token, session);
      return send(res, 200, { ok: true, ...session });
    }

    if (p === '/api/auth/session' && req.method === 'GET') {
      const sess = getSessionFromReq(req);
      return send(res, 200, sess ? { authenticated: true, ...sess } : { authenticated: false });
    }

    if (p === '/api/auth/logout' && req.method === 'POST') {
      const sess = getSessionFromReq(req);
      if (sess) sessionStore.delete(sess.token);
      return send(res, 200, { ok: true });
    }

    if (p === '/api/partners' && req.method === 'POST') {
      const body = await readJsonBody(req, 32_000);
      const email = String(body.email || '').trim();
      const name = String(body.name || '').trim();
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return send(res, 400, { error: 'Provide your name and a valid email address.' });
      }
      const partner = {
        id: `ptr_${Date.now().toString(36)}`,
        name: name.slice(0, 120),
        email,
        phone: String(body.phone || '').trim().slice(0, 40),
        partnerType: String(body.partnerType || 'specialist').slice(0, 40),
        pillar: String(body.pillar || '').trim().slice(0, 80),
        city: String(body.city || 'Pune').trim().slice(0, 80),
        gstin: String(body.gstin || '').trim().slice(0, 30),
        experience: String(body.experience || '').trim().slice(0, 200),
        createdAt: new Date().toISOString(),
      };
      await mkdir(dataDir, { recursive: true });
      await appendFile(partnersLogFile, `${JSON.stringify(partner)}\n`, 'utf8');
      return send(res, 201, { ok: true, partnerId: partner.id });
    }

    if (p === '/api/partners' && req.method === 'GET') {
      const sess = getSessionFromReq(req);
      if (!sess || sess.role !== 'admin') return send(res, 403, { error: 'Admin access required.' });
      const raw = await readFile(partnersLogFile, 'utf8').catch(() => '');
      const list = raw.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)).reverse();
      return send(res, 200, { partners: list });
    }

    if (p === '/api/requests' && req.method === 'GET') {
      const sess = getSessionFromReq(req);
      const emailQuery = (url.searchParams.get('email') || '').trim().toLowerCase();
      const orders = await loadOrders();

      if (sess?.role === 'admin') {
        return send(res, 200, { requests: orders.slice().reverse() });
      }
      const targetEmail = sess?.email || emailQuery;
      if (!targetEmail) {
        return send(res, 400, { error: 'Provide an email query or sign in to view your orders.' });
      }
      const filtered = orders.filter((o) => o.email.toLowerCase() === targetEmail).reverse();
      return send(res, 200, { requests: filtered });
    }

    if (p === '/api/requests' && req.method === 'POST') {
      const body = await readJsonBody(req, 128_000);
      const type = body.type;
      const email = typeof body.email === 'string' ? body.email.trim() : '';
      if (!['inquiry', 'booking', 'bundle', 'callback'].includes(type) || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return send(res, 400, { error: 'Provide a valid email and request type.' });
      }

      const catalog = await loadCatalog();
      const subLookup = buildSubserviceLookup(catalog);
      const orders = await loadOrders();

      let normalizedItems = [];
      if (Array.isArray(body.items) && body.items.length > 0) {
        normalizedItems = body.items.map((it) => {
          const matched = it.id ? subLookup.get(it.id) : null;
          return {
            id: it.id || 'custom',
            title: String(it.title || matched?.key || body.tier || body.service || 'Consultancy Service').slice(0, 120),
            service: String(it.service || matched?.serviceTitle || body.service || '').slice(0, 120),
            pillar: it.pillar || matched?.parent || '',
            specialist: String(it.specialist || body.specialist || 'Any Available Specialist').slice(0, 120),
            price: matched ? matched.price : parsePriceNumber(it.price || body.price),
            sla: it.sla || matched?.sla || '48 hrs',
            qty: Math.max(1, Number(it.qty || 1)),
          };
        });
      } else if (type === 'booking') {
        const matched = body.subId ? subLookup.get(body.subId) : null;
        const unitPrice = parsePriceNumber(body.price) || matched?.price || 0;
        normalizedItems = [{
          id: body.subId || 'single-booking',
          title: String(body.tier || matched?.key || body.service || 'Service Request').slice(0, 120),
          service: String(body.service || matched?.serviceTitle || '').slice(0, 120),
          pillar: body.pillar || matched?.parent || '',
          specialist: String(body.specialist || 'Any Available Specialist').slice(0, 120),
          price: unitPrice,
          sla: body.sla || matched?.sla || '48 hrs',
          qty: 1,
        }];
      }

      const pricing = validateAndPrice({
        items: normalizedItems,
        subtotal: body.price,
        couponCode: body.couponCode,
        email,
        existingOrders: orders,
      });

      if (body.couponCode && pricing.couponError) {
        return send(res, 400, { error: pricing.couponError });
      }

      const seq = String(orders.length + 419).padStart(4, '0');
      const record = {
        id: `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        orderNumber: `ARV-2026-${seq}`,
        type,
        email,
        name: typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '',
        phone: typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : '',
        location: typeof body.location === 'string' ? body.location.trim().slice(0, 80) : 'pune',
        service: typeof body.service === 'string' ? body.service.trim().slice(0, 160) : (normalizedItems.map((i) => i.title).join(' + ') || 'General Inquiry'),
        tier: typeof body.tier === 'string' ? body.tier.trim().slice(0, 140) : (normalizedItems[0]?.title || ''),
        specialist: typeof body.specialist === 'string' && body.specialist.trim() ? body.specialist.trim().slice(0, 120) : (normalizedItems[0]?.specialist || 'Rohan Kulkarni (Managing Desk)'),
        specialistId: typeof body.specialistId === 'string' ? body.specialistId.trim().slice(0, 80) : '',
        preferredSlot: typeof body.preferredSlot === 'string' ? body.preferredSlot.trim().slice(0, 80) : '',
        notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 2000) : '',
        checklist: Array.isArray(body.checklist) ? body.checklist.slice(0, 10).map((x) => String(x).slice(0, 160)) : [],
        items: normalizedItems,
        subtotal: pricing.subtotal,
        bundleDiscount: pricing.bundleDiscount,
        couponCode: pricing.couponCode,
        couponDiscount: pricing.couponDiscount,
        taxableAmount: pricing.taxableAmount,
        gstAmount: pricing.gstAmount,
        totalPayable: pricing.totalPayable,
        stageIndex: 1,
        statusLabel: STAGE_LABELS[0],
        paymentStatus: 'pending',
        receiptNumber: '',
        files: [],
        createdAt: new Date().toISOString(),
      };

      orders.push(record);
      await saveOrders(orders);
      await appendFile(requestsLogFile, `${JSON.stringify(record)}\n`, 'utf8');
      return send(res, 201, { ok: true, requestId: record.id, orderNumber: record.orderNumber, record });
    }

    const reqMatch = p.match(/^\/api\/requests\/([^/]+)$/);
    if (reqMatch && req.method === 'GET') {
      const rawLookup = decodeURIComponent(reqMatch[1]).toLowerCase();
      const lookup = ['arv-2026-0418', 'hb-2026-0418', 'vl-2026-0418'].includes(rawLookup) ? 'req_demo_0418' : rawLookup;
      const orders = await loadOrders();
      const found = orders.find((o) => o.id.toLowerCase() === lookup || (o.orderNumber || '').toLowerCase() === lookup);
      if (!found) return send(res, 404, { error: 'Order not found.' });
      return send(res, 200, { request: found });
    }

    if (reqMatch && req.method === 'PATCH') {
      const lookup = decodeURIComponent(reqMatch[1]).toLowerCase();
      const body = await readJsonBody(req, 32_000);
      const orders = await loadOrders();
      const idx = orders.findIndex((o) => o.id.toLowerCase() === lookup || (o.orderNumber || '').toLowerCase() === lookup);
      if (idx === -1) return send(res, 404, { error: 'Order not found.' });

      const target = orders[idx];
      if (body.paymentStatus === 'paid') {
        target.paymentStatus = 'paid';
        target.receiptNumber = target.receiptNumber || `INV-${(target.orderNumber || '0418').split('-').pop()}`;
        if (target.stageIndex < 2) {
          target.stageIndex = 2;
          target.statusLabel = STAGE_LABELS[1];
        }
      }
      if (typeof body.stageIndex === 'number' && body.stageIndex >= 1 && body.stageIndex <= 4) {
        target.stageIndex = body.stageIndex;
        target.statusLabel = STAGE_LABELS[body.stageIndex - 1];
      }
      if (typeof body.specialist === 'string' && body.specialist.trim()) {
        target.specialist = body.specialist.trim().slice(0, 120);
      }
      if (typeof body.advisorNote === 'string') {
        target.advisorNote = body.advisorNote.trim().slice(0, 1000);
      }
      target.updatedAt = new Date().toISOString();
      orders[idx] = target;
      await saveOrders(orders);
      return send(res, 200, { ok: true, request: target });
    }

    const filesUploadMatch = p.match(/^\/api\/requests\/([^/]+)\/files$/);
    if (filesUploadMatch && req.method === 'POST') {
      const lookup = decodeURIComponent(filesUploadMatch[1]).toLowerCase();
      const orders = await loadOrders();
      const idx = orders.findIndex((o) => o.id.toLowerCase() === lookup || (o.orderNumber || '').toLowerCase() === lookup);
      if (idx === -1) return send(res, 404, { error: 'Order not found.' });

      const body = await readJsonBody(req, 7_500_000);
      const safeName = basename(String(body.filename || 'document.bin')).replace(/[^a-zA-Z0-9._-]/g, '_');
      if (!safeName || !body.contentBase64) return send(res, 400, { error: 'Missing filename or file content.' });
      const buf = Buffer.from(String(body.contentBase64), 'base64');
      if (buf.length > 5 * 1024 * 1024) return send(res, 400, { error: 'File exceeds 5 MB limit.' });

      const orderDir = join(uploadsDir, orders[idx].id);
      await mkdir(orderDir, { recursive: true });
      await writeFile(join(orderDir, safeName), buf);

      const fileMeta = { name: safeName, size: buf.length, mimeType: String(body.mimeType || 'application/octet-stream'), uploadedAt: new Date().toISOString() };
      orders[idx].files = (orders[idx].files || []).filter((f) => f.name !== safeName).concat([fileMeta]);
      if (orders[idx].stageIndex < 2) {
        orders[idx].stageIndex = 2;
        orders[idx].statusLabel = STAGE_LABELS[1];
      }
      await saveOrders(orders);
      return send(res, 201, { ok: true, file: fileMeta, request: orders[idx] });
    }

    const fileGetMatch = p.match(/^\/api\/requests\/([^/]+)\/files\/([^/]+)$/);
    if (fileGetMatch && req.method === 'GET') {
      const lookup = decodeURIComponent(fileGetMatch[1]).toLowerCase();
      const safeName = basename(decodeURIComponent(fileGetMatch[2]));
      const orders = await loadOrders();
      const found = orders.find((o) => o.id.toLowerCase() === lookup || (o.orderNumber || '').toLowerCase() === lookup);
      if (!found) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
      const targetPath = resolve(uploadsDir, found.id, safeName);
      if (!targetPath.startsWith(uploadsDir + sep)) return send(res, 403, 'Forbidden', 'text/plain; charset=utf-8');
      const data = await readFile(targetPath).catch(() => null);
      if (!data) return send(res, 404, 'File not found', 'text/plain; charset=utf-8');
      res.writeHead(200, { 'content-type': mime[extname(safeName).toLowerCase()] || 'application/octet-stream' });
      return res.end(data);
    }

    if (p.startsWith('/api/')) return send(res, 404, { error: 'API route not found.' });

    let requested = decodeURIComponent(p);
    if (requested === '/screens') requested = '/index.html';
    if (requested === '/admin') requested = '/admin_portal/code.html';
    if (requested === '/join-us') requested = '/partner_onboarding/code.html';
    if (requested === '/portal') requested = '/client_portal/code.html';

    // Dynamic 8-Service Detail Routes (Desktop & Mobile)
    if (requested.startsWith('/service-detail-mobile/')) {
      const last = requested.split('/').pop().toLowerCase();
      if (!last.endsWith('.html') || LEGACY_DETAIL_SLUG[last]) {
        requested = '/service_detail_mobile_dynamic/code.html';
      }
    } else if (requested.startsWith('/service-detail/')) {
      const last = requested.split('/').pop().toLowerCase();
      if (!last.endsWith('.html') || LEGACY_DETAIL_SLUG[last]) {
        requested = '/service_detail_dynamic/code.html';
      }
    }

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
    return send(res, status, { error: status === 400 ? 'Invalid JSON body.' : (error.message || 'Local server error.') });
  }
});

const port = Number(process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => console.log(`ARVIX local app: http://localhost:${port}`));
