/* Guest profile page: after login the guest fills their details (saved in Supabase profiles) and sees their message threads. */
(function () {
  'use strict';

  var sb = window.WD_SB;
  var $ = function (id) { return document.getElementById(id); };
  var gate = $('accLoginGate');
  var content = $('accContent');
  var form = $('profileForm');
  var msg = $('profileMsg');
  var user = null;
  var VENDOR = '../vendors/profile/?vendor=';

  function say(text, isError) {
    msg.textContent = text;
    msg.classList.toggle('error', !!isError);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function show(loggedIn) {
    gate.hidden = loggedIn;
    content.hidden = !loggedIn;
  }

  async function loadProfile() {
    $('pEmail').value = user.email || '';
    var res = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (res.error) {
      say('Could not load your profile. Run supabase/upgrade-2.sql first.', true);
      return;
    }
    var p = res.data;
    if (p) {
      $('pName').value = p.full_name || '';
      $('pPartner').value = p.partner_name || '';
      $('pPhone').value = p.phone || '';
      $('pCity').value = p.city || '';
      $('pDate').value = p.wedding_date || '';
    }
    if (!p || !p.full_name) {
      $('accWelcome').textContent = 'Welcome! Fill your details below so vendors can help you plan your wedding.';
    }
  }

  async function loadMessages() {
    var box = $('accMessages');
    var res = await sb.from('conversations').select('id, vendor_slug, vendor_name, updated_at').eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (res.error) {
      box.innerHTML = '<p class="acc-muted">Could not load messages.</p>';
      return;
    }
    if (!res.data.length) {
      box.innerHTML = '<p class="acc-muted">No messages yet. Open any vendor profile and use the message box.</p>';
      return;
    }
    box.innerHTML = res.data.map(function (c) {
      return '<a class="acc-thread" href="' + VENDOR + encodeURIComponent(c.vendor_slug) + '#messageBox">' +
        '<strong>' + escapeHtml(c.vendor_name || c.vendor_slug) + '</strong>' +
        '<span>Open chat →</span></a>';
    }).join('');
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!user || !sb) return;
    var name = $('pName').value.trim();
    var partner = $('pPartner').value.trim();
    var phone = $('pPhone').value.replace(/\D/g, '');
    var city = $('pCity').value.trim();
    var date = $('pDate').value;
    if (name.length < 2) return say('Enter your full name.', true);
    if (!/^[6-9]\d{9}$/.test(phone)) return say('Enter a valid 10 digit mobile number.', true);
    if (city.length < 2) return say('Enter your city.', true);
    if (date) {
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      if (new Date(date + 'T00:00:00') < today) return say('Pick a wedding date from today or later.', true);
    }
    var btn = $('profileSave');
    btn.disabled = true;
    say('Saving…');
    var res = await sb.from('profiles').upsert({
      id: user.id,
      email: user.email || '',
      full_name: name,
      partner_name: partner,
      phone: phone,
      city: city,
      wedding_date: date || null,
      updated_at: new Date().toISOString()
    }, { onConflict: 'id' });
    btn.disabled = false;
    if (res.error) return say('Could not save your profile. Try again.', true);
    say('Profile saved.');
  });

  if ($('accLoginBtn')) $('accLoginBtn').addEventListener('click', function () {
    if (window.WD_LOGIN) window.WD_LOGIN.open();
  });

  var menuBtn = $('menuBtn');
  var mainNav = $('mainNav');
  if (menuBtn) menuBtn.addEventListener('click', function () {
    var open = mainNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  if (!sb) {
    gate.hidden = false;
    $('accLoginGate').querySelector('p').textContent = 'Login is not set up yet.';
    return;
  }

  sb.auth.getSession().then(function (res) {
    user = (res && res.data && res.data.session && res.data.session.user) || null;
    show(!!user);
    if (user) { loadProfile(); loadMessages(); }
  });

  sb.auth.onAuthStateChange(function (event, session) {
    user = (session && session.user) || null;
    show(!!user);
    if (user) { loadProfile(); loadMessages(); } else { form.reset(); msg.textContent = ''; }
  });
})();
