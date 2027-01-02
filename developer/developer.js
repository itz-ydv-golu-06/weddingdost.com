/* Developer panel: full access. Analytics, roles, permissions, users, businesses, properties, reviews, messages and plans. */
(function () {
  'use strict';

  var sb = window.WD_SB;
  var $ = function (id) { return document.getElementById(id); };
  var gate = $('devGate');
  var panel = $('devPanel');
  var user = null;
  var isDev = false;
  var loaded = false;
  var profiles = {};
  var roles = [];
  var plansCache = [];
  var editMode = '';
  var editTarget = '';

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function say(text, isError) {
    var el = $('admMsg');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('error', !!isError);
  }

  function sayIn(id, text, isError) {
    var el = $(id);
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('error', !!isError);
  }

  function sayLogin(text, isError) {
    sayIn('devLoginMsg', text, isError);
  }

  function fmtDate(iso) {
    if (!iso) return '';
    return String(iso).slice(0, 10);
  }

  function showGate(text) {
    gate.hidden = false;
    panel.hidden = true;
    $('devGateText').textContent = text;
  }

  /* ---------- Header menu ---------- */

  var menuBtn = $('menuBtn');
  var mainNav = $('mainNav');
  if (menuBtn && mainNav) menuBtn.addEventListener('click', function () {
    var open = mainNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  /* ---------- Tabs ---------- */

  document.querySelectorAll('.adm-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.adm-tab').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      document.querySelectorAll('.adm-tabpanel').forEach(function (p) {
        p.hidden = p.id !== 'tab-' + btn.getAttribute('data-tab');
      });
    });
  });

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
      sb.from('bookings').select('id, status'),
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
    var vendorUsers = pr.filter(function (p) { return p.role === 'vendor'; }).length;

    var cardData = [
      ['Total users', pr.length, guests + ' guests · ' + vendorUsers + ' vendor accounts'],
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
    en.forEach(function (enq) { es[enq.status || 'new'] = (es[enq.status || 'new'] || 0) + 1; });
    statusList($('anEnqStatus'), es);

    var cats = {};
    vn.forEach(function (v) { var c = v.category || 'Other'; cats[c] = (cats[c] || 0) + 1; });
    statusList($('anVendorCats'), cats);
  }

  /* ---------- Roles ---------- */

  function slugCode(text) {
    return String(text || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30);
  }

  async function loadRoles() {
    var box = $('rolesTable');
    var res = await sb.from('roles').select('*').order('is_system', { ascending: false }).order('name');
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load roles. Run supabase/upgrade-all.sql first.</p>'; roles = []; return; }
    roles = res.data || [];
    if (!roles.length) { box.innerHTML = '<p class="adm-note">No roles yet.</p>'; }
    else {
      box.innerHTML = '<table class="adm-table"><thead><tr>' +
        '<th>Role</th><th>Code</th><th>Description</th><th>Type</th><th>Actions</th>' +
        '</tr></thead><tbody>' +
        roles.map(function (r) {
          return '<tr>' +
            '<td><strong>' + escapeHtml(r.name) + '</strong></td>' +
            '<td><code>' + escapeHtml(r.code) + '</code></td>' +
            '<td>' + escapeHtml(r.description || '') + '</td>' +
            '<td><span class="adm-badge ' + (r.is_system ? 'off' : 'ok') + '">' + (r.is_system ? 'System' : 'Custom') + '</span></td>' +
            '<td class="adm-actions">' +
              (r.is_system ? '<small>Locked</small>' :
                '<button type="button" class="adm-btn danger" data-role-delete="' + escapeHtml(r.code) + '">Delete</button>') +
            '</td>' +
          '</tr>';
        }).join('') + '</tbody></table>';
    }
    fillPermRoles();
  }

  $('roleForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var name = $('roleName').value.trim();
    var code = slugCode($('roleCode').value || name);
    var desc = $('roleDesc').value.trim();
    if (!name) return sayIn('roleMsg', 'Enter a role name.', true);
    if (!/^[a-z][a-z0-9_]{1,29}$/.test(code)) return sayIn('roleMsg', 'Role code must start with a letter. Use 2 to 30 letters, numbers or _.', true);
    var btn = $('roleCreate');
    btn.disabled = true;
    sayIn('roleMsg', 'Creating role\u2026');
    var res = await sb.from('roles').insert({ code: code, name: name, description: desc, is_system: false });
    btn.disabled = false;
    if (res.error) {
      if (res.error.code === '23505') return sayIn('roleMsg', 'This role code already exists.', true);
      return sayIn('roleMsg', res.error.message || 'Could not create the role.', true);
    }
    $('roleForm').reset();
    sayIn('roleMsg', 'Role created.');
    await loadRoles();
    loadUsers();
  });

  /* ---------- Permission editor (role_permissions) ---------- */

  function fillPermRoles() {
    var sel = $('permRole');
    if (!sel) return;
    var old = sel.value;
    sel.innerHTML = roles.map(function (r) {
      return '<option value="' + escapeHtml(r.code) + '">' + escapeHtml(r.name) + ' (' + escapeHtml(r.code) + ')</option>';
    }).join('');
    if (old && roles.some(function (r) { return r.code === old; })) sel.value = old;
    loadPermissionsFor($('permRole').value);
  }

  function renderPermList(have) {
    var list = $('permList');
    if (!list) return;
    var map = {};
    (have || []).forEach(function (k) { map[k] = true; });
    list.innerHTML = (window.WD_PERMISSIONS || []).map(function (p) {
      var id = 'perm-' + p.key;
      return '<label class="dev-perm-item" for="' + id + '">' +
        '<input type="checkbox" id="' + id + '" value="' + escapeHtml(p.key) + '"' + (map[p.key] ? ' checked' : '') + ' />' +
        '<span>' + escapeHtml(p.label) + '</span></label>';
    }).join('');
  }

  async function loadPermissionsFor(roleCode) {
    if (!roleCode) { renderPermList([]); return; }
    var res = await sb.from('role_permissions').select('permission').eq('role_code', roleCode);
    if (res.error) {
      renderPermList([]);
      sayIn('permMsg', 'Could not load permissions. Run supabase/upgrade-9.sql in Supabase first.', true);
      return;
    }
    sayIn('permMsg', '');
    renderPermList((res.data || []).map(function (r) { return r.permission; }));
  }

  if ($('permRole')) $('permRole').addEventListener('change', function () {
    loadPermissionsFor(this.value);
  });

  if ($('permForm')) $('permForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var roleCode = $('permRole').value;
    if (!roleCode) return sayIn('permMsg', 'Pick a role first.', true);
    var picked = [];
    document.querySelectorAll('#permList input:checked').forEach(function (el) { picked.push(el.value); });
    var btn = $('permSave');
    btn.disabled = true;
    sayIn('permMsg', 'Saving\u2026');
    var del = await sb.from('role_permissions').delete().eq('role_code', roleCode);
    if (del.error) {
      btn.disabled = false;
      return sayIn('permMsg', 'Could not save. Run supabase/upgrade-9.sql in Supabase first.', true);
    }
    if (picked.length) {
      var ins = await sb.from('role_permissions').insert(picked.map(function (p) {
        return { role_code: roleCode, permission: p };
      }));
      if (ins.error) {
        btn.disabled = false;
        return sayIn('permMsg', ins.error.message || 'Could not save the permissions.', true);
      }
    }
    btn.disabled = false;
    sayIn('permMsg', 'Permissions saved for ' + roleCode + '.');
  });

  /* ---------- Users ---------- */

  async function loadUsers() {
    var box = $('usersTable');
    var res = await sb.from('profiles').select('*').order('created_at', { ascending: false });
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load users.</p>'; return; }
    profiles = {};
    res.data.forEach(function (p) { profiles[p.id] = p; });
    if (!res.data.length) { box.innerHTML = '<p class="adm-note">No user profiles yet.</p>'; return; }
    box.innerHTML = '<table class="adm-table"><thead><tr>' +
      '<th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th>Actions</th>' +
      '</tr></thead><tbody>' +
      res.data.map(function (p) {
        var self = user && p.id === user.id;
        var list = roles.slice();
        if (p.role && list.every(function (r) { return r.code !== p.role; })) {
          list.unshift({ code: p.role, name: p.role });
        }
        var options = list.map(function (r) {
          return '<option value="' + escapeHtml(r.code) + '"' + (r.code === p.role ? ' selected' : '') + '>' +
            escapeHtml(r.name) + ' (' + escapeHtml(r.code) + ')</option>';
        }).join('');
        return '<tr>' +
          '<td><strong>' + escapeHtml(p.full_name || '—') + '</strong>' + (self ? ' <span class="adm-badge ok">You</span>' : '') + '</td>' +
          '<td>' + escapeHtml(p.email || '') + '</td>' +
          '<td>' + escapeHtml(p.phone || '') + '</td>' +
          '<td><select class="adm-select" data-role-select="' + escapeHtml(p.id) + '" aria-label="Role for ' + escapeHtml(p.email || p.full_name || 'user') + '">' + options + '</select></td>' +
          '<td>' + escapeHtml(fmtDate(p.created_at)) + '</td>' +
          '<td class="adm-actions">' +
            '<button type="button" class="adm-btn" data-save-role="' + escapeHtml(p.id) + '">Save role</button>' +
            '<button type="button" class="adm-btn" data-user-edit="' + escapeHtml(p.id) + '">Edit</button>' +
            (self ? '' : '<button type="button" class="adm-btn danger" data-del-user="' + escapeHtml(p.id) + '">Delete</button>') +
          '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  var USER_FIELDS = [
    { k: 'full_name', l: 'Full name', t: 'text' },
    { k: 'partner_name', l: 'Partner name', t: 'text' },
    { k: 'email', l: 'Email', t: 'text' },
    { k: 'phone', l: 'Phone', t: 'text' },
    { k: 'city', l: 'City', t: 'text' },
    { k: 'wedding_date', l: 'Wedding date', t: 'date' },
    { k: 'business_name', l: 'Business name', t: 'text' },
    { k: 'category', l: 'Business category', t: 'text' }
  ];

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
            '<button type="button" class="adm-btn" data-vendor-edit="' + escapeHtml(v.slug) + '">Edit</button>' +
            '<button type="button" class="adm-btn" data-vendor-toggle="' + escapeHtml(v.slug) + '" data-next="' + (!v.is_active) + '">' + (v.is_active ? 'Hide' : 'Show') + '</button>' +
            '<button type="button" class="adm-btn danger" data-vendor-delete="' + escapeHtml(v.slug) + '">Delete</button>' +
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
            '<button type="button" class="adm-btn" data-venue-edit="' + escapeHtml(row.slug) + '">Edit</button>' +
            '<button type="button" class="adm-btn" data-venue-toggle="' + escapeHtml(row.slug) + '" data-next="' + (!row.is_active) + '">' + (row.is_active ? 'Hide' : 'Show') + '</button>' +
            '<button type="button" class="adm-btn danger" data-venue-delete="' + escapeHtml(row.slug) + '">Delete</button>' +
          '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- Reviews ---------- */

  async function loadReviews() {
    var box = $('reviewsTable');
    var res = await sb.from('reviews').select('*').order('created_at', { ascending: false });
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load reviews.</p>'; return; }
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
          '<td><select class="adm-select" data-review-status="' + escapeHtml(r.id) + '">' + opts + '</select></td>' +
          '<td>' + escapeHtml(fmtDate(r.created_at)) + '</td>' +
          '<td class="adm-actions">' +
            '<button type="button" class="adm-btn" data-review-save="' + escapeHtml(r.id) + '">Save</button>' +
            '<button type="button" class="adm-btn" data-review-edit="' + escapeHtml(r.id) + '" data-body="' + escapeHtml(r.body || '') + '">Edit text</button>' +
            '<button type="button" class="adm-btn danger" data-review-delete="' + escapeHtml(r.id) + '">Delete</button>' +
          '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- Vendor plans ---------- */

  async function loadPlans() {
    var box = $('plansTable');
    sayIn('plansMsg', '');
    var res = await sb.from('vendor_subscriptions').select('*').order('updated_at', { ascending: false });
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load plans. Run supabase/upgrade-all.sql first.</p>'; return; }
    if (!res.data.length) { box.innerHTML = '<p class="adm-note">No vendor plans yet.</p>'; return; }
    var planRes = await sb.from('plans').select('*').order('sort');
    plansCache = planRes.data || [];
    renderPlanEditor();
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
        var act = '<button type="button" class="adm-btn" data-sub-activate="' + escapeHtml(s.vendor_slug) + '">Activate</button>' +
          (s.status === 'active' ? ' <button type="button" class="adm-btn" data-sub-cancel="' + escapeHtml(s.vendor_slug) + '">Cancel</button>' : '');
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

  function renderPlanEditor() {
    var box = $('planEditTable');
    if (!box) return;
    if (!plansCache.length) { box.innerHTML = '<p class="adm-note">No plans yet. Run supabase/upgrade-all.sql first.</p>'; return; }
    box.innerHTML = '<table class="adm-table"><thead><tr>' +
      '<th>Code</th><th>Name</th><th>Price</th><th>Period</th><th>Features (comma separated)</th><th>Actions</th>' +
      '</tr></thead><tbody>' +
      plansCache.map(function (p) {
        var feats = Array.isArray(p.features) ? p.features.join(', ') : '';
        return '<tr data-plan-row="' + escapeHtml(p.code) + '">' +
          '<td><code>' + escapeHtml(p.code) + '</code></td>' +
          '<td><input class="dev-pl-name" type="text" data-pl="name" value="' + escapeHtml(p.name) + '" /></td>' +
          '<td><input type="number" min="0" step="1" data-pl="price" value="' + escapeHtml(p.price) + '" style="max-width:96px" /></td>' +
          '<td><input type="text" data-pl="period" value="' + escapeHtml(p.period || 'month') + '" style="max-width:90px" /></td>' +
          '<td><input class="dev-pl-features" type="text" data-pl="features" value="' + escapeHtml(feats) + '" /></td>' +
          '<td class="adm-actions"><button type="button" class="adm-btn" data-plan-save="' + escapeHtml(p.code) + '">Save</button></td>' +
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
        '<form class="adm-reply" data-reply="' + escapeHtml(c.id) + '">' +
          '<label class="sr-only" for="reply-' + escapeHtml(c.id) + '">Reply as ' + escapeHtml(c.vendor_name || 'business') + '</label>' +
          '<input id="reply-' + escapeHtml(c.id) + '" type="text" maxlength="2000" placeholder="Write a reply as ' + escapeHtml(c.vendor_name || 'the business') + '" required />' +
          '<button class="btn btn-maroon" type="submit">Send reply</button>' +
        '</form>' +
      '</article>';
    }).join('');
  }

  /* ---------- Edit dialog ---------- */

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
    var id = 'de-' + f.k;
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
    $('devEditTitle').textContent = title;
    $('devEditBody').innerHTML = '<div class="adm-form-grid">' + fields.map(function (f) {
      return fieldHtml(f, values[f.k]);
    }).join('') + '</div>';
    sayIn('devEditMsg', '');
    var dlg = $('devEdit');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function closeEditDialog() {
    var dlg = $('devEdit');
    if (dlg.close && dlg.open) dlg.close(); else dlg.removeAttribute('open');
  }

  if ($('devEditClose')) $('devEditClose').addEventListener('click', closeEditDialog);
  if ($('devEditCancel')) $('devEditCancel').addEventListener('click', closeEditDialog);
  if ($('devEdit')) $('devEdit').addEventListener('click', function (e) { if (e.target === $('devEdit')) closeEditDialog(); });

  function readEditValues() {
    var out = {};
    document.querySelectorAll('#devEditBody [data-field]').forEach(function (el) {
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

  async function saveEdit() {
    var msg = $('devEditMsg');
    var btn = $('devEditSave');
    btn.disabled = true;
    msg.classList.remove('error');
    msg.textContent = 'Saving\u2026';
    var vals = readEditValues();
    var res;
    if (editMode === 'vendor') {
      if (vals.property_options != null) {
        vals.property_options = String(vals.property_options).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      }
      if (vals.rating != null) vals.rating = Math.max(0, Math.min(5, vals.rating));
      res = await sb.from('vendors').update(vals).eq('slug', editTarget);
      if (!res.error) { closeEditDialog(); say('Business saved.'); loadVendors(); }
    } else if (editMode === 'venue') {
      var got = await sb.from('venues').select('data').eq('slug', editTarget).maybeSingle();
      if (got.error) { res = got; }
      else {
        var data = Object.assign({}, got.data && got.data.data ? got.data.data : {}, vals);
        res = await sb.from('venues').update({ data: data }).eq('slug', editTarget);
      }
      if (!res.error) { closeEditDialog(); say('Property saved.'); loadVenues(); }
    } else if (editMode === 'user') {
      vals.updated_at = new Date().toISOString();
      res = await sb.from('profiles').update(vals).eq('id', editTarget);
      if (!res.error) { closeEditDialog(); say('User saved.'); loadUsers(); }
    } else {
      res = { error: null };
      closeEditDialog();
    }
    btn.disabled = false;
    if (res && res.error) {
      msg.textContent = res.error.message || 'Could not save.';
      msg.classList.add('error');
    }
  }

  $('devEditForm').addEventListener('submit', function (e) {
    e.preventDefault();
    saveEdit();
  });

  /* ---------- Actions ---------- */

  $('devPanel').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    var val;
    if ((val = btn.getAttribute('data-role-delete'))) {
      if (!confirm('Delete this role for good?')) return;
      var rd = await sb.from('roles').delete().eq('code', val);
      if (rd.error) return say(rd.error.message || 'Could not delete the role.', true);
      say('Role deleted.');
      await loadRoles();
      loadUsers();
    } else if ((val = btn.getAttribute('data-save-role'))) {
      var sel = document.querySelector('[data-role-select="' + val + '"]');
      if (!sel) return;
      var newRole = sel.value;
      if (!newRole) return say('Pick a role first.', true);
      btn.disabled = true;
      var ru = await sb.from('profiles').update({ role: newRole, updated_at: new Date().toISOString() }).eq('id', val);
      btn.disabled = false;
      if (ru.error) return say(ru.error.message || 'Could not change the role.', true);
      say('Role saved.');
      loadUsers();
    } else if ((val = btn.getAttribute('data-user-edit'))) {
      var ur = await sb.from('profiles').select('*').eq('id', val).maybeSingle();
      if (ur.error || !ur.data) return say('Could not load the user.', true);
      editTarget = val;
      openEditDialog('user', 'Edit user: ' + (ur.data.full_name || ur.data.email || ''), USER_FIELDS, ur.data);
    } else if ((val = btn.getAttribute('data-del-user'))) {
      if (!confirm('Delete this user account for good?')) return;
      btn.disabled = true;
      var ud = await sb.rpc('developer_delete_user', { p_id: val });
      btn.disabled = false;
      if (ud.error || ud.data !== true) return say((ud.error && ud.error.message) || 'Could not delete the user.', true);
      say('User deleted.');
      loadUsers();
    } else if ((val = btn.getAttribute('data-vendor-edit'))) {
      var vr = await sb.from('vendors').select('*').eq('slug', val).maybeSingle();
      if (vr.error || !vr.data) return say('Could not load the business.', true);
      editTarget = val;
      var vv = Object.assign({}, vr.data);
      vv.property_options = Array.isArray(vv.property_options) ? vv.property_options.join(', ') : '';
      openEditDialog('vendor', 'Edit business: ' + vr.data.name, VENDOR_FIELDS, vv);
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
      var ver = await sb.from('venues').select('*').eq('slug', val).maybeSingle();
      if (ver.error || !ver.data) return say('Could not load the property.', true);
      editTarget = val;
      openEditDialog('venue', 'Edit property: ' + ((ver.data.data && ver.data.data.name) || val), VENUE_FIELDS, ver.data.data || {});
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
      var rsel = document.querySelector('[data-review-status="' + val + '"]');
      if (!rsel) return;
      var rr = await sb.from('reviews').update({ status: rsel.value, updated_at: new Date().toISOString() }).eq('id', val);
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
      var rdv = await sb.from('reviews').delete().eq('id', val);
      if (rdv.error) return say('Could not delete the review.', true);
      say('Review deleted.');
      loadReviews();
    } else if ((val = btn.getAttribute('data-plan-save'))) {
      var row = document.querySelector('[data-plan-row="' + val + '"]');
      if (!row) return;
      var name = row.querySelector('[data-pl="name"]').value.trim();
      var price = Number(row.querySelector('[data-pl="price"]').value || 0);
      var period = row.querySelector('[data-pl="period"]').value.trim() || 'month';
      var feats = row.querySelector('[data-pl="features"]').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      if (name.length < 2) return sayIn('planEditMsg', 'Enter a plan name.', true);
      if (!(price >= 0)) return sayIn('planEditMsg', 'Enter a valid price.', true);
      btn.disabled = true;
      var pr = await sb.from('plans').update({ name: name, price: Math.round(price), period: period, features: feats }).eq('code', val);
      btn.disabled = false;
      if (pr.error) return sayIn('planEditMsg', pr.error.message || 'Could not save the plan.', true);
      sayIn('planEditMsg', 'Plan ' + val + ' saved.');
      loadPlans();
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

  $('devPanel').addEventListener('submit', async function (e) {
    var form = e.target;
    var convId = form.getAttribute && form.getAttribute('data-reply');
    if (!convId) return;
    e.preventDefault();
    var input = form.querySelector('input');
    var text = input.value.trim();
    if (!text) return;
    input.disabled = true;
    var r = await sb.from('messages').insert({ conversation_id: convId, sender: 'business', body: text });
    if (r.error) {
      input.disabled = false;
      return say('Could not send the reply.', true);
    }
    await sb.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', convId);
    say('Reply sent.');
    loadMessages();
  });

  /* ---------- Start ---------- */

  async function loadAll() {
    if (!isDev || loaded) return;
    loaded = true;
    gate.hidden = true;
    panel.hidden = false;
    await loadRoles();
    loadUsers();
    loadVendors();
    loadVenues();
    loadReviews();
    loadMessages();
    loadPlans();
    loadAnalytics();
  }

  $('devLoginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var username = $('devUsername').value.trim();
    var password = $('devPassword').value;
    if (!username || !password) return sayLogin('Enter your username and password.', true);
    var btn = $('devLoginSubmit');
    btn.disabled = true;
    sayLogin('Checking username and password\u2026');
    var r = await sb.rpc('developer_login', { p_username: username, p_password: password });
    if (r.error) {
      btn.disabled = false;
      return sayLogin(r.error.message || 'Could not log in. Run supabase/upgrade-all.sql first.', true);
    }
    if (!r.data) {
      btn.disabled = false;
      return sayLogin('Wrong username or password.', true);
    }
    var sign = await sb.auth.signInWithPassword({ email: r.data, password: password });
    btn.disabled = false;
    if (sign.error) return sayLogin(sign.error.message || 'Could not log in. Try again.', true);
    $('devPassword').value = '';
    sayLogin('Logged in.');
  });

  async function checkUser() {
    if (!sb) { showGate('Login is not set up yet.'); return; }
    if (!user) { showGate('Log in with your developer username and password.'); return; }
    var res = await sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (res.error || !res.data || res.data.role !== 'developer') {
      isDev = false;
      showGate('This account is not a developer. Log in with your developer username and password.');
      return;
    }
    isDev = true;
    loaded = false;
    sayLogin('');
    $('devGate').hidden = true;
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
