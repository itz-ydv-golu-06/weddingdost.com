/* Messages page: chat with the WeddingDost admin team and with vendors. Data comes from Supabase (conversations, messages). */
(function () {
  'use strict';

  var sb = window.WD_SB;
  var $ = function (id) { return document.getElementById(id); };
  var ADMIN = { slug: 'admin', name: 'WeddingDost Team', sub: 'Wedding help and enquiries', tag: 'WeddingDost' };

  var qs = new URLSearchParams(location.search);
  var toSlug = (qs.get('to') || '').trim();
  var toName = (qs.get('name') || '').trim();
  var prefill = qs.get('prefill') || '';
  var prefillUsed = false;

  var state = {
    user: null,
    convs: [],
    active: null,
    messages: [],
    loading: false
  };

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'WD';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function colorClass(slug) {
    var n = 0;
    for (var i = 0; i < slug.length; i++) n = (n + slug.charCodeAt(i)) % 4;
    return 'c' + (n + 1);
  }

  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  }

  function fmtDay(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var diff = Math.round((today - day) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function fmtShort(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var now = new Date();
    var diff = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (diff === 0) return fmtTime(iso);
    if (diff === 1) return 'Yesterday';
    if (diff < 7) return d.toLocaleDateString('en-IN', { weekday: 'short' });
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }

  function loginUrl() {
    return '../login/?next=' + encodeURIComponent(location.pathname + location.search);
  }

  /* ---------- All conversations shown in the sidebar ---------- */

  function listItems() {
    var items = [];
    var seen = {};
    /* One extra vendor from ?to= that has no row yet. */
    if (toSlug && toSlug !== 'admin') {
      var row = null;
      state.convs.forEach(function (c) { if (c.vendor_slug === toSlug) row = c; });
      items.push(row || { vendor_slug: toSlug, vendor_name: toName || 'Vendor', updated_at: '' });
      seen[toSlug] = true;
    }
    state.convs.forEach(function (c) {
      if (c.vendor_slug === 'admin') return;
      items.push(c);
      seen[c.vendor_slug] = true;
    });
    var adminRow = null;
    state.convs.forEach(function (c) { if (c.vendor_slug === 'admin') adminRow = c; });
    /* Keep the admin chat at the top or in date order with the rest. */
    items.push(adminRow || { vendor_slug: 'admin', vendor_name: ADMIN.name, updated_at: '' });
    items.sort(function (a, b) {
      var ta = a.updated_at || '', tb = b.updated_at || '';
      if (!ta && !tb) return 0;
      if (!ta) return 1;
      if (!tb) return -1;
      return ta < tb ? 1 : -1;
    });
    return items;
  }

  function itemName(c) {
    if (c.vendor_slug === 'admin') return ADMIN.name;
    return c.vendor_name || 'Vendor';
  }

  function renderList() {
    var box = $('chList');
    var q = ($('chSearch').value || '').trim().toLowerCase();
    var items = listItems().filter(function (c) {
      if (!q) return true;
      return itemName(c).toLowerCase().indexOf(q) !== -1;
    });
    if (!items.length) {
      box.innerHTML = '<div class="ch-list-empty"><strong>No enquiries yet.</strong><span>Your wedding conversations will appear here.</span></div>';
      return;
    }
    box.innerHTML = items.map(function (c) {
      var name = itemName(c);
      var active = state.active && state.active.slug === c.vendor_slug;
      var tag = c.vendor_slug === 'admin' ? 'WeddingDost' : (c.vendor_name ? 'Enquiry' : '');
      return '<button type="button" class="ch-item' + (active ? ' is-active' : '') + '" data-slug="' + escapeHtml(c.vendor_slug) + '" data-name="' + escapeHtml(name) + '">' +
        '<span class="ch-avatar ' + colorClass(c.vendor_slug) + '">' + escapeHtml(initials(name)) + '</span>' +
        '<span class="ch-item-text">' +
          '<span class="ch-item-top"><span class="ch-item-name">' + escapeHtml(name) + '</span><span class="ch-item-time">' + escapeHtml(fmtShort(c.updated_at)) + '</span></span>' +
          '<span class="ch-item-last">' + escapeHtml(c.last_body || 'Tap to open the chat') + '</span>' +
          (tag ? '<span class="ch-item-tag">' + escapeHtml(tag) + '</span>' : '') +
        '</span>' +
      '</button>';
    }).join('');
  }

  /* ---------- Thread ---------- */

  function showEmpty() {
    $('chEmpty').hidden = false;
    $('chLoggedOut').hidden = true;
    $('chChat').hidden = true;
    document.querySelector('.ch-shell').classList.remove('is-chat');
  }

  function showLoggedOut() {
    $('chEmpty').hidden = true;
    $('chChat').hidden = true;
    $('chLoggedOut').hidden = false;
    $('chLoginBtn').href = loginUrl();
    document.querySelector('.ch-shell').classList.remove('is-chat');
  }

  function openConv(slug, name) {
    if (!state.user) { showLoggedOut(); return; }
    var row = null;
    state.convs.forEach(function (c) { if (c.vendor_slug === slug) row = c; });
    state.active = {
      slug: slug,
      name: slug === 'admin' ? ADMIN.name : (name || (row && row.vendor_name) || 'Vendor'),
      convId: row ? row.id : null
    };
    if (slug === 'admin') {
      $('chTitle').textContent = ADMIN.name;
      $('chSub').textContent = ADMIN.sub;
    } else {
      $('chTitle').textContent = state.active.name;
      $('chSub').textContent = 'Enquiry about ' + state.active.name;
    }
    $('chAvatar').textContent = initials(state.active.name);
    $('chAvatar').className = 'ch-avatar ' + colorClass(slug);
    $('chEmpty').hidden = true;
    $('chLoggedOut').hidden = true;
    $('chChat').hidden = false;
    document.querySelector('.ch-shell').classList.add('is-chat');
    $('chBanner').hidden = slug === 'admin';
    if (slug !== 'admin') $('chBanner').textContent = 'Enquiry about ' + state.active.name;
    renderList();
    if (prefill && !prefillUsed) {
      $('chInput').value = prefill;
      prefillUsed = true;
      autoGrow();
    }
    loadMessages(true);
  }

  function renderMessages() {
    var box = $('chMessages');
    if (!state.messages.length) {
      box.innerHTML = '<p class="ch-msgs-empty">No messages yet. Write your first message below.</p>';
      return;
    }
    var html = '';
    var lastDay = '';
    state.messages.forEach(function (m) {
      var day = fmtDay(m.created_at);
      if (day !== lastDay) {
        html += '<div class="ch-day">' + escapeHtml(day) + '</div>';
        lastDay = day;
      }
      var out = m.sender === 'guest';
      html += '<div class="ch-row ' + (out ? 'out' : 'in') + '">' +
        '<div class="ch-bubble">' + escapeHtml(m.body) + '</div>' +
        '<div class="ch-time">' + escapeHtml(fmtTime(m.created_at)) + '</div>' +
      '</div>';
    });
    box.innerHTML = html;
    box.scrollTop = box.scrollHeight;
  }

  async function loadMessages(scroll) {
    if (!state.active || !sb) return;
    if (!state.active.convId) {
      state.messages = [];
      renderMessages();
      return;
    }
    var res = await sb.from('messages').select('id,sender,body,created_at')
      .eq('conversation_id', state.active.convId).order('created_at');
    if (!res.error && res.data) {
      var changed = res.data.length !== state.messages.length;
      state.messages = res.data;
      renderMessages();
      if (scroll && changed) $('chMessages').scrollTop = $('chMessages').scrollHeight;
    }
  }

  async function loadConvs() {
    if (!sb || !state.user) return;
    var res = await sb.from('conversations').select('id,vendor_slug,vendor_name,updated_at')
      .eq('user_id', state.user.id).order('updated_at', { ascending: false });
    if (res.error) { state.convs = []; renderList(); return; }
    state.convs = res.data || [];
    /* Latest message line for each conversation. */
    var ids = state.convs.map(function (c) { return c.id; });
    if (ids.length) {
      var mr = await sb.from('messages').select('conversation_id,body,created_at')
        .in('conversation_id', ids).order('created_at', { ascending: false });
      if (!mr.error && mr.data) {
        var last = {};
        mr.data.forEach(function (m) { if (!last[m.conversation_id]) last[m.conversation_id] = m; });
        state.convs.forEach(function (c) {
          var m = last[c.id];
          if (m) {
            if (!c.updated_at || m.created_at > c.updated_at) c.updated_at = m.created_at;
            c.last_body = String(m.body || '').replace(/\s+/g, ' ').slice(0, 70);
          }
        });
      }
    }
    renderList();
  }

  async function ensureConv() {
    if (!state.active) return null;
    if (state.active.convId) return state.active.convId;
    var row = state.convs.filter(function (c) { return c.vendor_slug === state.active.slug; })[0];
    if (row) { state.active.convId = row.id; return row.id; }
    var cr = await sb.from('conversations').insert({
      user_id: state.user.id,
      vendor_slug: state.active.slug,
      vendor_name: state.active.name
    }).select('id').single();
    if (cr.error) throw cr.error;
    state.active.convId = cr.data.id;
    await loadConvs();
    return state.active.convId;
  }

  function say(text, isError) {
    var el = $('chStatus');
    el.textContent = text || '';
    el.classList.toggle('error', !!isError);
  }

  async function send() {
    if (!state.active || !sb) return;
    var input = $('chInput');
    var text = input.value.trim();
    if (!text) return;
    var session = (await sb.auth.getSession()).data.session;
    if (!session) { showLoggedOut(); return; }
    if (text.length > 2000) { say('Keep the message under 2000 characters.', true); return; }
    var btn = $('chForm').querySelector('button[type="submit"]');
    btn.disabled = true;
    say('Sending\u2026');
    try {
      var convId = await ensureConv();
      var mr = await sb.from('messages').insert({ conversation_id: convId, sender: 'guest', body: text });
      if (mr.error) throw mr.error;
      await sb.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', convId);
      input.value = '';
      autoGrow();
      say('');
      await loadConvs();
      await loadMessages(true);
    } catch (e) {
      say('Could not send the message. Try again.', true);
    } finally {
      btn.disabled = false;
      input.focus();
    }
  }

  function autoGrow() {
    var input = $('chInput');
    input.style.height = 'auto';
    input.style.height = Math.min(130, input.scrollHeight) + 'px';
  }

  /* ---------- Events ---------- */

  $('chList').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.ch-item') : null;
    if (!btn) return;
    openConv(btn.getAttribute('data-slug'), btn.getAttribute('data-name'));
  });
  $('chSearch').addEventListener('input', renderList);
  $('newChatBtn').addEventListener('click', function () {
    if (!state.user) { showLoggedOut(); return; }
    openConv('admin', ADMIN.name);
    $('chInput').focus();
  });
  $('chBack').addEventListener('click', function () {
    document.querySelector('.ch-shell').classList.remove('is-chat');
    $('chEmpty').hidden = true;
    $('chChat').hidden = true;
    $('chLoggedOut').hidden = true;
    $('chThread').scrollIntoView({ block: 'start' });
  });
  $('chForm').addEventListener('submit', function (e) {
    e.preventDefault();
    send();
  });
  $('chInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });
  $('chInput').addEventListener('input', autoGrow);

  /* Header menu */
  var menuBtn = $('menuBtn');
  var mainNav = $('mainNav');
  if (menuBtn && mainNav) {
    menuBtn.addEventListener('click', function () {
      var open = mainNav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    mainNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mainNav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Start ---------- */

  if (!sb) {
    $('chLoggedOut').hidden = false;
    $('chLoginBtn').href = loginUrl();
    return;
  }

  renderList();

  sb.auth.getSession().then(function (res) {
    state.user = (res && res.data && res.data.session && res.data.session.user) || null;
    if (!state.user) { showLoggedOut(); renderList(); return; }
    return loadConvs().then(function () {
      renderList();
      if (toSlug) openConv(toSlug, toName || (toSlug === 'admin' ? ADMIN.name : 'Vendor'));
      else if (prefill) openConv('admin', ADMIN.name);
    });
  });

  sb.auth.onAuthStateChange(function (event, session) {
    var u = (session && session.user) || null;
    var had = !!state.user;
    state.user = u;
    if (!u) {
      state.convs = [];
      state.active = null;
      state.messages = [];
      showLoggedOut();
      renderList();
    } else if (!had || event === 'SIGNED_IN') {
      loadConvs().then(function () {
        if (state.active) openConv(state.active.slug, state.active.name);
        else if (toSlug) openConv(toSlug, toName || (toSlug === 'admin' ? ADMIN.name : 'Vendor'));
        else if (prefill) openConv('admin', ADMIN.name);
      });
    }
  });

  /* New replies show up without a page reload. */
  setInterval(function () {
    if (!state.user || !state.active || document.hidden) return;
    loadConvs();
    loadMessages(false);
  }, 5000);
})();
