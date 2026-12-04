(function () {
  if (window.VerveApp) return;

  /* Standalone Offline Android WebView API Bridge (only active inside Android APK) */
  if (window.location.hostname === 'appassets.androidplatform.net' && typeof window.fetch === 'function') {
    (function () {
      var origFetch = window.fetch.bind(window);
      var APK_ORDERS = 'arvix_apk_orders_v1';
      var APK_PARTNERS = 'arvix_apk_partners_v1';
      var COUPONS = {
        ARVIX10: { type: 'percent', value: 10, max: 2000, min: 1000, minItems: 1, label: '10% off first booking (up to ₹2,000)' },
        WELCOME10: { type: 'percent', value: 10, max: 2000, min: 1000, minItems: 1, label: '10% off first booking (up to ₹2,000)' },
        BUNDLE15: { type: 'percent', value: 15, max: 4500, min: 10000, minItems: 2, label: '15% off bundles above ₹10,000' },
        ACCOUNTS500: { type: 'flat', value: 500, max: 500, min: 1499, pillars: ['accounts-documentation'], minItems: 1, label: 'Flat ₹500 off Accounts & Documentation' },
        GSTPRO500: { type: 'flat', value: 500, max: 500, min: 1499, pillars: ['accounts-documentation', 'tax-gst-accounting'], minItems: 1, label: 'Flat ₹500 off Accounts & Compliance' },
        KISHOR5: { type: 'percent', value: 5, max: 1500, min: 1000, minItems: 1, label: '5% referral off via Kishor Gaikwad' },
        HARSHAD5: { type: 'percent', value: 5, max: 1500, min: 1000, minItems: 1, label: '5% referral off via Harshad Borse' },
        SAGAR5: { type: 'percent', value: 5, max: 1500, min: 1000, minItems: 1, label: '5% referral off via Sagar Baviskar' },
        PAVAN5: { type: 'percent', value: 5, max: 1500, min: 1000, minItems: 1, label: '5% referral off via Pavan Tungar' },
        AKSHAY5: { type: 'percent', value: 5, max: 1500, min: 1000, minItems: 1, label: '5% referral off via Akshay Pote' },
        AKASH5: { type: 'percent', value: 5, max: 1500, min: 1000, minItems: 1, label: '5% referral off via Akash Gawari' },
        VIKRAM5: { type: 'percent', value: 5, max: 1500, min: 1000, minItems: 1, label: '5% referral off via Vikram Dhongade' },
        AMIT5: { type: 'percent', value: 5, max: 1500, min: 1000, minItems: 1, label: '5% referral off via Amit Chalke' }
      };
      var STAGES = ['Request Logged', 'Assets & Docs Check', 'In Progress / Review', 'Final Delivery'];

      function jsonRes(obj, status) {
        return Promise.resolve(new Response(JSON.stringify(obj), {
          status: status || 200,
          headers: { 'content-type': 'application/json' }
        }));
      }

      function getOrders() {
        try {
          var raw = localStorage.getItem(APK_ORDERS);
          if (raw) return JSON.parse(raw);
        } catch (e) {}
        var seed = [{
          id: 'req_demo_0418', orderNumber: 'ARV-2026-0418', type: 'booking',
          email: 'aarav@northstarstudio.in', name: 'Aarav Mehta', location: 'pune',
          service: 'Accounts & Documentation Support — Monthly GST & Ledger', tier: 'Monthly GST & Ledger',
          specialist: 'Sagar Baviskar', items: [{ id: 'gst-retainer', title: 'Monthly GST & Ledger', service: 'Accounts & Documentation Support', pillar: 'accounts-documentation', price: 3999, qty: 1 }],
          subtotal: 3999, bundleDiscount: 0, couponCode: '', couponDiscount: 0, taxableAmount: 3999, gstAmount: 720, totalPayable: 4719,
          stageIndex: 2, statusLabel: STAGES[1], paymentStatus: 'pending', receiptNumber: '',
          files: [{ name: 'northstar-gst-checklist.pdf', demo: true }], createdAt: new Date().toISOString()
        }];
        try { localStorage.setItem(APK_ORDERS, JSON.stringify(seed)); } catch (e) {}
        return seed;
      }

      function saveOrders(list) {
        try { localStorage.setItem(APK_ORDERS, JSON.stringify(list)); } catch (e) {}
      }

      function priceItems(items, rawPrice, code) {
        var list = Array.isArray(items) ? items : [];
        var sub = list.length ? list.reduce(function (s, i) { return s + (Number(String(i.price || 0).replace(/[^\d]/g, '')) || 0) * (Number(i.qty || 1)); }, 0) : (Number(String(rawPrice || 0).replace(/[^\d]/g, '')) || 0);
        var pillars = {};
        list.forEach(function (i) { if (i.pillar) pillars[i.pillar] = true; });
        var bRate = list.length >= 3 && Object.keys(pillars).length >= 2 ? 0.10 : (list.length >= 2 ? 0.05 : 0);
        var bDisc = Math.round(sub * bRate);
        var afterB = Math.max(0, sub - bDisc);
        var c = String(code || '').trim().toUpperCase();
        var rule = c ? COUPONS[c] : null;
        var err = '';
        var cDisc = 0;
        if (c) {
          if (!rule) err = 'Coupon "' + c + '" is not recognized.';
          else if (sub < rule.min) err = 'Minimum order ₹' + rule.min + ' required.';
          else if (rule.minItems > 1 && list.length < rule.minItems) err = 'Applies to bundles with ' + rule.minItems + '+ services.';
          else if (rule.pillars && list.length && !list.some(function (i) { return rule.pillars.indexOf(i.pillar) !== -1; })) err = 'Applies only to Accounts & Documentation plans.';
          else cDisc = Math.min(afterB, rule.max, rule.type === 'flat' ? rule.value : Math.round(afterB * rule.value / 100));
        }
        var taxBase = Math.max(0, afterB - cDisc);
        var gst = Math.round(taxBase * 0.18);
        return { subtotal: sub, bundleRate: bRate, bundleDiscount: bDisc, couponCode: rule && !err ? c : '', couponLabel: rule ? rule.label : '', couponDiscount: cDisc, couponError: err, taxableAmount: taxBase, gstAmount: gst, totalPayable: taxBase + gst };
      }

      window.fetch = function (input, init) {
        var u = new URL(typeof input === 'string' ? input : input.url, window.location.origin);
        var path = u.pathname;
        if (!path.startsWith('/api/')) return origFetch(input, init);
        var method = ((init && init.method) || 'GET').toUpperCase();
        var body = {};
        try { body = init && init.body ? JSON.parse(init.body) : {}; } catch (e) {}

        if (path === '/api/health') return jsonRes({ status: 'ok', service: 'arvix-consultancy-android' });
        if (path === '/api/catalog') return origFetch('/data/catalog.json');
        if (path === '/api/coupons/validate' && method === 'POST') {
          var p = priceItems(body.items, body.subtotal, body.code || body.couponCode);
          if (p.couponError) return jsonRes({ valid: false, error: p.couponError }, 400);
          return jsonRes(Object.assign({ valid: true }, p));
        }
        if (path === '/api/auth/request-otp') return jsonRes({ ok: true, identifier: body.email, devOtp: '482910' });
        if (path === '/api/auth/verify-otp') {
          var isAdmin = body.passkey === 'ARVIX-ADMIN-2026' || body.passkey === 'HB-ADMIN-2026' || body.passkey === 'VL-ADMIN-2026';
          return jsonRes({ ok: true, token: 'apk_local_token', email: body.email || 'admin@arvixconsultancy.in', role: isAdmin ? 'admin' : 'client' });
        }
        if (path === '/api/auth/logout') return jsonRes({ ok: true });
        if (path === '/api/partners' && method === 'POST') {
          var pts = JSON.parse(localStorage.getItem(APK_PARTNERS) || '[]');
          var pt = Object.assign({ id: 'ptr_' + Date.now().toString(36) }, body);
          pts.push(pt);
          localStorage.setItem(APK_PARTNERS, JSON.stringify(pts));
          return jsonRes({ ok: true, partnerId: pt.id }, 201);
        }
        if (path === '/api/partners' && method === 'GET') return jsonRes({ partners: JSON.parse(localStorage.getItem(APK_PARTNERS) || '[]').reverse() });

        if (path === '/api/requests' && method === 'GET') {
          var qEmail = (u.searchParams.get('email') || '').toLowerCase();
          var all = getOrders().slice().reverse();
          return jsonRes({ requests: qEmail ? all.filter(function (o) { return (o.email || '').toLowerCase() === qEmail; }) : all });
        }
        if (path === '/api/requests' && method === 'POST') {
          var orders = getOrders();
          var items = Array.isArray(body.items) && body.items.length ? body.items : [{ id: body.subId || 'svc', title: body.tier || body.service || 'Service', pillar: body.pillar || '', price: body.price || 0, qty: 1 }];
          var pr = priceItems(items, body.price, body.couponCode);
          if (body.couponCode && pr.couponError) return jsonRes({ error: pr.couponError }, 400);
          var seq = String(orders.length + 419).padStart(4, '0');
          var rec = {
            id: 'req_' + Date.now().toString(36), orderNumber: 'ARV-2026-' + seq,
            type: body.type || 'booking', email: body.email || '', name: body.name || '',
            service: body.service || items.map(function (i) { return i.title; }).join(' + '),
            tier: body.tier || items[0].title, specialist: body.specialist || 'Any Available Specialist',
            notes: body.notes || '', items: items, subtotal: pr.subtotal, bundleDiscount: pr.bundleDiscount,
            couponCode: pr.couponCode, couponDiscount: pr.couponDiscount, taxableAmount: pr.taxableAmount,
            gstAmount: pr.gstAmount, totalPayable: pr.totalPayable, stageIndex: 1, statusLabel: STAGES[0],
            paymentStatus: 'pending', receiptNumber: '', files: [], createdAt: new Date().toISOString()
          };
          orders.push(rec);
          saveOrders(orders);
          return jsonRes({ ok: true, requestId: rec.id, orderNumber: rec.orderNumber, record: rec }, 201);
        }
        var mFile = path.match(/^\/api\/requests\/([^/]+)\/files$/);
        if (mFile && method === 'POST') {
          var list = getOrders();
          var lk = decodeURIComponent(mFile[1]).toLowerCase();
          var idx = list.findIndex(function (o) { return o.id.toLowerCase() === lk || (o.orderNumber || '').toLowerCase() === lk; });
          if (idx === -1) return jsonRes({ error: 'Order not found' }, 404);
          list[idx].files = (list[idx].files || []).concat([{ name: body.filename || 'document.pdf', demo: true }]);
          saveOrders(list);
          return jsonRes({ ok: true, request: list[idx] }, 201);
        }
        var mId = path.match(/^\/api\/requests\/([^/]+)$/);
        if (mId) {
          var ords = getOrders();
          var rawLk = decodeURIComponent(mId[1]).toLowerCase();
          var idLk = (rawLk === 'arv-2026-0418' || rawLk === 'hb-2026-0418' || rawLk === 'vl-2026-0418') ? 'req_demo_0418' : rawLk;
          var pos = ords.findIndex(function (o) { return o.id.toLowerCase() === idLk || (o.orderNumber || '').toLowerCase() === idLk; });
          if (pos === -1) return jsonRes({ error: 'Order not found' }, 404);
          if (method === 'PATCH') {
            if (body.paymentStatus === 'paid') {
              ords[pos].paymentStatus = 'paid';
              ords[pos].receiptNumber = 'INV-' + (ords[pos].orderNumber || '0418').split('-').pop();
            }
            if (body.stageIndex >= 1 && body.stageIndex <= 4) {
              ords[pos].stageIndex = body.stageIndex;
              ords[pos].statusLabel = STAGES[body.stageIndex - 1];
            }
            saveOrders(ords);
          }
          return jsonRes({ ok: true, request: ords[pos] });
        }
        return origFetch(input, init);
      };
    })();
  }

  var STORAGE_BUNDLE = 'vl_bundle_v1';
  var STORAGE_THEME = 'vl_theme_v1';
  var STORAGE_LOC = 'vl_location_v1';
  var STORAGE_SESSION = 'vl_session_v1';
  var catalogPromise = null;
  var deferredInstallPrompt = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatINR(num) {
    return '₹' + Math.round(Number(num || 0)).toLocaleString('en-IN');
  }

  function isMobilePath() {
    var p = window.location.pathname.toLowerCase();
    return p.indexOf('mobile') !== -1;
  }

  function getOrderPageUrl(id) {
    var base = isMobilePath() ? '/orders-mobile/OrderTrackingMobile.html' : '/orders/OrderTrackingPage.html';
    return id ? base + '?id=' + encodeURIComponent(id) : base;
  }

  function getCatalog() {
    if (!catalogPromise) {
      catalogPromise = fetch('/api/catalog')
        .then(function (r) { if (!r.ok) throw new Error('Catalog load failed'); return r.json(); })
        .catch(function () { return { services: [], specialists: [], locations: [], spotlights: [], promises: [], faqs: [], promoHints: [] }; });
    }
    return catalogPromise;
  }

  /* ---------------- Theme ---------------- */
  function applyTheme(theme) {
    var isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try { localStorage.setItem(STORAGE_THEME, isDark ? 'dark' : 'light'); } catch (e) {}
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      var icon = btn.querySelector('[data-theme-icon]');
      var label = btn.querySelector('[data-theme-label]');
      if (icon) icon.textContent = isDark ? 'light_mode' : 'dark_mode';
      if (label) label.textContent = isDark ? 'Light' : 'Dark';
      btn.setAttribute('aria-pressed', String(isDark));
    });
  }

  function initTheme() {
    var saved = 'light';
    try { saved = localStorage.getItem(STORAGE_THEME) || 'light'; } catch (e) {}
    applyTheme(saved);
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-theme-toggle]');
      if (!btn) return;
      var next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  /* ---------------- Location / Hub ---------------- */
  function getLocation() {
    try { return localStorage.getItem(STORAGE_LOC) || 'pune'; } catch (e) { return 'pune'; }
  }

  function setLocation(loc) {
    try { localStorage.setItem(STORAGE_LOC, loc); } catch (e) {}
    document.querySelectorAll('[data-location-select]').forEach(function (sel) { sel.value = loc; });
    window.dispatchEvent(new CustomEvent('vl:locationchange', { detail: { location: loc } }));
  }

  /* ---------------- Session / Auth ---------------- */
  function getSession() {
    try { return JSON.parse(localStorage.getItem(STORAGE_SESSION) || 'null'); } catch (e) { return null; }
  }

  function setSession(sess) {
    try {
      if (sess) localStorage.setItem(STORAGE_SESSION, JSON.stringify(sess));
      else localStorage.removeItem(STORAGE_SESSION);
    } catch (e) {}
    refreshAuthButtons();
    window.dispatchEvent(new CustomEvent('vl:authchange', { detail: sess }));
  }

  function refreshAuthButtons() {
    var sess = getSession();
    document.querySelectorAll('[data-auth-open]').forEach(function (btn) {
      var textEl = btn.querySelector('[data-auth-label]') || btn;
      textEl.textContent = sess ? (sess.role === 'admin' ? 'Admin' : sess.email.split('@')[0]) : 'Sign In';
    });
  }

  /* ---------------- Toast ---------------- */
  function toast(message, variant) {
    var wrap = document.getElementById('vl-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'vl-toast-wrap';
      wrap.className = 'fixed bottom-20 md:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none';
      document.body.appendChild(wrap);
    }
    var item = document.createElement('div');
    var tone = variant === 'error'
      ? 'bg-light-error text-light-on-error border-light-error'
      : 'bg-light-inverse-surface text-light-inverse-on-surface border-light-outline-variant';
    item.className = 'pointer-events-auto border rounded-md px-4 py-2.5 shadow-lg text-body-sm font-body flex items-center gap-2 ' + tone;
    item.innerHTML = '<span class="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">' + (variant === 'error' ? 'error' : 'check_circle') + '</span><span>' + escapeHtml(message) + '</span>';
    wrap.appendChild(item);
    setTimeout(function () { item.remove(); }, 3800);
  }

  /* ---------------- Bundle Cart ---------------- */
  function getBundle() {
    try { return JSON.parse(localStorage.getItem(STORAGE_BUNDLE) || '[]'); } catch (e) { return []; }
  }

  function saveBundle(items) {
    try { localStorage.setItem(STORAGE_BUNDLE, JSON.stringify(items)); } catch (e) {}
    refreshBundleBadges(true);
    window.dispatchEvent(new CustomEvent('vl:bundlechange', { detail: { items: items } }));
  }

  function refreshBundleBadges(shouldPop) {
    var items = getBundle();
    var count = items.reduce(function (s, i) { return s + Number(i.qty || 1); }, 0);
    document.querySelectorAll('[data-bundle-count]').forEach(function (el) {
      el.textContent = String(count);
      el.classList.toggle('hidden', count === 0);
      if (shouldPop && count > 0) {
        el.classList.remove('vl-pop');
        void el.offsetWidth;
        el.classList.add('vl-pop');
      }
    });
  }

  function computeLocalPricing(items, couponResult) {
    var subtotal = items.reduce(function (s, i) { return s + Number(i.price || 0) * Number(i.qty || 1); }, 0);
    var pillars = {};
    items.forEach(function (i) { if (i.pillar) pillars[i.pillar] = true; });
    var bundleRate = 0;
    if (items.length >= 3 && Object.keys(pillars).length >= 2) bundleRate = 0.10;
    else if (items.length >= 2) bundleRate = 0.05;
    var bundleDiscount = Math.round(subtotal * bundleRate);
    var afterBundle = Math.max(0, subtotal - bundleDiscount);
    var couponDiscount = couponResult && couponResult.valid ? Math.min(afterBundle, Number(couponResult.couponDiscount || 0)) : 0;
    var taxableAmount = Math.max(0, afterBundle - couponDiscount);
    var gstAmount = Math.round(taxableAmount * 0.18);
    return {
      subtotal: subtotal,
      bundleRate: bundleRate,
      bundleDiscount: bundleDiscount,
      couponCode: couponResult && couponResult.valid ? couponResult.couponCode : '',
      couponDiscount: couponDiscount,
      taxableAmount: taxableAmount,
      gstAmount: gstAmount,
      totalPayable: taxableAmount + gstAmount
    };
  }

  function addToBundle(item, openDrawer) {
    var items = getBundle();
    var existing = items.find(function (x) { return x.id === item.id; });
    if (existing) {
      existing.qty = Number(existing.qty || 1) + 1;
      if (item.specialist) existing.specialist = item.specialist;
    } else {
      items.push({
        id: item.id,
        title: item.title,
        service: item.service || '',
        pillar: item.pillar || '',
        price: Number(item.price || 0),
        sla: item.sla || '48 hrs',
        specialist: item.specialist || 'Any Available Specialist',
        qty: 1
      });
    }
    saveBundle(items);
    toast(item.title + ' added to Service Bundle');
    if (openDrawer) openBundleDrawer();
  }

  var activeDrawerCoupon = null;

  function ensureBundleDrawer() {
    if (document.getElementById('vl-bundle-drawer')) return;
    var wrap = document.createElement('div');
    wrap.id = 'vl-bundle-drawer';
    wrap.className = 'fixed inset-0 z-50 hidden';
    wrap.innerHTML =
      '<div data-bundle-close class="absolute inset-0 bg-black/45"></div>' +
      '<aside aria-label="Service Bundle Cart" class="absolute right-0 top-0 bottom-0 w-full max-w-md bg-light-surface-container-lowest border-l border-light-outline-variant flex flex-col shadow-2xl">' +
        '<div class="p-4 border-b border-light-outline-variant flex items-center justify-between gap-2">' +
          '<div><h2 class="font-title text-title-lg text-light-on-surface">Service Bundle Cart</h2>' +
          '<p class="font-body text-body-sm text-light-on-surface-variant">Save 5% on 2 services, 10% across 3+ pillars</p></div>' +
          '<button type="button" data-bundle-close class="p-1.5 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"><span class="material-symbols-outlined">close</span></button>' +
        '</div>' +
        '<div id="vl-bundle-body" class="flex-1 overflow-y-auto p-4 flex flex-col gap-3"></div>' +
        '<div id="vl-bundle-footer" class="p-4 border-t border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3"></div>' +
      '</aside>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) {
      if (e.target.closest('[data-bundle-close]')) closeBundleDrawer();
    });
  }

  function renderBundleDrawer() {
    ensureBundleDrawer();
    var body = document.getElementById('vl-bundle-body');
    var footer = document.getElementById('vl-bundle-footer');
    var items = getBundle();

    if (items.length === 0) {
      body.innerHTML =
        '<div class="text-center py-12 flex flex-col items-center gap-3">' +
          '<span class="material-symbols-outlined text-display-lg text-light-outline">shopping_bag</span>' +
          '<p class="font-title text-title-md text-light-on-surface">Your Service Bundle is empty</p>' +
          '<p class="font-body text-body-sm text-light-on-surface-variant max-w-xs">Click <strong>+ Bundle</strong> on any service or sub-service to combine Digital Marketing, Tax/GST, Material Trading, or Project Engineering with automatic discounts.</p>' +
        '</div>';
      footer.innerHTML = '<button type="button" data-bundle-close class="w-full py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg">Browse Services</button>';
      return;
    }

    body.innerHTML = items.map(function (it, idx) {
      return '<div class="border border-light-outline-variant bg-light-surface-container-low rounded-md p-3 flex flex-col gap-2">' +
        '<div class="flex items-start justify-between gap-2">' +
          '<div><div class="font-title text-title-md text-light-on-surface">' + escapeHtml(it.title) + '</div>' +
          '<div class="font-label text-label-sm text-light-on-surface-variant">' + escapeHtml(it.service || it.pillar) + ' • ' + escapeHtml(it.sla) + '</div></div>' +
          '<button type="button" data-bundle-remove="' + idx + '" class="text-light-on-surface-variant hover:text-light-error" aria-label="Remove item"><span class="material-symbols-outlined text-title-md">delete</span></button>' +
        '</div>' +
        '<div class="flex items-center justify-between gap-2 text-body-sm">' +
          '<span class="font-label text-label-sm text-light-secondary">Specialist: ' + escapeHtml(it.specialist) + '</span>' +
          '<div class="flex items-center gap-2">' +
            '<button type="button" data-bundle-qty="-1" data-idx="' + idx + '" class="w-6 h-6 rounded border border-light-outline-variant bg-light-surface-container-lowest font-mono">-</button>' +
            '<span class="font-mono tabular-nums">' + Number(it.qty || 1) + '</span>' +
            '<button type="button" data-bundle-qty="1" data-idx="' + idx + '" class="w-6 h-6 rounded border border-light-outline-variant bg-light-surface-container-lowest font-mono">+</button>' +
            '<span class="font-mono font-semibold text-light-on-surface tabular-nums ml-1">' + formatINR(it.price * (it.qty || 1)) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    var pricing = computeLocalPricing(items, activeDrawerCoupon);
    var sess = getSession();
    footer.innerHTML =
      '<div class="flex gap-2">' +
        '<input id="vl-drawer-coupon" type="text" value="' + escapeHtml(pricing.couponCode || '') + '" placeholder="Promo code (e.g. BUNDLE15)" class="flex-1 px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm uppercase">' +
        '<button type="button" id="vl-drawer-apply-coupon" class="px-3.5 py-2 rounded border border-light-primary text-light-primary font-label text-label-sm hover:bg-light-surface-container">Apply</button>' +
      '</div>' +
      '<div id="vl-drawer-coupon-msg" class="text-label-sm font-label ' + (activeDrawerCoupon && activeDrawerCoupon.valid ? 'text-light-secondary' : 'hidden text-light-error') + '">' +
        (activeDrawerCoupon && activeDrawerCoupon.valid ? 'Applied ' + escapeHtml(activeDrawerCoupon.couponCode) + ' (' + formatINR(pricing.couponDiscount) + ' off)' : '') +
      '</div>' +
      '<dl class="text-body-sm flex flex-col gap-1 border-t border-light-outline-variant pt-2">' +
        '<div class="flex justify-between"><dt>Subtotal</dt><dd class="font-mono tabular-nums">' + formatINR(pricing.subtotal) + '</dd></div>' +
        (pricing.bundleDiscount > 0 ? '<div class="flex justify-between text-light-secondary"><dt>Bundle Discount (' + Math.round(pricing.bundleRate * 100) + '%)</dt><dd class="font-mono tabular-nums">-' + formatINR(pricing.bundleDiscount) + '</dd></div>' : '') +
        (pricing.couponDiscount > 0 ? '<div class="flex justify-between text-light-secondary"><dt>Coupon (' + escapeHtml(pricing.couponCode) + ')</dt><dd class="font-mono tabular-nums">-' + formatINR(pricing.couponDiscount) + '</dd></div>' : '') +
        '<div class="flex justify-between"><dt>GST (18%)</dt><dd class="font-mono tabular-nums">' + formatINR(pricing.gstAmount) + '</dd></div>' +
        '<div class="flex justify-between font-title text-title-md text-light-primary pt-1 border-t border-light-outline-variant"><dt>Total Payable</dt><dd class="font-mono tabular-nums">' + formatINR(pricing.totalPayable) + '</dd></div>' +
      '</dl>' +
      '<form id="vl-bundle-checkout-form" class="flex flex-col gap-2">' +
        '<input id="vl-bundle-name" type="text" required placeholder="Full name" value="' + escapeHtml(sess ? sess.email.split('@')[0] : '') + '" class="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm">' +
        '<input id="vl-bundle-email" type="email" required placeholder="Work email" value="' + escapeHtml(sess ? sess.email : '') + '" class="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm">' +
        '<textarea id="vl-bundle-notes" rows="2" placeholder="Scope, company, or compliance notes..." class="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm"></textarea>' +
        '<div id="vl-bundle-status" class="hidden rounded p-2 bg-light-secondary-container text-body-sm flex items-center justify-between gap-2"></div>' +
        '<button type="submit" class="w-full py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">Confirm Bundle Order</button>' +
      '</form>';

    body.querySelectorAll('[data-bundle-remove]').forEach(function (b) {
      b.addEventListener('click', function () {
        var list = getBundle();
        list.splice(Number(b.getAttribute('data-bundle-remove')), 1);
        activeDrawerCoupon = null;
        saveBundle(list);
        renderBundleDrawer();
      });
    });

    body.querySelectorAll('[data-bundle-qty]').forEach(function (b) {
      b.addEventListener('click', function () {
        var list = getBundle();
        var i = Number(b.getAttribute('data-idx'));
        var delta = Number(b.getAttribute('data-bundle-qty'));
        list[i].qty = Math.max(1, Number(list[i].qty || 1) + delta);
        saveBundle(list);
        renderBundleDrawer();
      });
    });

    var applyBtn = document.getElementById('vl-drawer-apply-coupon');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var code = document.getElementById('vl-drawer-coupon').value.trim();
        var email = document.getElementById('vl-bundle-email').value.trim();
        var msg = document.getElementById('vl-drawer-coupon-msg');
        fetch('/api/coupons/validate', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ code: code, items: getBundle(), email: email })
        }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
          .then(function (res) {
            if (!res.ok) {
              activeDrawerCoupon = null;
              msg.textContent = res.d.error || 'Invalid coupon';
              msg.className = 'text-label-sm font-label text-light-error';
            } else {
              activeDrawerCoupon = res.d;
              renderBundleDrawer();
              toast('Coupon ' + res.d.couponCode + ' applied!');
            }
          });
      });
    }

    var form = document.getElementById('vl-bundle-checkout-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var statusEl = document.getElementById('vl-bundle-status');
        var btn = form.querySelector('button[type="submit"]');
        var currentItems = getBundle();
        btn.disabled = true;
        fetch('/api/requests', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            type: 'bundle',
            name: document.getElementById('vl-bundle-name').value.trim(),
            email: document.getElementById('vl-bundle-email').value.trim(),
            notes: document.getElementById('vl-bundle-notes').value.trim(),
            location: getLocation(),
            items: currentItems,
            couponCode: activeDrawerCoupon && activeDrawerCoupon.valid ? activeDrawerCoupon.couponCode : ''
          })
        }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error); return d; }); })
          .then(function (data) {
            activeDrawerCoupon = null;
            saveBundle([]);
            statusEl.className = 'rounded p-2.5 bg-light-secondary-container text-light-on-secondary-container text-body-sm flex items-center justify-between gap-2';
            statusEl.innerHTML = '<span>Order <strong>' + escapeHtml(data.orderNumber) + '</strong> logged!</span>' +
              '<a href="' + getOrderPageUrl(data.requestId) + '" class="font-label text-label-sm underline shrink-0">Track Order →</a>';
            toast('Bundle order ' + data.orderNumber + ' created!');
          })
          .catch(function (err) {
            statusEl.className = 'rounded p-2 bg-light-error-container text-light-on-error-container text-body-sm';
            statusEl.textContent = err.message || 'Could not submit bundle order.';
            toast(err.message || 'Bundle checkout failed', 'error');
          })
          .finally(function () { btn.disabled = false; });
      });
    }
  }

  function openBundleDrawer() {
    renderBundleDrawer();
    document.getElementById('vl-bundle-drawer').classList.remove('hidden');
  }

  function closeBundleDrawer() {
    var d = document.getElementById('vl-bundle-drawer');
    if (d) d.classList.add('hidden');
  }

  /* ---------------- Auth OTP Modal ---------------- */
  function openAuthModal() {
    var existing = document.getElementById('vl-auth-modal');
    if (existing) existing.remove();
    var sess = getSession();
    var modal = document.createElement('div');
    modal.id = 'vl-auth-modal';
    modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50';
    if (sess) {
      modal.innerHTML =
        '<div class="w-full max-w-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4 shadow-xl">' +
          '<div class="flex items-center justify-between"><h2 class="font-title text-title-lg text-light-on-surface">Signed In</h2>' +
          '<button type="button" data-auth-close class="text-light-on-surface-variant"><span class="material-symbols-outlined">close</span></button></div>' +
          '<p class="font-body text-body-md text-light-on-surface-variant">Account: <strong>' + escapeHtml(sess.email) + '</strong> (' + escapeHtml(sess.role) + ')</p>' +
          '<div class="flex flex-col gap-2">' +
            '<a href="/portal" class="w-full text-center py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg">Open Client Portal</a>' +
            (sess.role === 'admin' ? '<a href="/admin" class="w-full text-center py-2.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg">Open Advisor Admin</a>' : '') +
            '<button type="button" id="vl-auth-logout" class="w-full py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md">Sign Out</button>' +
          '</div>' +
        '</div>';
    } else {
      modal.innerHTML =
        '<div class="w-full max-w-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4 shadow-xl">' +
          '<div class="flex items-center justify-between"><h2 class="font-title text-title-lg text-light-on-surface">Sign In / Client Portal</h2>' +
          '<button type="button" data-auth-close class="text-light-on-surface-variant"><span class="material-symbols-outlined">close</span></button></div>' +
          '<p class="font-body text-body-sm text-light-on-surface-variant">Access your bookings, uploaded documents, and GST invoices via passwordless OTP.</p>' +
          '<form id="vl-auth-form" class="flex flex-col gap-3">' +
            '<input id="vl-auth-email" type="email" required placeholder="you@company.in" class="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-body-md">' +
            '<div id="vl-auth-otp-box" class="hidden flex-col gap-2">' +
              '<div id="vl-auth-dev-hint" class="text-label-sm font-mono bg-light-secondary-container text-light-secondary px-2.5 py-1.5 rounded"></div>' +
              '<input id="vl-auth-otp" type="text" placeholder="Enter 6-digit OTP" class="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low font-mono">' +
            '</div>' +
            '<button type="submit" id="vl-auth-submit" class="w-full py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg">Send Verification Code</button>' +
          '</form>' +
          '<div class="pt-2 border-t border-light-outline-variant flex items-center justify-between text-label-sm">' +
            '<a href="/admin" class="text-light-primary hover:underline">Advisor / Admin Login →</a>' +
            '<a href="/join-us" class="text-light-secondary hover:underline">Join as Specialist</a>' +
          '</div>' +
        '</div>';
    }
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('[data-auth-close]')) modal.remove();
    });
    var logoutBtn = document.getElementById('vl-auth-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        var s = getSession();
        fetch('/api/auth/logout', { method: 'POST', headers: s ? { Authorization: 'Bearer ' + s.token } : {} }).finally(function () {
          setSession(null);
          modal.remove();
          toast('Signed out');
        });
      });
    }
    var authForm = document.getElementById('vl-auth-form');
    if (authForm) {
      var step = 'request';
      authForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var email = document.getElementById('vl-auth-email').value.trim();
        if (step === 'request') {
          fetch('/api/auth/request-otp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email }) })
            .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error); return d; }); })
            .then(function (d) {
              step = 'verify';
              document.getElementById('vl-auth-otp-box').classList.remove('hidden');
              document.getElementById('vl-auth-otp-box').classList.add('flex');
              document.getElementById('vl-auth-dev-hint').textContent = 'Local Dev OTP: ' + d.devOtp;
              document.getElementById('vl-auth-otp').value = d.devOtp;
              document.getElementById('vl-auth-submit').textContent = 'Verify & Sign In';
            })
            .catch(function (err) { toast(err.message || 'Could not send OTP', 'error'); });
        } else {
          var otp = document.getElementById('vl-auth-otp').value.trim();
          fetch('/api/auth/verify-otp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email, otp: otp }) })
            .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error); return d; }); })
            .then(function (sess) {
              setSession(sess);
              modal.remove();
              toast('Signed in as ' + sess.email);
            })
            .catch(function (err) { toast(err.message || 'Invalid OTP', 'error'); });
        }
      });
    }
  }

  /* ---------------- Detail Page Helper ---------------- */
  function initDetailPage(cfg) {
    var params = new URLSearchParams(window.location.search);
    var preSub = params.get('sub') || cfg.defaultSubId || '';
    var preSpec = params.get('specialist') || '';
    var preCoupon = params.get('coupon') || '';

    var tierBtns = document.querySelectorAll('[data-tier-btn]');
    var sumTier = document.getElementById('summary-tier');
    var sumPrice = document.getElementById('summary-price');
    var sumSla = document.getElementById('summary-sla');
    var specSelect = document.getElementById('detail-specialist-select');
    var couponInput = document.getElementById('detail-coupon-input');
    var couponApplyBtn = document.getElementById('detail-coupon-apply');
    var couponMsg = document.getElementById('detail-coupon-msg');
    var discountRow = document.getElementById('summary-discount-row');
    var discountVal = document.getElementById('summary-discount');
    var gstVal = document.getElementById('summary-gst');
    var totalVal = document.getElementById('summary-total');
    var addBundleBtn = document.getElementById('detail-add-bundle');
    var appliedCoupon = null;

    function currentBasePrice() {
      var raw = sumPrice ? sumPrice.textContent : '0';
      return Number(String(raw).replace(/[^\d]/g, '')) || 0;
    }

    function updateSummaryTotals() {
      var base = currentBasePrice();
      var item = [{ id: preSub || cfg.defaultSubId || 'service', title: sumTier ? sumTier.textContent : cfg.serviceName, pillar: cfg.pillar, price: base, qty: 1 }];
      var p = computeLocalPricing(item, appliedCoupon);
      if (discountRow && discountVal) {
        discountRow.classList.toggle('hidden', p.couponDiscount <= 0);
        discountRow.classList.toggle('flex', p.couponDiscount > 0);
        discountVal.textContent = '-' + formatINR(p.couponDiscount);
      }
      if (gstVal) gstVal.textContent = formatINR(p.gstAmount);
      if (totalVal) totalVal.textContent = formatINR(p.totalPayable);
    }

    tierBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tierBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('border-2', active);
          b.classList.toggle('border-light-primary', active && cfg.accent !== 'secondary');
          b.classList.toggle('border-light-secondary', active && cfg.accent === 'secondary');
          b.classList.toggle('bg-light-surface-container-low', active);
          b.classList.toggle('border', !active);
          b.classList.toggle('border-light-outline-variant', !active);
          b.classList.toggle('bg-light-surface-container-lowest', !active);
        });
        if (sumTier) sumTier.textContent = btn.getAttribute('data-tier-name');
        if (sumPrice) sumPrice.textContent = btn.getAttribute('data-tier-price');
        if (sumSla) sumSla.textContent = btn.getAttribute('data-tier-sla');
        if (btn.getAttribute('data-sub-id')) preSub = btn.getAttribute('data-sub-id');
        updateSummaryTotals();
      });
    });

    getCatalog().then(function (cat) {
      if (specSelect && cat.specialists) {
        var matching = cat.specialists.filter(function (s) { return s.pillar === cfg.pillar; });
        var others = cat.specialists.filter(function (s) { return s.pillar !== cfg.pillar; });
        var opts = '<option value="Any Available Specialist">Any Available Specialist (Fastest SLA)</option>';
        matching.concat(others).forEach(function (s) {
          var label = s.name + ' — ' + s.position;
          opts += '<option value="' + escapeHtml(s.name) + '" data-spec-id="' + escapeHtml(s.id) + '">' + escapeHtml(label) + '</option>';
        });
        specSelect.innerHTML = opts;
        if (preSpec) {
          var matchedSpec = cat.specialists.find(function (s) { return s.id === preSpec; });
          if (matchedSpec) specSelect.value = matchedSpec.name;
        }
      }
      if (preSub) {
        var matchBtn = Array.prototype.slice.call(tierBtns).find(function (b) { return b.getAttribute('data-sub-id') === preSub; });
        if (matchBtn) matchBtn.click();
      }
    });

    function runCouponCheck(codeStr) {
      if (!codeStr) return;
      var form = document.getElementById('detail-booking-form');
      var emailEl = form ? form.querySelector('input[type="email"]') : null;
      fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          code: codeStr,
          email: emailEl ? emailEl.value.trim() : '',
          items: [{ id: preSub || cfg.defaultSubId, title: sumTier ? sumTier.textContent : cfg.serviceName, pillar: cfg.pillar, price: currentBasePrice(), qty: 1 }]
        })
      }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok) {
            appliedCoupon = null;
            if (couponMsg) { couponMsg.textContent = res.d.error; couponMsg.className = 'font-label text-label-sm text-light-error'; }
          } else {
            appliedCoupon = res.d;
            if (couponMsg) { couponMsg.textContent = 'Applied ' + res.d.couponCode + ': ' + res.d.couponLabel; couponMsg.className = 'font-label text-label-sm text-light-secondary'; }
            toast('Coupon ' + res.d.couponCode + ' applied!');
          }
          updateSummaryTotals();
        });
    }

    if (couponApplyBtn && couponInput) {
      couponApplyBtn.addEventListener('click', function () { runCouponCheck(couponInput.value.trim()); });
      if (preCoupon) { couponInput.value = preCoupon; setTimeout(function () { runCouponCheck(preCoupon); }, 200); }
    }

    if (addBundleBtn) {
      addBundleBtn.addEventListener('click', function () {
        addToBundle({
          id: preSub || cfg.defaultSubId || (sumTier ? sumTier.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'item'),
          title: sumTier ? sumTier.textContent : cfg.serviceName,
          service: cfg.serviceName,
          pillar: cfg.pillar,
          price: currentBasePrice(),
          sla: sumSla ? sumSla.textContent : '48 hrs',
          specialist: specSelect ? specSelect.value : 'Any Available Specialist'
        }, true);
      });
    }

    updateSummaryTotals();

    var form = document.getElementById('detail-booking-form');
    var status = document.getElementById('detail-status');
    if (form && status) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var button = form.querySelector('button[type="submit"]');
        var emailEl = form.querySelector('input[type="email"]');
        var notesEl = form.querySelector('textarea');
        var checkedChecklist = Array.prototype.slice.call(document.querySelectorAll('input[type="checkbox"]:checked'))
          .map(function (c) { var sp = c.parentElement ? c.parentElement.querySelector('span') : null; return sp ? sp.textContent.trim() : ''; })
          .filter(Boolean);
        var specOpt = specSelect && specSelect.selectedOptions ? specSelect.selectedOptions[0] : null;

        if (button) button.disabled = true;
        fetch('/api/requests', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            type: 'booking',
            service: cfg.serviceName,
            pillar: cfg.pillar,
            subId: preSub || cfg.defaultSubId || '',
            email: emailEl ? emailEl.value.trim() : '',
            notes: notesEl ? notesEl.value.trim() : '',
            checklist: checkedChecklist,
            specialist: specSelect ? specSelect.value : 'Any Available Specialist',
            specialistId: specOpt ? (specOpt.getAttribute('data-spec-id') || '') : '',
            location: getLocation(),
            tier: sumTier ? sumTier.textContent : '',
            price: sumPrice ? sumPrice.textContent : '',
            sla: sumSla ? sumSla.textContent : '48 hrs',
            couponCode: appliedCoupon && appliedCoupon.valid ? appliedCoupon.couponCode : ''
          })
        }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error); return d; }); })
          .then(function (data) {
            status.className = 'bg-light-secondary-container rounded p-gutter-sm flex items-center justify-between gap-gutter-sm';
            status.innerHTML =
              '<span class="font-body text-body-sm text-light-on-secondary-container">Order <strong>' + escapeHtml(data.orderNumber) + '</strong> confirmed!</span>' +
              '<a href="' + getOrderPageUrl(data.requestId) + '" class="font-label text-label-sm text-light-secondary hover:underline shrink-0">Track Order →</a>';
            appliedCoupon = null;
            if (couponInput) couponInput.value = '';
            form.reset();
            toast('Booking ' + data.orderNumber + ' logged!');
          })
          .catch(function (err) {
            status.className = 'bg-light-error-container rounded p-gutter-sm text-body-sm text-light-on-error-container';
            status.textContent = err.message || 'Could not submit your booking. Please check your email.';
            toast(err.message || 'Booking error', 'error');
          })
          .finally(function () { if (button) button.disabled = false; });
      });
    }
  }

  /* ---------------- Global Init ---------------- */
  function initScrollAndCountup() {
    var stickyHeader = document.querySelector('header.sticky');
    if (stickyHeader) {
      var onScroll = function () { stickyHeader.classList.toggle('is-scrolled', window.scrollY > 12); };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var revealEls = document.querySelectorAll('[data-reveal]');
    if (!reduced && 'IntersectionObserver' in window && revealEls.length > 0) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (ent) {
          if (ent.isIntersecting) {
            ent.target.classList.add('is-revealed');
            io.unobserve(ent.target);
          }
        });
      }, { threshold: 0.08 });
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
    }

    document.querySelectorAll('[data-countup]').forEach(function (el) {
      var target = Number(el.getAttribute('data-countup') || 0);
      var suffix = el.getAttribute('data-suffix') || '';
      var prefix = el.getAttribute('data-prefix') || '';
      var decimals = (el.getAttribute('data-countup') || '').indexOf('.') !== -1 ? 1 : 0;
      if (reduced || !target) { el.textContent = prefix + target.toFixed(decimals) + suffix; return; }
      var start = performance.now();
      var duration = 650;
      function tick(now) {
        var progress = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    refreshBundleBadges(false);
    refreshAuthButtons();
    initScrollAndCountup();

    var loc = getLocation();
    document.querySelectorAll('[data-location-select]').forEach(function (sel) {
      sel.value = loc;
      sel.addEventListener('change', function () { setLocation(sel.value); toast('Hub switched to ' + sel.options[sel.selectedIndex].text); });
    });

    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-bundle-open]')) {
        e.preventDefault();
        openBundleDrawer();
      } else if (e.target.closest('[data-auth-open]')) {
        e.preventDefault();
        openAuthModal();
      } else if (e.target.closest('[data-pwa-install]')) {
        e.preventDefault();
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          deferredInstallPrompt = null;
        } else {
          toast('To install as an app, use your browser menu → "Add to Home screen" or "Install app".');
        }
      }
    });
  });

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  /* ---------------- Order Tracking Helper ---------------- */
  function initOrderTracking() {
    var params = new URLSearchParams(window.location.search);
    var lookupInput = document.getElementById('order-lookup-input');
    var lookupBtn = document.getElementById('order-lookup-btn');
    var uploadInput = document.getElementById('asset-upload-input');
    var payBtn = document.getElementById('pay-confirm-btn');
    var printBtn = document.getElementById('print-invoice-btn');
    var currentOrder = null;

    function renderOrder(rec) {
      currentOrder = rec;
      var numEl = document.getElementById('order-number-badge');
      var pillEl = document.getElementById('order-status-pill');
      var headingEl = document.getElementById('order-heading');
      var metaEl = document.getElementById('order-meta');
      var itemsList = document.getElementById('order-items-list');
      var filesList = document.getElementById('uploaded-files-list');
      var subEl = document.getElementById('inv-subtotal');
      var discRow = document.getElementById('inv-discount-row');
      var discEl = document.getElementById('inv-discount');
      var gstEl = document.getElementById('inv-gst');
      var totalEl = document.getElementById('inv-total');
      var payStatus = document.getElementById('payment-status');

      if (numEl) numEl.textContent = 'Order #' + (rec.orderNumber || rec.id);
      if (pillEl) pillEl.textContent = rec.statusLabel || 'Request Logged';
      if (headingEl) headingEl.textContent = rec.tier || rec.service || 'Service Request';
      if (metaEl) metaEl.textContent = (rec.service || 'Consultancy') + ' • Specialist: ' + (rec.specialist || 'ARVIX Advisory Desk') + ' • ' + rec.email;

      if (itemsList) {
        var lineItems = rec.items && rec.items.length ? rec.items : [{ title: rec.tier || rec.service, specialist: rec.specialist, price: rec.subtotal || 0, qty: 1 }];
        itemsList.innerHTML = lineItems.map(function (it) {
          return '<div class="flex justify-between gap-2 text-body-sm"><span>' + escapeHtml(it.title) + (it.qty > 1 ? ' ×' + it.qty : '') + '</span><span class="font-mono">' + formatINR((it.price || 0) * (it.qty || 1)) + '</span></div>';
        }).join('');
      }

      var totalDisc = Number(rec.bundleDiscount || 0) + Number(rec.couponDiscount || 0);
      if (subEl) subEl.textContent = formatINR(rec.subtotal || 0);
      if (discRow && discEl) {
        discRow.classList.toggle('hidden', totalDisc <= 0);
        discRow.classList.toggle('flex', totalDisc > 0);
        discEl.textContent = '-' + formatINR(totalDisc);
      }
      if (gstEl) gstEl.textContent = formatINR(rec.gstAmount || 0);
      if (totalEl) totalEl.textContent = formatINR(rec.totalPayable || 0);

      document.querySelectorAll('[data-stage-step]').forEach(function (li) {
        var idx = Number(li.getAttribute('data-stage-step'));
        var dot = li.querySelector('[data-stage-dot]');
        if (!dot) return;
        if (idx <= (rec.stageIndex || 1)) {
          dot.className = 'inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-secondary text-light-on-secondary shrink-0';
        } else {
          dot.className = 'inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant shrink-0';
        }
      });

      if (filesList) {
        var files = rec.files || [];
        filesList.innerHTML = files.length === 0
          ? '<li class="text-body-sm text-light-on-surface-variant p-2">No documents uploaded yet.</li>'
          : files.map(function (f) {
            var dl = f.demo ? '' : '<a href="/api/requests/' + encodeURIComponent(rec.id) + '/files/' + encodeURIComponent(f.name) + '" target="_blank" class="text-light-primary hover:underline text-label-sm">Download</a>';
            return '<li class="flex items-center justify-between gap-2 p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant">' +
              '<span class="font-body text-body-sm text-light-on-surface truncate">' + escapeHtml(f.name) + '</span>' +
              '<div class="flex items-center gap-2 shrink-0">' + dl + '<span class="font-label text-label-sm text-light-secondary">Ready</span></div>' +
            '</li>';
          }).join('');
      }

      if (payBtn && payStatus) {
        if (rec.paymentStatus === 'paid') {
          payStatus.textContent = 'Payment confirmed • Receipt #' + (rec.receiptNumber || 'INV') + ' issued.';
          payStatus.classList.remove('hidden');
          payBtn.disabled = true;
          payBtn.classList.add('opacity-70', 'cursor-not-allowed');
          payBtn.querySelector('span').textContent = 'Paid • Receipt #' + (rec.receiptNumber || 'INV');
        } else {
          payStatus.classList.add('hidden');
          payBtn.disabled = false;
          payBtn.classList.remove('opacity-70', 'cursor-not-allowed');
          payBtn.querySelector('span').textContent = 'Pay ' + formatINR(rec.totalPayable || 0) + ' & Confirm';
        }
      }
    }

    function loadOrder(idOrNum) {
      var target = idOrNum || 'ARV-2026-0418';
      fetch('/api/requests/' + encodeURIComponent(target))
        .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error); return d; }); })
        .then(function (d) { renderOrder(d.request); })
        .catch(function (err) { toast(err.message || 'Order not found', 'error'); });
    }

    if (lookupBtn && lookupInput) {
      lookupBtn.addEventListener('click', function () {
        if (lookupInput.value.trim()) loadOrder(lookupInput.value.trim());
      });
    }

    if (uploadInput) {
      uploadInput.addEventListener('change', function () {
        if (!currentOrder) return;
        Array.prototype.slice.call(uploadInput.files || []).forEach(function (file) {
          var reader = new FileReader();
          reader.onload = function () {
            var base64 = String(reader.result || '').split(',')[1] || '';
            fetch('/api/requests/' + encodeURIComponent(currentOrder.id) + '/files', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ filename: file.name, mimeType: file.type, contentBase64: base64 })
            }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error); return d; }); })
              .then(function (d) { renderOrder(d.request); toast('Uploaded ' + file.name); })
              .catch(function (err) { toast(err.message || 'Upload failed', 'error'); });
          };
          reader.readAsDataURL(file);
        });
      });
    }

    if (payBtn) {
      payBtn.addEventListener('click', function () {
        if (!currentOrder) return;
        fetch('/api/requests/' + encodeURIComponent(currentOrder.id), {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ paymentStatus: 'paid' })
        }).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error); return d; }); })
          .then(function (d) { renderOrder(d.request); toast('Payment confirmed & GST invoice issued!'); });
      });
    }

    if (printBtn) {
      printBtn.addEventListener('click', function () { window.print(); });
    }

    loadOrder(params.get('id') || 'ARV-2026-0418');
  }

  window.VerveApp = {
    getCatalog: getCatalog,
    getBundle: getBundle,
    addToBundle: addToBundle,
    openBundleDrawer: openBundleDrawer,
    closeBundleDrawer: closeBundleDrawer,
    getLocation: getLocation,
    setLocation: setLocation,
    getSession: getSession,
    setSession: setSession,
    getOrderPageUrl: getOrderPageUrl,
    formatINR: formatINR,
    escapeHtml: escapeHtml,
    toast: toast,
    initDetailPage: initDetailPage,
    initOrderTracking: initOrderTracking
  };
})();
