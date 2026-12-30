/* Login and sign up page: individual and vendor login/sign up, Google login, profile form and password reset. */
(function () {
  'use strict';

  var sb = window.WD_SB;
  var $ = function (id) { return document.getElementById(id); };
  var shell = $('loginShell');
  var options = $('loginOptions');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.lg-opt'));
  var forms = Array.prototype.slice.call(document.querySelectorAll('form.lg-form'));
  var completeForm = $('completeForm');
  var resetForm = $('resetForm');
  var vendorPanel = $('vendorPanel');

  var MODES = ['individual-login', 'individual-signup', 'vendor-login', 'vendor-signup'];
  var params = new URLSearchParams(location.search);
  var modeParam = params.get('mode') || '';
  var state = {
    mode: MODES.indexOf(modeParam) !== -1 ? modeParam : 'individual-login',
    afterMode: '',
    user: null,
    activeId: null,
    resetting: modeParam === 'reset' || params.get('type') === 'recovery'
  };

  /* Send the visitor back to this page after Google or an email link. */
  var HERE = location.origin + location.pathname;
  var HOME = '../';

  function safeNext(value) {
    if (!value || value.charAt(0) !== '/' || value.charAt(1) === '/' || value.indexOf('://') !== -1) return HOME;
    if (/^\/login(\/|\?|$)/i.test(value)) return HOME;
    return value;
  }
  var nextParam = params.get('next');
  var NEXT = safeNext(nextParam);
  var VENDOR_DASHBOARD = '../vendors/dashboard/';

  function isVendorMode(mode) { return mode.indexOf('vendor-') === 0; }

  function say(el, text, isError) {
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('error', !!isError);
  }

  function formMsg(form) {
    return form ? form.querySelector('.lg-msg') : null;
  }

  function busy(btn, on) {
    if (!btn) return;
    btn.disabled = on;
  }

  function cleanPhone(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function isEmail(value) {
    return /^\S+@\S+\.\S+$/.test(value);
  }

  function openPanel(panel) {
    forms.forEach(function (f) { f.hidden = true; });
    completeForm.hidden = true;
    resetForm.hidden = true;
    vendorPanel.hidden = true;
    if (panel) panel.hidden = false;
  }

  function hideAllPanels() {
    forms.forEach(function (f) { f.hidden = true; });
    completeForm.hidden = true;
    resetForm.hidden = true;
    vendorPanel.hidden = true;
  }

  function setMode(mode) {
    if (MODES.indexOf(mode) === -1) mode = 'individual-login';
    state.mode = mode;
    shell.classList.toggle('is-vendor', isVendorMode(mode));
    cards.forEach(function (c) {
      var on = c.getAttribute('data-mode') === mode;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var form = document.querySelector('form.lg-form[data-mode="' + mode + '"]');
    openPanel(form);
    forms.forEach(function (f) { say(formMsg(f), ''); });
    revealPanel(mode, form);
    try {
      var url = new URL(location.href);
      url.searchParams.set('mode', mode);
      url.searchParams.delete('type');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* old browser */ }
  }

  /* On small screens the cards are tall. Move the active form into view. */
  function revealPanel(mode, form) {
    if (mode === state.lastRevealedMode) return;
    state.lastRevealedMode = mode;
    if (!form || !window.matchMedia('(max-width: 820px)').matches) return;
    if (!revealPanel.ready) { revealPanel.ready = true; return; }
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Google ---------- */

  async function google(mode) {
    if (!sb) return say(formMsg(currentForm()), 'Login is not set up yet.', true);
    var form = currentForm();
    say(formMsg(form), 'Opening Google\u2026');
    var redirect = HERE + '?mode=' + encodeURIComponent(mode) + '&next=' + encodeURIComponent(NEXT);
    try {
      var res = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect } });
      if (res.error) say(formMsg(form), res.error.message, true);
    } catch (err) {
      say(formMsg(form), 'Could not open Google. Try again.', true);
    }
  }

  function currentForm() {
    if (state.resetting && !resetForm.hidden) return resetForm;
    if (!completeForm.hidden) return completeForm;
    for (var i = 0; i < forms.length; i++) {
      if (!forms[i].hidden) return forms[i];
    }
    return null;
  }

  /* ---------- Data helpers ---------- */

  async function getProfile(user) {
    var res = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (res.error) {
      var err = new Error('Could not load your profile. Run supabase/upgrade-2.sql and upgrade-3.sql in Supabase.');
      err.code = res.error.code || '';
      throw err;
    }
    return res.data || null;
  }

  function metaOf(user) { return (user && user.user_metadata) || {}; }

  async function ensureProfile(user, role) {
    var existing = await getProfile(user);
    if (existing) return existing;
    var meta = metaOf(user);
    var row = {
      id: user.id,
      email: user.email || '',
      full_name: meta.full_name || meta.name || '',
      partner_name: '',
      phone: cleanPhone(meta.phone || ''),
      city: '',
      wedding_date: null,
      role: role === 'vendor' ? 'vendor' : 'guest',
      business_name: role === 'vendor' ? (meta.business_name || '') : '',
      category: role === 'vendor' ? (meta.category || '') : ''
    };
    var res = await sb.from('profiles').insert(row);
    if (res.error && res.error.code !== '23505') {
      throw new Error('Could not save your account. Run supabase/upgrade-3.sql in Supabase.');
    }
    return await getProfile(user);
  }

  function slugify(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  }

  async function ensureVendorRow(user, profile) {
    var meta = metaOf(user);
    var res = await sb.from('vendors').select('slug, name, is_active').eq('owner_id', user.id).limit(1);
    if (res.error) {
      if (res.error.code === '42703' || /owner_id/i.test(res.error.message || '')) {
        throw new Error('Vendor accounts are not set up yet. Run supabase/upgrade-3.sql in Supabase.');
      }
      throw new Error('Could not load your business. Try again.');
    }
    if (res.data && res.data.length) return res.data[0];

    var name = (profile && profile.business_name) || meta.business_name || ((profile && profile.full_name) || 'New') + ' Weddings';
    var category = (profile && profile.category) || meta.category || 'Venues';
    var base = slugify(name) || 'vendor';
    var slug = base + '-' + Math.random().toString(36).slice(2, 6);
    var insert = await sb.from('vendors').insert({
      slug: slug,
      name: name,
      category: category,
      city: '',
      loc: '',
      price: 0,
      unit: '',
      rating: 0,
      reviews: 0,
      verified: false,
      is_active: false,
      owner_id: user.id
    }).select('slug, name, is_active').maybeSingle();
    if (insert.error) {
      if (/owner_id/i.test(insert.error.message || '') || insert.error.code === '42703') {
        throw new Error('Vendor accounts are not set up yet. Run supabase/upgrade-3.sql in Supabase.');
      }
      throw new Error('Could not create your business profile. Try again.');
    }
    return insert.data || { slug: slug, name: name, is_active: false };
  }

  /* ---------- After sign in ---------- */

  function finish(mode) {
    if (nextParam && NEXT !== HOME) { location.href = NEXT; return; }
    location.href = isVendorMode(mode || state.mode) ? VENDOR_DASHBOARD : HOME;
  }

  function showComplete(user, profile, mode) {
    hideAllPanels();
    state.afterMode = mode;
    completeForm.hidden = false;
    var meta = metaOf(user);
    $('cp_email').value = user.email || '';
    $('cp_name').value = (profile && profile.full_name) || meta.full_name || meta.name || '';
    $('cp_phone').value = (profile && profile.phone) || cleanPhone(meta.phone || '');
    $('cp_partner').value = (profile && profile.partner_name) || '';
    $('cp_city').value = (profile && profile.city) || '';
    $('cp_date').value = (profile && profile.wedding_date) || '';
    $('completeLead').textContent = mode === 'individual-signup'
      ? 'Your account is ready. Fill these details to finish your WeddingDost profile.'
      : 'Fill these details once to finish your WeddingDost profile.';
    say(formMsg(completeForm), '');
  }

  function showVendorPanel(vendor) {
    hideAllPanels();
    vendorPanel.hidden = false;
    var active = !!(vendor && vendor.is_active);
    $('vendorPanelBox').innerHTML =
      '<p style="margin:0 0 8px"><strong>' + escapeHtml(vendor.name || 'Your business') + '</strong></p>' +
      '<p style="margin:0">Status: <span class="lg-badge' + (active ? ' ok' : '') + '">' + (active ? 'Visible on site' : 'Pending review') + '</span></p>' +
      (active
        ? '<p style="margin:10px 0 0">Your business is live. <a href="../vendors/profile/?vendor=' + encodeURIComponent(vendor.slug) + '">View your profile</a>.</p>'
        : '<p style="margin:10px 0 0">The admin will check your business and show it on the site.</p>');
    $('vendorPanelTitle').textContent = active ? 'Welcome, Partner!' : 'Business submitted';
    $('vendorPanelText').textContent = active
      ? 'Your business is on WeddingDost.'
      : 'Your account is ready. Your business is waiting for admin approval.';
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function showReset() {
    state.resetting = true;
    hideAllPanels();
    resetForm.hidden = false;
    say(formMsg(resetForm), '');
  }

  async function afterAuth(user, mode) {
    state.user = user;
    var vendor = isVendorMode(mode);
    if (vendor) {
      var profile = await ensureProfile(user, 'vendor');
      if (profile.role !== 'vendor' && profile.role !== 'admin') {
        await sb.auth.signOut();
        state.activeId = null;
        setMode('vendor-login');
        say(formMsg(document.querySelector('form.lg-form[data-mode="vendor-login"]')),
          'This is a guest account. Use Individual Login, or sign up as a vendor.', true);
        return;
      }
      await ensureVendorRow(user, profile);
      finish(mode);
      return;
    }

    var p = await getProfile(user);
    if (p && p.role === 'vendor') {
      await sb.auth.signOut();
      state.activeId = null;
      setMode('vendor-login');
      say(formMsg(document.querySelector('form.lg-form[data-mode="vendor-login"]')),
        'This is a business account. Use Vendor Login.', true);
      return;
    }
    /* Google or an incomplete account: always collect the profile form first. */
    if (!p || !p.full_name || !p.phone) {
      showComplete(user, p, mode);
      return;
    }
    finish();
  }

  function handleSession(user, mode) {
    if (!user || state.activeId === user.id) return;
    state.activeId = user.id;
    state.user = user;
    if (state.resetting || mode === 'reset') { showReset(); return; }
    var useMode = MODES.indexOf(mode) !== -1 ? mode : state.mode;
    if (isVendorMode(useMode) || isVendorMode(state.mode)) useMode = isVendorMode(useMode) ? useMode : state.mode;
    afterAuth(user, useMode).catch(function (err) {
      var form = currentForm();
      say(formMsg(form), err.message || 'Something went wrong. Try again.', true);
    });
  }

  /* ---------- Submit handlers ---------- */

  function validatePasswords(form, passId, confirmId) {
    var pass = $(passId).value;
    var confirm = $(confirmId).value;
    if (pass.length < 6) { say(formMsg(form), 'Password must be at least 6 characters.', true); return null; }
    if (pass !== confirm) { say(formMsg(form), 'Passwords do not match.', true); return null; }
    return pass;
  }

  var ilForm = document.querySelector('form.lg-form[data-mode="individual-login"]');
  ilForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = formMsg(ilForm);
    var email = $('il_email').value.trim();
    var pass = $('il_pass').value;
    if (!isEmail(email)) return say(msg, 'Enter a valid email address.', true);
    if (!pass) return say(msg, 'Enter your password.', true);
    if (!sb) return say(msg, 'Login is not set up yet.', true);
    var btn = ilForm.querySelector('.lg-submit');
    busy(btn, true);
    say(msg, 'Logging in\u2026');
    try {
      var res = await sb.auth.signInWithPassword({ email: email, password: pass });
      if (res.error) return say(msg, friendlyAuthError(res.error.message), true);
      if ($('il_remember').checked) {
        try { localStorage.setItem('wd_login_email', email); } catch (err) { /* ignore */ }
      }
      state.activeId = res.data.user.id;
      say(msg, '');
      await afterAuth(res.data.user, 'individual-login');
    } catch (err) {
      say(msg, err.message || 'Could not log in. Try again.', true);
    } finally {
      busy(btn, false);
    }
  });

  var isForm = document.querySelector('form.lg-form[data-mode="individual-signup"]');
  isForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = formMsg(isForm);
    var name = $('is_name').value.trim();
    var phone = cleanPhone($('is_phone').value);
    var email = $('is_email').value.trim();
    var pass = validatePasswords(isForm, 'is_pass', 'is_pass2');
    if (name.length < 2) return say(msg, 'Enter your full name.', true);
    if (!/^[6-9]\d{9}$/.test(phone)) return say(msg, 'Enter a valid 10 digit mobile number.', true);
    if (!isEmail(email)) return say(msg, 'Enter a valid email address.', true);
    if (!pass) return;
    if (!$('is_agree').checked) return say(msg, 'Please accept the Terms and Conditions.', true);
    if (!sb) return say(msg, 'Login is not set up yet.', true);
    var btn = isForm.querySelector('.lg-submit');
    busy(btn, true);
    say(msg, 'Creating your account\u2026');
    try {
      var res = await sb.auth.signUp({
        email: email,
        password: pass,
        options: {
          data: { full_name: name, phone: phone, role: 'guest' },
          emailRedirectTo: HERE + '?mode=individual-signup&next=' + encodeURIComponent(NEXT)
        }
      });
      if (res.error) return say(msg, friendlyAuthError(res.error.message), true);
      if (res.data.session && res.data.session.user) {
        state.activeId = res.data.session.user.id;
        say(msg, '');
        await afterAuth(res.data.session.user, 'individual-signup');
      } else {
        say(msg, 'Check your email and confirm your account. Then log in to fill your profile.');
      }
    } catch (err) {
      say(msg, err.message || 'Could not create your account. Try again.', true);
    } finally {
      busy(btn, false);
    }
  });

  var vlForm = document.querySelector('form.lg-form[data-mode="vendor-login"]');
  vlForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = formMsg(vlForm);
    var email = $('vl_email').value.trim();
    var pass = $('vl_pass').value;
    if (!isEmail(email)) return say(msg, 'Enter your business email address.', true);
    if (!pass) return say(msg, 'Enter your password.', true);
    if (!sb) return say(msg, 'Login is not set up yet.', true);
    var btn = vlForm.querySelector('.lg-submit');
    busy(btn, true);
    say(msg, 'Logging in\u2026');
    try {
      var res = await sb.auth.signInWithPassword({ email: email, password: pass });
      if (res.error) return say(msg, friendlyAuthError(res.error.message), true);
      state.activeId = res.data.user.id;
      say(msg, '');
      await afterAuth(res.data.user, 'vendor-login');
    } catch (err) {
      say(msg, err.message || 'Could not log in. Try again.', true);
    } finally {
      busy(btn, false);
    }
  });

  var vsForm = document.querySelector('form.lg-form[data-mode="vendor-signup"]');
  vsForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = formMsg(vsForm);
    var business = $('vs_business').value.trim();
    var owner = $('vs_owner').value.trim();
    var email = $('vs_email').value.trim();
    var phone = cleanPhone($('vs_phone').value);
    var category = $('vs_category').value;
    var pass = validatePasswords(vsForm, 'vs_pass', 'vs_pass2');
    if (business.length < 2) return say(msg, 'Enter your business name.', true);
    if (owner.length < 2) return say(msg, 'Enter the owner full name.', true);
    if (!isEmail(email)) return say(msg, 'Enter a valid business email address.', true);
    if (!/^[6-9]\d{9}$/.test(phone)) return say(msg, 'Enter a valid 10 digit mobile number.', true);
    if (!pass) return;
    if (!category) return say(msg, 'Select a vendor category.', true);
    if (!$('vs_agree').checked) return say(msg, 'Please accept the Terms and Conditions.', true);
    if (!sb) return say(msg, 'Login is not set up yet.', true);
    var btn = vsForm.querySelector('.lg-submit');
    busy(btn, true);
    say(msg, 'Creating your business account\u2026');
    try {
      var res = await sb.auth.signUp({
        email: email,
        password: pass,
        options: {
          data: { full_name: owner, phone: phone, business_name: business, category: category, role: 'vendor' },
          emailRedirectTo: HERE + '?mode=vendor-signup&next=' + encodeURIComponent(NEXT)
        }
      });
      if (res.error) return say(msg, friendlyAuthError(res.error.message), true);
      if (res.data.session && res.data.session.user) {
        state.activeId = res.data.session.user.id;
        say(msg, '');
        await afterAuth(res.data.session.user, 'vendor-signup');
      } else {
        say(msg, 'Check your email and confirm your account. Then use Vendor Login to finish.');
      }
    } catch (err) {
      say(msg, err.message || 'Could not create your business account. Try again.', true);
    } finally {
      busy(btn, false);
    }
  });

  completeForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = formMsg(completeForm);
    if (!state.user || !sb) return say(msg, 'Please log in again.', true);
    var name = $('cp_name').value.trim();
    var phone = cleanPhone($('cp_phone').value);
    var partner = $('cp_partner').value.trim();
    var city = $('cp_city').value.trim();
    var date = $('cp_date').value;
    if (name.length < 2) return say(msg, 'Enter your full name.', true);
    if (!/^[6-9]\d{9}$/.test(phone)) return say(msg, 'Enter a valid 10 digit mobile number.', true);
    if (city.length < 2) return say(msg, 'Enter your city.', true);
    if (date) {
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      if (new Date(date + 'T00:00:00') < today) return say(msg, 'Pick a wedding date from today or later.', true);
    }
    var btn = completeForm.querySelector('.lg-submit');
    busy(btn, true);
    say(msg, 'Saving\u2026');
    try {
      var existing = await getProfile(state.user);
      var payload = {
        id: state.user.id,
        email: state.user.email || '',
        full_name: name,
        partner_name: partner,
        phone: phone,
        city: city,
        wedding_date: date || null,
        role: 'guest',
        updated_at: new Date().toISOString()
      };
      var res = existing
        ? await sb.from('profiles').update({
            full_name: name, partner_name: partner, phone: phone, city: city,
            wedding_date: date || null, updated_at: new Date().toISOString()
          }).eq('id', state.user.id)
        : await sb.from('profiles').insert(payload);
      if (res.error) {
        if (res.error.code === '23505') {
          res = await sb.from('profiles').update({
            full_name: name, partner_name: partner, phone: phone, city: city,
            wedding_date: date || null, updated_at: new Date().toISOString()
          }).eq('id', state.user.id);
        }
        if (res.error) {
          return say(msg, 'Could not save your profile. Run supabase/upgrade-2.sql and upgrade-3.sql in Supabase.', true);
        }
      }
      say(msg, 'Profile saved. Taking you in\u2026');
      state.resetting = false;
      finish();
    } catch (err) {
      say(msg, err.message || 'Could not save your profile. Try again.', true);
    } finally {
      busy(btn, false);
    }
  });

  resetForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = formMsg(resetForm);
    if (!sb) return say(msg, 'Login is not set up yet.', true);
    var pass = validatePasswords(resetForm, 'rs_pass', 'rs_pass2');
    if (!pass) return;
    var btn = resetForm.querySelector('.lg-submit');
    busy(btn, true);
    say(msg, 'Updating password\u2026');
    try {
      var res = await sb.auth.updateUser({ password: pass });
      if (res.error) return say(msg, res.error.message, true);
      say(msg, 'Password updated. Taking you in\u2026');
      state.resetting = false;
      setTimeout(finish, 700);
    } catch (err) {
      say(msg, 'Could not update the password. Try again.', true);
    } finally {
      busy(btn, false);
    }
  });

  function friendlyAuthError(text) {
    text = text || '';
    if (/invalid login credentials/i.test(text)) return 'Email or password is wrong.';
    if (/already registered|already exists/i.test(text)) return 'This email already has an account. Log in instead.';
    if (/password/i.test(text) && /6|short|least/i.test(text)) return 'Password must be at least 6 characters.';
    if (/rate limit|too many/i.test(text)) return 'Too many tries. Wait a minute and try again.';
    if (/email/i.test(text) && /invalid|valid/i.test(text)) return 'Enter a valid email address.';
    return text || 'Something went wrong. Try again.';
  }

  /* ---------- Other clicks ---------- */

  cards.forEach(function (card) {
    card.addEventListener('click', function () {
      if (state.activeId) {
        /* Logged in user wants to switch: log out first. */
        sb.auth.signOut().then(function () {
          state.activeId = null;
          state.user = null;
          setMode(card.getAttribute('data-mode'));
        });
        return;
      }
      state.resetting = false;
      setMode(card.getAttribute('data-mode'));
    });
  });

  document.querySelectorAll('[data-go]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      state.resetting = false;
      setMode(btn.getAttribute('data-go'));
    });
  });

  document.querySelectorAll('[data-google]').forEach(function (btn) {
    btn.addEventListener('click', function () { google(btn.getAttribute('data-google')); });
  });

  document.querySelectorAll('.lg-show').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = $(btn.getAttribute('data-show'));
      if (!input) return;
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Hide' : 'Show';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });

  document.querySelectorAll('.lg-forgot').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      var form = btn.closest('form');
      var msg = formMsg(form);
      var emailInput = form.querySelector('input[type="email"]');
      var email = emailInput ? emailInput.value.trim() : '';
      if (!isEmail(email)) {
        say(msg, 'Enter your email above first. Then tap Forgot Password.', true);
        if (emailInput) emailInput.focus();
        return;
      }
      if (!sb) return say(msg, 'Login is not set up yet.', true);
      say(msg, 'Sending reset link\u2026');
      try {
        var res = await sb.auth.resetPasswordForEmail(email, {
          redirectTo: HERE + '?mode=reset&next=' + encodeURIComponent(NEXT)
        });
        if (res.error) return say(msg, res.error.message, true);
        say(msg, 'Check your email for the password reset link.');
      } catch (err) {
        say(msg, 'Could not send the reset link. Try again.', true);
      }
    });
  });

  document.querySelectorAll('[data-logout]').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      if (sb) await sb.auth.signOut();
      state.activeId = null;
      state.user = null;
      setMode('individual-login');
    });
  });

  $('vendorHomeBtn').addEventListener('click', finish);

  /* ---------- Start ---------- */

  var savedEmail = '';
  try { savedEmail = localStorage.getItem('wd_login_email') || ''; } catch (e) { savedEmail = ''; }
  if (savedEmail && !$('il_email').value) $('il_email').value = savedEmail;

  if (!sb) {
    setMode(state.mode);
    say(formMsg(currentForm()), 'Login is not set up yet. Check js/supabase-config.js.', true);
    return;
  }

  if (state.resetting) showReset(); else setMode(state.mode);

  sb.auth.getSession().then(function (res) {
    var user = res && res.data && res.data.session && res.data.session.user;
    if (user) handleSession(user, modeParam);
  });

  sb.auth.onAuthStateChange(function (event, session) {
    if (event === 'PASSWORD_RECOVERY') { showReset(); return; }
    if (event === 'SIGNED_OUT') { state.activeId = null; state.user = null; return; }
    var user = session && session.user;
    if (user) handleSession(user, modeParam);
  });
})();
