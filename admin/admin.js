/* Admin panel: permissions, analytics, businesses, properties, reviews, messages, guests and plans. */
(function () {
  'use strict';

  var sb = window.WD_SB;
  var $ = function (id) { return document.getElementById(id); };
  var gate = $('admGate');
  var panel = $('admPanel');
  var user = null;
  var isStaff = false;
  var loaded = false;
  var profiles = {};
  var bookingsCache = [];
  var plansCache = [];
  var editMode = '';
  var editTarget = '';

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function can(key) {
    return !!(window.WD_can && window.WD_can(perms, key));
  }

  var perms = [];

  function say(text, isError) {
    var el = $('admMsg');
    el.textContent = text;
    el.classList.toggle('error', !!isError);
  }

  function showGate(text) {
    gate.hidden = false;
    panel.hidden = true;
    $('admGateText').textContent = text;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    return String(iso).slice(0, 10);
  }

  /* ---------- Header menu ---------- */

  var menuBtn = $('menuBtn');
  var mainNav = $('mainNav');
  if (menuBtn && mainNav) menuBtn.addEventListener('click', function () {
    var open = mainNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  /* ---------- Tabs ---------- */

  function showTab(name) {
    document.querySelectorAll('.adm-tab').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-tab') === name);
    });
    document.querySelectorAll('.adm-tabpanel').forEach(function (p) {
      p.hidden = p.id !== 'tab-' + name || p.hasAttribute('data-locked');
    });
  }

  document.querySelectorAll('.adm-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.hidden) return;
      showTab(btn.getAttribute('data-tab'));
    });
  });

  function applyPermissions() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.adm-tab'));
    tabs.forEach(function (t) {
      var perm = t.getAttribute('data-perm');
      t.hidden = !!perm && !can(perm);
    });
    document.querySelectorAll('.adm-tabpanel').forEach(function (p) {
      var perm = p.getAttribute('data-perm');
      if (perm && !can(perm)) p.setAttribute('data-locked', '');
      else p.removeAttribute('data-locked');
    });
    var first = tabs.filter(function (t) { return !t.hidden; })[0];
    if (first) {
      showTab(first.getAttribute('data-tab'));
    } else {
      panel.hidden = true;
      showGate('This account has no admin permissions yet. Ask the developer to give permissions in the developer panel.');
    }
  }

  /* ---------- Analytics ---------- */

  function bars(el, labels, values) {
    var max = Math.max.apply(null, values.concat([1]));
    el.innerHTML = labels.map(function (label, i) {
      var v = values[i] || 0;
      var h = v ? Math.max(8, Math.round(v / max * 108)) : 2;
      return '<div class="adm-barcol">' +
        '<span class="adm-barval">' + v + '</span>' +
        '<span class="adm-barfill' + (v ? '' : ' zero') + '" style="height:' + h + 'px"></span>' +
        '<span class="adm-barlabel">' + escapeHtml(label) + '</span>' +
      '</div>';
    }).join('');
  }

  function statusList(el, map) {
    var keys = Object.keys(map);
    if (!keys.length) { el.innerHTML = '<p class="adm-note">No data yet.</p>'; return; }
    var total = keys.reduce(function (s, k) { return s + map[k]; }, 0) || 1;
    el.innerHTML = keys.map(function (k) {
      var c = map[k];
      var pct = Math.round(c / total * 100);
      return '<div class="adm-st"><span class="adm-st-label">' + escapeHtml(k) + '</span>' +
        '<span class="adm-st-track"><i style="width:' + pct + '%"></i></span>' +
        '<span class="adm-st-num">' + c + '</span></div>';
    }).join('');
  }

  async function loadAnalytics() {
    var cards = $('anCards');
    if (!cards) return;
    cards.innerHTML = '<p class="adm-note">Loading analytics\u2026</p>';
    var results = await Promise.all([
      sb.from('profiles').select('id, role, created_at'),
      sb.from('vendors').select('slug, category, is_active'),
      sb.from('venues').select('slug, is_active'),
      sb.from('bookings').select('id, status, created_at'),
      sb.from('enquiries').select('id, status'),
      sb.from('reviews').select('id, status'),
      sb.from('messages').select('id'),
      sb.from('vendor_views').select('id'),
      sb.from('vendor_subscriptions').select('status')
    ]);
    var pr = results[0].data || [];
    var vn = results[1].data || [];
    var ve = results[2].data || [];
    var bk = results[3].data || [];
    var en = results[4].data || [];
    var rv = results[5].data || [];
    var ms = results[6].data || [];
    var vw = results[7].data || [];
    var su = results[8].data || [];

    var activeVendors = vn.filter(function (v) { return v.is_active; }).length;
    var pendingReviews = rv.filter(function (r) { return r.status === 'pending'; }).length;
    var activePlans = su.filter(function (s) { return s.status === 'active'; }).length;
    var guests = pr.filter(function (p) { return p.role === 'guest'; }).length;
    var vendorsUsers = pr.filter(function (p) { return p.role === 'vendor'; }).length;

    var cardData = [
      ['Total users', pr.length, guests + ' guests · ' + vendorsUsers + ' vendor accounts'],
      ['Businesses', vn.length, activeVendors + ' visible on site'],
      ['Properties', ve.length, ve.filter(function (v) { return v.is_active; }).length + ' visible on site'],
      ['Bookings', bk.length, 'All time'],
      ['Enquiries', en.length, 'Quote requests'],
      ['Reviews', rv.length, pendingReviews + ' waiting for approval'],
      ['Messages', ms.length, 'Guest and business messages'],
      ['Profile views', vw.length, 'All vendor and venue views'],
      ['Active plans', activePlans, su.length + ' plan records']
    ];
    cards.innerHTML = cardData.map(function (c) {
      return '<article class="adm-card adm-stat"><span>' + escapeHtml(c[0]) + '</span>' +
        '<strong>' + escapeHtml(c[1]) + '</strong><small>' + escapeHtml(c[2]) + '</small></article>';
    }).join('');

    /* New users per week for 8 weeks */
    var buckets = [], labels = [];
    for (var i = 7; i >= 0; i--) {
      var s = new Date(); s.setHours(0, 0, 0, 0);
      s.setDate(s.getDate() - (i * 7 + 6));
      var e = new Date(s); e.setDate(s.getDate() + 7);
      buckets.push({ start: s.getTime(), end: e.getTime(), n: 0 });
      labels.push(s.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
    }
    pr.forEach(function (p) {
      var t = new Date(p.created_at).getTime();
      if (isNaN(t)) return;
      buckets.forEach(function (b) { if (t >= b.start && t < b.end) b.n++; });
    });
    bars($('anUsersChart'), labels, buckets.map(function (b) { return b.n; }));

    var bs = {};
    bk.forEach(function (b) { bs[b.status || 'pending'] = (bs[b.status || 'pending'] || 0) + 1; });
    statusList($('anBookStatus'), bs);

    var es = {};
    en.forEach(function (e) { es[e.status || 'new'] = (es[e.status || 'new'] || 0) + 1; });
    statusList($('anEnqStatus'), es);

    var cats = {};
    vn.forEach(function (v) { var c = v.category || 'Other'; cats[c] = (cats[c] || 0) + 1; });
    statusList($('anVendorCats'), cats);
  }

  /* ---------- Businesses (vendors) ---------- */

  async function loadVendors() {
    var box = $('vendorsTable');
    var res = await sb.from('vendors').select('*').order('sort');
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load vendors.</p>'; return; }
    if (!res.data.length) { box.innerHTML = '<p class="adm-note">No vendors yet.</p>'; return; }
    box.innerHTML = '<table class="adm-table"><thead><tr>' +
      '<th>Name</th><th>Category</th><th>City</th><th>Price</th><th>Rating</th><th>Verified</th><th>Status</th><th>Actions</th>' +
      '</tr></thead><tbody>' +
      res.data.map(function (v) {
        return '<tr>' +
          '<td><strong>' + escapeHtml(v.name) + '</strong><br><small>' + escapeHtml(v.slug) + '</small></td>' +
          '<td>' + escapeHtml(v.category) + '</td>' +
          '<td>' + escapeHtml(v.city) + '</td>' +
          '<td>' + escapeHtml(v.price) + (v.unit ? ' ' + escapeHtml(v.unit) : '') + '</td>' +
          '<td>' + escapeHtml(v.rating) + ' (' + escapeHtml(v.reviews) + ')</td>' +
          '<td>' + (v.verified ? 'Yes' : 'No') + '</td>' +
          '<td><span class="adm-badge ' + (v.is_active ? 'ok' : 'off') + '">' + (v.is_active ? 'Visible' : (v.owner_id ? 'Pending review' : 'Hidden')) + '</span></td>' +
          '<td class="adm-actions">' +
            (can('vendors_edit') ? '<button type="button" class="adm-btn" data-vendor-edit="' + escapeHtml(v.slug) + '">Edit</button>' : '') +
            (can('vendors_edit') ? '<button type="button" class="adm-btn" data-vendor-toggle="' + escapeHtml(v.slug) + '" data-next="' + (!v.is_active) + '">' + (v.is_active ? 'Hide' : 'Show') + '</button>' : '') +
            (can('vendors_delete') ? '<button type="button" class="adm-btn danger" data-vendor-delete="' + escapeHtml(v.slug) + '">Delete</button>' : '') +
          '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- Properties (venues) ---------- */

  async function loadVenues() {
    var box = $('venuesTable');
    var res = await sb.from('venues').select('*').order('sort');
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load venues.</p>'; return; }
    if (!res.data.length) { box.innerHTML = '<p class="adm-note">No venues yet.</p>'; return; }
    box.innerHTML = '<table class="adm-table"><thead><tr>' +
      '<th>Name</th><th>Type</th><th>City</th><th>Per plate</th><th>Capacity</th><th>Status</th><th>Actions</th>' +
      '</tr></thead><tbody>' +
      res.data.map(function (row) {
        var d = row.data || {};
        return '<tr>' +
          '<td><strong>' + escapeHtml(d.name || row.slug) + '</strong><br><small>' + escapeHtml(row.slug) + '</small></td>' +
          '<td>' + escapeHtml(d.type || '') + '</td>' +
          '<td>' + escapeHtml(d.city || '') + '</td>' +
          '<td>' + escapeHtml(d.plate || '') + '</td>' +
          '<td>' + escapeHtml(d.capacity || '') + '</td>' +
          '<td><span class="adm-badge ' + (row.is_active ? 'ok' : 'off') + '">' + (row.is_active ? 'Visible' : 'Hidden') + '</span></td>' +
          '<td class="adm-actions">' +
            (can('venues_edit') ? '<button type="button" class="adm-btn" data-venue-edit="' + escapeHtml(row.slug) + '">Edit</button>' : '') +
            (can('venues_edit') ? '<button type="button" class="adm-btn" data-venue-toggle="' + escapeHtml(row.slug) + '" data-next="' + (!row.is_active) + '">' + (row.is_active ? 'Hide' : 'Show') + '</button>' : '') +
            (can('venues_delete') ? '<button type="button" class="adm-btn danger" data-venue-delete="' + escapeHtml(row.slug) + '">Delete</button>' : '') +
          '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- Reviews ---------- */

  async function loadReviews() {
    var box = $('reviewsTable');
    var res = await sb.from('reviews').select('*').order('created_at', { ascending: false });
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load reviews. Run supabase/upgrade-9.sql first.</p>'; return; }
    if (!res.data.length) { box.innerHTML = '<p class="adm-note">No reviews yet.</p>'; return; }
    box.innerHTML = '<table class="adm-table"><thead><tr>' +
      '<th>Guest</th><th>For</th><th>Rating</th><th>Review</th><th>Status</th><th>Date</th><th>Actions</th>' +
      '</tr></thead><tbody>' +
      res.data.map(function (r) {
        var opts = ['pending', 'approved', 'rejected'].map(function (s) {
          return '<option value="' + s + '"' + (r.status === s ? ' selected' : '') + '>' + s + '</option>';
        }).join('');
        return '<tr>' +
          '<td><strong>' + escapeHtml(r.author_name || 'Guest') + '</strong></td>' +
          '<td>' + escapeHtml(r.vendor_name || r.vendor_slug || '—') + '</td>' +
          '<td>' + (r.rating ? escapeHtml(r.rating) + ' / 5' : '—') + '</td>' +
          '<td class="adm-review-body">' + escapeHtml(r.body || '') + '</td>' +
          '<td>' + (can('reviews_edit')
            ? '<select class="adm-select" data-review-status="' + escapeHtml(r.id) + '">' + opts + '</select>'
            : '<span class="adm-badge ' + (r.status === 'approved' ? 'ok' : 'off') + '">' + escapeHtml(r.status) + '</span>') + '</td>' +
          '<td>' + escapeHtml(fmtDate(r.created_at)) + '</td>' +
          '<td class="adm-actions">' +
            (can('reviews_edit') ? '<button type="button" class="adm-btn" data-review-save="' + escapeHtml(r.id) + '">Save</button>' : '') +
            (can('reviews_edit') ? '<button type="button" class="adm-btn" data-review-edit="' + escapeHtml(r.id) + '" data-body="' + escapeHtml(r.body || '') + '">Edit text</button>' : '') +
            (can('reviews_edit') ? '<button type="button" class="adm-btn danger" data-review-delete="' + escapeHtml(r.id) + '">Delete</button>' : '') +
          '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- Guests ---------- */

  async function loadGuests() {
    var box = $('guestsTable');
    var res = await sb.from('profiles').select('*').order('created_at', { ascending: false });
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load guests.</p>'; return; }
    profiles = {};
    res.data.forEach(function (p) { profiles[p.id] = p; });
    if (!res.data.length) { box.innerHTML = '<p class="adm-note">No guest profiles yet.</p>'; return; }
    box.innerHTML = '<table class="adm-table"><thead><tr>' +
      '<th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Wedding date</th><th>Role</th><th>Joined</th>' +
      '</tr></thead><tbody>' +
      res.data.map(function (p) {
        return '<tr>' +
          '<td><strong>' + escapeHtml(p.full_name || '—') + '</strong>' + (p.partner_name ? '<br><small>with ' + escapeHtml(p.partner_name) + '</small>' : '') + '</td>' +
          '<td>' + escapeHtml(p.email || '') + '</td>' +
          '<td>' + escapeHtml(p.phone || '') + '</td>' +
          '<td>' + escapeHtml(p.city || '') + '</td>' +
          '<td>' + escapeHtml(p.wedding_date || '') + '</td>' +
          '<td>' + escapeHtml(p.role || 'guest') + '</td>' +
          '<td>' + escapeHtml(fmtDate(p.created_at)) + '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- Vendor plans ---------- */

  async function loadPlans() {
    var box = $('plansTable');
    var msg = $('plansMsg');
    if (msg) msg.classList.remove('error');
    var res = await sb.from('vendor_subscriptions').select('*').order('updated_at', { ascending: false });
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load plans. Run supabase/upgrade-all.sql first.</p>'; return; }
    if (!res.data.length) { box.innerHTML = '<p class="adm-note">No vendor plans yet.</p>'; return; }
    var planRes = await sb.from('plans').select('*');
    plansCache = planRes.data || [];
    var plans = {};
    plansCache.forEach(function (p) { plans[p.code] = p; });
    var venRes = await sb.from('vendors').select('slug, name');
    var names = {};
    (venRes.data || []).forEach(function (v) { names[v.slug] = v.name; });
    box.innerHTML = '<table class="adm-table"><thead><tr>' +
      '<th>Business</th><th>Plan</th><th>Price</th><th>Status</th><th>Started</th><th>Renews</th><th>Actions</th>' +
      '</tr></thead><tbody>' +
      res.data.map(function (s) {
        var p = plans[s.plan] || { name: s.plan, price: 0 };
        var act = can('plans_manage')
          ? '<button type="button" class="adm-btn" data-sub-activate="' + escapeHtml(s.vendor_slug) + '">Activate</button>' +
            (s.status === 'active' ? ' <button type="button" class="adm-btn" data-sub-cancel="' + escapeHtml(s.vendor_slug) + '">Cancel</button>' : '')
          : '<small>View only</small>';
        return '<tr>' +
          '<td><strong>' + escapeHtml(names[s.vendor_slug] || s.vendor_slug) + '</strong><br><small>' + escapeHtml(s.vendor_slug) + '</small></td>' +
          '<td>' + escapeHtml(p.name) + '</td>' +
          '<td>' + escapeHtml(p.price) + '</td>' +
          '<td><span class="adm-badge ' + (s.status === 'active' ? 'ok' : 'off') + '">' + escapeHtml(s.status) + '</span></td>' +
          '<td>' + escapeHtml(fmtDate(s.started_at)) + '</td>' +
          '<td>' + escapeHtml(fmtDate(s.renews_at)) + '</td>' +
          '<td class="adm-actions">' + act + '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- Messages ---------- */

  async function loadMessages() {
    var box = $('messagesPanel');
    var convRes = await sb.from('conversations').select('*').order('updated_at', { ascending: false });
    if (convRes.error) { box.innerHTML = '<p class="adm-note">Could not load messages.</p>'; return; }
    if (!convRes.data.length) { box.innerHTML = '<p class="adm-note">No messages yet.</p>'; return; }
    var msgRes = await sb.from('messages').select('*').order('created_at');
    var all = msgRes.data || [];
    var byConv = {};
    all.forEach(function (m) { (byConv[m.conversation_id] = byConv[m.conversation_id] || []).push(m); });
    var canReply = can('messages_reply');

    box.innerHTML = convRes.data.map(function (c) {
      var p = profiles[c.user_id] || {};
      var who = [p.full_name || 'Guest', p.phone, p.email].filter(Boolean).join(' \u00b7 ');
      var thread = (byConv[c.id] || []).map(function (m) {
        return '<div class="adm-msg-row ' + (m.sender === 'business' ? 'business' : 'guest') + '">' +
          '<p>' + escapeHtml(m.body) + '</p>' +
          '<small>' + (m.sender === 'business' ? 'Business' : 'Guest') + ' \u00b7 ' + escapeHtml((m.created_at || '').slice(0, 16).replace('T', ' ')) + '</small>' +
        '</div>';
      }).join('') || '<p class="adm-note">No messages in this chat.</p>';
      return '<article class="adm-thread" data-conv="' + escapeHtml(c.id) + '">' +
        '<header><strong>' + escapeHtml(c.vendor_name || c.vendor_slug) + '</strong><span>' + escapeHtml(who) + '</span></header>' +
        '<div class="adm-thread-log">' + thread + '</div>' +
        (canReply ? '<form class="adm-reply" data-reply="' + escapeHtml(c.id) + '">' +
          '<label class="sr-only" for="reply-' + escapeHtml(c.id) + '">Reply as ' + escapeHtml(c.vendor_name || 'business') + '</label>' +
          '<input id="reply-' + escapeHtml(c.id) + '" type="text" maxlength="2000" placeholder="Write a reply as ' + escapeHtml(c.vendor_name || 'the business') + '" required />' +
          '<button class="btn btn-maroon" type="submit">Send reply</button>' +
        '</form>' : '') +
      '</article>';
    }).join('');
  }

  /* ---------- Edit dialog (vendors and venues) ---------- */

  var VENDOR_FIELDS = [
    { k: 'name', l: 'Name', t: 'text' },
    { k: 'category', l: 'Category', t: 'text' },
    { k: 'city', l: 'City', t: 'text' },
    { k: 'loc', l: 'Area / locality', t: 'text' },
    { k: 'price', l: 'Starting price', t: 'number' },
    { k: 'unit', l: 'Price unit', t: 'text' },
    { k: 'rating', l: 'Rating (0 to 5)', t: 'number', step: '0.1' },
    { k: 'reviews', l: 'Review count', t: 'number' },
    { k: 'capacity', l: 'Guest capacity', t: 'number' },
    { k: 'rooms', l: 'Rooms', t: 'number' },
    { k: 'phone', l: 'Phone', t: 'text' },
    { k: 'email', l: 'Email', t: 'text' },
    { k: 'established_year', l: 'Year started', t: 'number' },
    { k: 'sort', l: 'Sort order', t: 'number' },
    { k: 'verified', l: 'Verified', t: 'checkbox' },
    { k: 'is_active', l: 'Visible on site', t: 'checkbox' },
    { k: 'about', l: 'About', t: 'textarea' },
    { k: 'property_options', l: 'Property options (comma separated)', t: 'textarea' }
  ];

  var VENUE_FIELDS = [
    { k: 'name', l: 'Name', t: 'text' },
    { k: 'type', l: 'Type', t: 'text' },
    { k: 'city', l: 'City', t: 'text' },
    { k: 'state', l: 'State', t: 'text' },
    { k: 'locality', l: 'Locality', t: 'text' },
    { k: 'price', l: 'Starting price', t: 'number' },
    { k: 'priceUnit', l: 'Price unit', t: 'text' },
    { k: 'plate', l: 'Per plate', t: 'number' },
    { k: 'capacity', l: 'Guest capacity', t: 'number' },
    { k: 'indoor', l: 'Indoor capacity', t: 'number' },
    { k: 'outdoor', l: 'Outdoor capacity', t: 'number' },
    { k: 'rooms', l: 'Rooms', t: 'number' },
    { k: 'rating', l: 'Rating (0 to 5)', t: 'number', step: '0.1' },
    { k: 'reviews', l: 'Review count', t: 'number' },
    { k: 'about', l: 'About', t: 'textarea' }
  ];

  function fieldHtml(f, value) {
    var id = 'ed-' + f.k;
    if (f.t === 'checkbox') {
      return '<label class="adm-f adm-f-check" for="' + id + '"><input id="' + id + '" type="checkbox" data-field="' + f.k + '"' + (value ? ' checked' : '') + ' /><span>' + escapeHtml(f.l) + '</span></label>';
    }
    if (f.t === 'textarea') {
      return '<label class="adm-f adm-f-wide" for="' + id + '"><span>' + escapeHtml(f.l) + '</span><textarea id="' + id + '" rows="3" data-field="' + f.k + '" data-type="text">' + escapeHtml(value == null ? '' : value) + '</textarea></label>';
    }
    return '<label class="adm-f" for="' + id + '"><span>' + escapeHtml(f.l) + '</span><input id="' + id + '" type="' + (f.t || 'text') + '"' + (f.step ? ' step="' + f.step + '"' : '') + ' data-field="' + f.k + '" data-type="' + (f.t === 'number' ? 'number' : 'text') + '" value="' + escapeHtml(value == null ? '' : value) + '" /></label>';
  }

  function openEditDialog(mode, title, fields, values) {
    editMode = mode;
    $('admEditTitle').textContent = title;
    $('admEditBody').innerHTML = '<div class="adm-form-grid">' + fields.map(function (f) {
      return fieldHtml(f, values[f.k]);
    }).join('') + '</div>';
    $('admEditMsg').textContent = '';
    $('admEditMsg').classList.remove('error');
    var dlg = $('admEdit');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function closeEditDialog() {
    var dlg = $('admEdit');
    if (dlg.close && dlg.open) dlg.close(); else dlg.removeAttribute('open');
  }

  if ($('admEditClose')) $('admEditClose').addEventListener('click', closeEditDialog);
  if ($('admEditCancel')) $('admEditCancel').addEventListener('click', closeEditDialog);
  if ($('admEdit')) $('admEdit').addEventListener('click', function (e) { if (e.target === $('admEdit')) closeEditDialog(); });

  function readEditValues() {
    var out = {};
    document.querySelectorAll('#admEditBody [data-field]').forEach(function (el) {
      var k = el.getAttribute('data-field');
      if (el.type === 'checkbox') { out[k] = el.checked; return; }
      if (el.getAttribute('data-type') === 'number') {
        out[k] = el.value === '' ? null : Number(el.value);
      } else {
        out[k] = el.value;
      }
    });
    return out;
  }

  async function saveVendorEdit(slug) {
    var vals = readEditValues();
    if (vals.property_options != null) {
      vals.property_options = String(vals.property_options).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    if (vals.rating != null) vals.rating = Math.max(0, Math.min(5, vals.rating));
    var res = await sb.from('vendors').update(vals).eq('slug', slug);
    if (res.error) { var m = $('admEditMsg'); m.textContent = res.error.message || 'Could not save the business.'; m.classList.add('error'); return; }
    closeEditDialog();
    say('Business saved.');
    loadVendors();
  }

  async function saveVenueEdit(slug) {
    var vals = readEditValues();
    var getRes = await sb.from('venues').select('data').eq('slug', slug).maybeSingle();
    if (getRes.error) { var m = $('admEditMsg'); m.textContent = 'Could not read the property.'; m.classList.add('error'); return; }
    var data = Object.assign({}, getRes.data && getRes.data.data ? getRes.data.data : {}, vals);
    var res = await sb.from('venues').update({ data: data }).eq('slug', slug);
    if (res.error) { m = $('admEditMsg'); m.textContent = res.error.message || 'Could not save the property.'; m.classList.add('error'); return; }
    closeEditDialog();
    say('Property saved.');
    loadVenues();
  }

  $('admEditForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var btn = $('admEditSave');
    btn.disabled = true;
    var msg = $('admEditMsg');
    msg.classList.remove('error');
    msg.textContent = 'Saving\u2026';
    if (editMode === 'vendor') await saveVendorEdit(editTarget);
    else if (editMode === 'venue') await saveVenueEdit(editTarget);
    btn.disabled = false;
  });

  async function openVendorEdit(slug) {
    var res = await sb.from('vendors').select('*').eq('slug', slug).maybeSingle();
    if (res.error || !res.data) return say('Could not load the business.', true);
    editTarget = slug;
    var vals = Object.assign({}, res.data);
    vals.property_options = Array.isArray(vals.property_options) ? vals.property_options.join(', ') : '';
    openEditDialog('vendor', 'Edit business: ' + res.data.name, VENDOR_FIELDS, vals);
  }

  async function openVenueEdit(slug) {
    var res = await sb.from('venues').select('*').eq('slug', slug).maybeSingle();
    if (res.error || !res.data) return say('Could not load the property.', true);
    editTarget = slug;
    openEditDialog('venue', 'Edit property: ' + ((res.data.data && res.data.data.name) || slug), VENUE_FIELDS, res.data.data || {});
  }

  /* ---------- Actions ---------- */

  $('admPanel').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    var val;
    if ((val = btn.getAttribute('data-vendor-edit'))) {
      openVendorEdit(val);
    } else if ((val = btn.getAttribute('data-vendor-toggle'))) {
      var next = btn.getAttribute('data-next') === 'true';
      var r = await sb.from('vendors').update({ is_active: next }).eq('slug', val);
      if (r.error) return say('Could not update the vendor.', true);
      say('Vendor updated.');
      loadVendors();
    } else if ((val = btn.getAttribute('data-vendor-delete'))) {
      if (!confirm('Delete this vendor for good?')) return;
      var d = await sb.from('vendors').delete().eq('slug', val);
      if (d.error) return say('Could not delete the vendor.', true);
      say('Vendor deleted.');
      loadVendors();
    } else if ((val = btn.getAttribute('data-venue-edit'))) {
      openVenueEdit(val);
    } else if ((val = btn.getAttribute('data-venue-toggle'))) {
      var nextV = btn.getAttribute('data-next') === 'true';
      var rv = await sb.from('venues').update({ is_active: nextV }).eq('slug', val);
      if (rv.error) return say('Could not update the venue.', true);
      say('Venue updated.');
      loadVenues();
    } else if ((val = btn.getAttribute('data-venue-delete'))) {
      if (!confirm('Delete this venue for good?')) return;
      var dv = await sb.from('venues').delete().eq('slug', val);
      if (dv.error) return say('Could not delete the venue.', true);
      say('Venue deleted.');
      loadVenues();
    } else if ((val = btn.getAttribute('data-review-save'))) {
      var sel = document.querySelector('[data-review-status="' + val + '"]');
      if (!sel) return;
      var rr = await sb.from('reviews').update({ status: sel.value, updated_at: new Date().toISOString() }).eq('id', val);
      if (rr.error) return say('Could not update the review.', true);
      say('Review updated.');
      loadReviews();
    } else if ((val = btn.getAttribute('data-review-edit'))) {
      var old = btn.getAttribute('data-body') || '';
      var text = prompt('Edit the review text:', old);
      if (text === null) return;
      text = text.trim();
      if (text.length < 20) return say('A review needs at least 20 characters.', true);
      var re = await sb.from('reviews').update({ body: text, updated_at: new Date().toISOString() }).eq('id', val);
      if (re.error) return say('Could not edit the review.', true);
      say('Review text saved.');
      loadReviews();
    } else if ((val = btn.getAttribute('data-review-delete'))) {
      if (!confirm('Delete this review for good?')) return;
      var rd = await sb.from('reviews').delete().eq('id', val);
      if (rd.error) return say('Could not delete the review.', true);
      say('Review deleted.');
      loadReviews();
    } else if ((val = btn.getAttribute('data-sub-activate'))) {
      var now = new Date();
      var renew = new Date(now);
      renew.setMonth(renew.getMonth() + 1);
      var ra = await sb.from('vendor_subscriptions').update({
        status: 'active', started_at: now.toISOString(), renews_at: renew.toISOString(), updated_at: now.toISOString()
      }).eq('vendor_slug', val);
      if (ra.error) return say('Could not activate the plan.', true);
      await sb.from('vendor_payments').update({ status: 'paid', paid_at: now.toISOString() })
        .eq('vendor_slug', val).eq('status', 'pending');
      say('Plan activated.');
      loadPlans();
    } else if ((val = btn.getAttribute('data-sub-cancel'))) {
      var rc = await sb.from('vendor_subscriptions').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('vendor_slug', val);
      if (rc.error) return say('Could not cancel the plan.', true);
      say('Plan cancelled.');
      loadPlans();
    }
  });

  $('admPanel').addEventListener('submit', async function (e) {
    var form = e.target;
    var convId = form.getAttribute && form.getAttribute('data-reply');
    if (!convId) return;
    e.preventDefault();
    if (!can('messages_reply')) return;
    var input = form.querySelector('input');
    var text = input.value.trim();
    if (!text) return;
    input.disabled = true;
    var r = await sb.from('messages').insert({ conversation_id: convId, sender: 'business', body: text });
    if (r.error) {
      input.disabled = false;
      return say('Could not send the reply. Run supabase/upgrade-2.sql first.', true);
    }
    await sb.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', convId);
    say('Reply sent.');
    loadMessages();
  });

  /* ---------- Start ---------- */

  async function loadAll() {
    if (!isStaff || loaded) return;
    loaded = true;
    gate.hidden = true;
    panel.hidden = false;
    applyPermissions();
    if (can('analytics')) loadAnalytics();
    if (can('vendors_view')) loadVendors();
    if (can('venues_view')) loadVenues();
    if (can('reviews_view')) loadReviews();
    if (can('guests_view') || can('messages_view')) loadGuests(); /* fills profiles map for Messages */
    if (can('messages_view')) loadMessages();
    if (can('plans_view')) loadPlans();
  }

  $('admLoginBtn').addEventListener('click', function () {
    if (window.WD_LOGIN) window.WD_LOGIN.open();
  });

  async function loadPermissions() {
    var res = await sb.rpc('my_permissions');
    if (!res.error && Array.isArray(res.data)) {
      perms = res.data;
    } else {
      /* upgrade-9.sql not run yet: keep the old admin access. */
      perms = window.WD_ADMIN_DEFAULT_PERMISSIONS ? window.WD_ADMIN_DEFAULT_PERMISSIONS.slice() : ['*'];
    }
  }

  async function checkUser() {
    if (!sb) { showGate('Login is not set up yet.'); return; }
    if (!user) { showGate('Log in with an admin account to open the panel.'); return; }
    var res = await sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (res.error || !res.data || (res.data.role !== 'admin' && res.data.role !== 'developer')) {
      isStaff = false;
      showGate('This account is not an admin. Ask a developer to make it admin, or set role to admin in Supabase.');
      return;
    }
    if (res.data.role === 'developer') perms = ['*'];
    else await loadPermissions();
    isStaff = true;
    loaded = false;
    loadAll();
  }

  if (sb) {
    sb.auth.getSession().then(function (res) {
      user = (res && res.data && res.data.session && res.data.session.user) || null;
      checkUser();
    });
    sb.auth.onAuthStateChange(function (event, session) {
      user = (session && session.user) || null;
      checkUser();
    });
  } else {
    showGate('Login is not set up yet.');
  }
})();
