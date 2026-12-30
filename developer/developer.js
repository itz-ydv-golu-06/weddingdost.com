/* Developer panel: full access. Manage roles, make admins, users, vendors, venues, messages and plans. */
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

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function say(text, isError) {
    var el = $('admMsg');
    el.textContent = text;
    el.classList.toggle('error', !!isError);
  }

  function sayRole(text, isError) {
    var el = $('roleMsg');
    el.textContent = text;
    el.classList.toggle('error', !!isError);
  }

  function sayLogin(text, isError) {
    var el = $('devLoginMsg');
    el.textContent = text;
    el.classList.toggle('error', !!isError);
  }

  function showGate(text) {
    gate.hidden = false;
    panel.hidden = true;
    $('devGateText').textContent = text;
  }

  /* ---------- Tabs ---------- */

  document.querySelectorAll('.adm-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.adm-tab').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      document.querySelectorAll('.adm-tabpanel').forEach(function (p) {
        p.hidden = p.id !== 'tab-' + btn.getAttribute('data-tab');
      });
    });
  });

  /* ---------- Roles ---------- */

  function slugCode(text) {
    return String(text || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30);
  }

  async function loadRoles() {
    var box = $('rolesTable');
    var res = await sb.from('roles').select('*').order('is_system', { ascending: false }).order('name');
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load roles. Run supabase/upgrade-all.sql first.</p>'; roles = []; return; }
    roles = res.data || [];
    if (!roles.length) { box.innerHTML = '<p class="adm-note">No roles yet.</p>'; return; }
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

  $('roleForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var name = $('roleName').value.trim();
    var code = slugCode($('roleCode').value || name);
    var desc = $('roleDesc').value.trim();
    if (!name) return sayRole('Enter a role name.', true);
    if (!/^[a-z][a-z0-9_]{1,29}$/.test(code)) return sayRole('Role code must start with a letter. Use 2 to 30 letters, numbers or _.', true);
    var btn = $('roleCreate');
    btn.disabled = true;
    sayRole('Creating role\u2026');
    var res = await sb.from('roles').insert({ code: code, name: name, description: desc, is_system: false });
    btn.disabled = false;
    if (res.error) {
      if (res.error.code === '23505') return sayRole('This role code already exists.', true);
      return sayRole(res.error.message || 'Could not create the role.', true);
    }
    $('roleForm').reset();
    sayRole('Role created.');
    await loadRoles();
    loadUsers();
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
          '<td>' + escapeHtml((p.created_at || '').slice(0, 10)) + '</td>' +
          '<td class="adm-actions">' +
            '<button type="button" class="adm-btn" data-save-role="' + escapeHtml(p.id) + '">Save role</button>' +
            (self ? '' : '<button type="button" class="adm-btn danger" data-del-user="' + escapeHtml(p.id) + '">Delete</button>') +
          '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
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
            '<button type="button" class="adm-btn" data-venue-toggle="' + escapeHtml(row.slug) + '" data-next="' + (!row.is_active) + '">' + (row.is_active ? 'Hide' : 'Show') + '</button>' +
            '<button type="button" class="adm-btn danger" data-venue-delete="' + escapeHtml(row.slug) + '">Delete</button>' +
          '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- Vendor plans ---------- */

  async function loadPlans() {
    var box = $('plansTable');
    var msg = $('plansMsg');
    msg.classList.remove('error');
    var res = await sb.from('vendor_subscriptions').select('*').order('updated_at', { ascending: false });
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load plans. Run supabase/upgrade-all.sql first.</p>'; return; }
    if (!res.data.length) { box.innerHTML = '<p class="adm-note">No vendor plans yet.</p>'; return; }
    var planRes = await sb.from('plans').select('*');
    var plans = {};
    (planRes.data || []).forEach(function (p) { plans[p.code] = p; });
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
          '<td>' + escapeHtml((s.started_at || '').slice(0, 10)) + '</td>' +
          '<td>' + escapeHtml((s.renews_at || '').slice(0, 10)) + '</td>' +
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
    } else if ((val = btn.getAttribute('data-del-user'))) {
      if (!confirm('Delete this user account for good?')) return;
      btn.disabled = true;
      var ud = await sb.rpc('developer_delete_user', { p_id: val });
      btn.disabled = false;
      if (ud.error || ud.data !== true) return say((ud.error && ud.error.message) || 'Could not delete the user.', true);
      say('User deleted.');
      loadUsers();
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
    await loadUsers();
    loadVendors();
    loadVenues();
    loadMessages();
    loadPlans();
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
