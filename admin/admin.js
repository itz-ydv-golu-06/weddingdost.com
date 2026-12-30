/* Admin panel: monitor every business (vendor), property (venue), guest message and guest profile, and reply to messages. */
(function () {
  'use strict';

  var sb = window.WD_SB;
  var $ = function (id) { return document.getElementById(id); };
  var gate = $('admGate');
  var panel = $('admPanel');
  var user = null;
  var admin = false;
  var loaded = false;
  var profiles = {};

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

  function showGate(text) {
    gate.hidden = false;
    panel.hidden = true;
    $('admGateText').textContent = text;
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
          '<td>' + escapeHtml((p.created_at || '').slice(0, 10)) + '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- Vendor plans ---------- */

  async function loadPlans() {
    var box = $('plansTable');
    var msg = $('plansMsg');
    msg.classList.remove('error');
    var res = await sb.from('vendor_subscriptions').select('*').order('updated_at', { ascending: false });
    if (res.error) { box.innerHTML = '<p class="adm-note">Could not load plans. Run supabase/upgrade-4.sql first.</p>'; return; }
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
      var who = [p.full_name || 'Guest', p.phone, p.email].filter(Boolean).join(' · ');
      var thread = (byConv[c.id] || []).map(function (m) {
        return '<div class="adm-msg-row ' + (m.sender === 'business' ? 'business' : 'guest') + '">' +
          '<p>' + escapeHtml(m.body) + '</p>' +
          '<small>' + (m.sender === 'business' ? 'Business' : 'Guest') + ' · ' + escapeHtml((m.created_at || '').slice(0, 16).replace('T', ' ')) + '</small>' +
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

  $('admPanel').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    var slug;
    if ((slug = btn.getAttribute('data-vendor-toggle'))) {
      var next = btn.getAttribute('data-next') === 'true';
      var r = await sb.from('vendors').update({ is_active: next }).eq('slug', slug);
      if (r.error) return say('Could not update the vendor.', true);
      say('Vendor updated.');
      loadVendors();
    } else if ((slug = btn.getAttribute('data-vendor-delete'))) {
      if (!confirm('Delete this vendor for good?')) return;
      var d = await sb.from('vendors').delete().eq('slug', slug);
      if (d.error) return say('Could not delete the vendor.', true);
      say('Vendor deleted.');
      loadVendors();
    } else if ((slug = btn.getAttribute('data-venue-toggle'))) {
      var nextV = btn.getAttribute('data-next') === 'true';
      var rv = await sb.from('venues').update({ is_active: nextV }).eq('slug', slug);
      if (rv.error) return say('Could not update the venue.', true);
      say('Venue updated.');
      loadVenues();
    } else if ((slug = btn.getAttribute('data-sub-activate'))) {
      var now = new Date();
      var renew = new Date(now);
      renew.setMonth(renew.getMonth() + 1);
      var ra = await sb.from('vendor_subscriptions').update({
        status: 'active', started_at: now.toISOString(), renews_at: renew.toISOString(), updated_at: now.toISOString()
      }).eq('vendor_slug', slug);
      if (ra.error) return say('Could not activate the plan.', true);
      await sb.from('vendor_payments').update({ status: 'paid', paid_at: now.toISOString() })
        .eq('vendor_slug', slug).eq('status', 'pending');
      say('Plan activated.');
      loadPlans();
    } else if ((slug = btn.getAttribute('data-sub-cancel'))) {
      var rc = await sb.from('vendor_subscriptions').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('vendor_slug', slug);
      if (rc.error) return say('Could not cancel the plan.', true);
      say('Plan cancelled.');
      loadPlans();
    } else if ((slug = btn.getAttribute('data-venue-delete'))) {
      if (!confirm('Delete this venue for good?')) return;
      var dv = await sb.from('venues').delete().eq('slug', slug);
      if (dv.error) return say('Could not delete the venue.', true);
      say('Venue deleted.');
      loadVenues();
    }
  });

  $('admPanel').addEventListener('submit', async function (e) {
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
      return say('Could not send the reply. Run supabase/upgrade-2.sql first.', true);
    }
    await sb.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', convId);
    say('Reply sent.');
    loadMessages();
  });

  /* ---------- Start ---------- */

  async function loadAll() {
    if (!admin || loaded) return;
    loaded = true;
    $('admGate').hidden = true;
    panel.hidden = false;
    await loadGuests(); /* also fills the profiles map used by Messages */
    loadVendors();
    loadVenues();
    loadMessages();
    loadPlans();
  }

  $('admLoginBtn').addEventListener('click', function () {
    if (window.WD_LOGIN) window.WD_LOGIN.open();
  });

  async function checkUser() {
    if (!sb) { showGate('Login is not set up yet.'); return; }
    if (!user) { showGate('Log in with an admin account to open the panel.'); return; }
    var res = await sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (res.error || !res.data || (res.data.role !== 'admin' && res.data.role !== 'developer')) {
      admin = false;
      showGate('This account is not an admin. Ask a developer to make it admin, or set role to admin in Supabase.');
      return;
    }
    admin = true;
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
