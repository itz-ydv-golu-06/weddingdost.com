/* Login with Google or an emailed link (Supabase Auth). Shared by all pages that have the login dialog. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var sb = window.WD_SB;
  var dialog = $('loginDialog');
  var button = $('loginBtn');
  var msg = $('loginMsg');
  if (!dialog || !button) return;
  var user = null;

  /* Site root, so the "My profile" link works from any folder. */
  var ROOT = '../';
  try {
    var src = (document.currentScript && document.currentScript.src) || '';
    if (src) ROOT = new URL('../', src).href;
  } catch (e) { /* keep relative */ }
  var ACCOUNT_URL = ROOT + 'account/';
  var LOGIN_URL = ROOT + 'login/';
  var ON_ACCOUNT = /\/account\/(index\.html)?$/i.test(location.pathname);

  var profileLink = document.createElement('a');
  profileLink.className = 'btn btn-maroon';
  profileLink.id = 'profileLink';
  profileLink.href = ACCOUNT_URL;
  profileLink.textContent = 'My profile';
  var DASHBOARD_URL = ROOT + 'vendors/dashboard/';
  function setProfileLinkHref(role) {
    var vendor = role === 'vendor';
    profileLink.href = vendor ? DASHBOARD_URL : ACCOUNT_URL;
    profileLink.textContent = vendor ? 'Vendor dashboard' : 'My profile';
  }
  var logoutBtn = $('logoutBtn');
  if (logoutBtn && logoutBtn.parentNode) logoutBtn.parentNode.insertBefore(profileLink, logoutBtn);

  function say(text, isError) {
    if (!msg) return;
    msg.textContent = text;
    msg.classList.toggle('error', !!isError);
  }

  function render() {
    var avatar = user ? (((user.user_metadata && (user.user_metadata.avatar_url || user.user_metadata.picture)) || '')) : '';
    button.classList.toggle('has-avatar', !!user);
    button.setAttribute('aria-label', user ? 'Your account' : 'Log in');
    if (user) {
      button.innerHTML = avatar
        ? '<img class="nav-avatar" src="' + String(avatar).replace(/"/g, '&quot;') + '" alt="" referrerpolicy="no-referrer" />'
        : '<span class="nav-avatar nav-avatar-fallback" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6z" fill="currentColor"/></svg></span>';
    } else {
      button.textContent = 'Log in';
    }
    if ($('loginStepEmail')) $('loginStepEmail').hidden = !!user;
    if ($('loginStepAccount')) $('loginStepAccount').hidden = !user;
    if ($('loginTitle')) $('loginTitle').textContent = user ? 'Your account' : 'Log in';
    if ($('accountEmail')) $('accountEmail').textContent = user ? user.email : '';
    if (fullLink) fullLink.hidden = !!user;
  }

  function open() {
    say('');
    render();
    if (dialog.open) return;
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
  }

  function close() {
    if (dialog.close && dialog.open) dialog.close(); else dialog.removeAttribute('open');
  }

  /* Where Google and the email link send the visitor back to: this same page. */
  function back() { return location.origin + location.pathname + location.search; }

  /* After login, send a guest with no profile to the profile form. */
  var checked = false;
  async function checkProfile() {
    if (!sb || !user || checked) return;
    checked = true;
    if (ON_ACCOUNT || /\/(admin|developer)\//i.test(location.pathname)) return;
    try {
      var res = await sb.from('profiles').select('id, role').eq('id', user.id).maybeSingle();
      if (!res.error && res.data) {
        setProfileLinkHref(res.data.role);
        if (res.data.role === 'vendor' && !/\/vendors\/dashboard\//i.test(location.pathname)) return;
      }
      if (!res.error && !res.data) location.href = ACCOUNT_URL + '?welcome=1';
    } catch (e) { /* table not set up yet */ }
  }

  button.addEventListener('click', function () {
    /* Logged out: open the full login page. */
    if (!user) {
      location.href = LOGIN_URL + '?next=' + encodeURIComponent(location.pathname + location.search);
      return;
    }
    open();
  });
  if ($('loginClose')) $('loginClose').addEventListener('click', close);
  dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });

  if ($('googleBtn')) $('googleBtn').addEventListener('click', async function () {
    if (!sb) return say('Login is not set up yet.', true);
    say('Opening Google\u2026');
    var res = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back() } });
    if (res.error) say(res.error.message, true);
  });

  if ($('loginForm')) $('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    if (user) return;
    var email = $('loginEmail').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return say('Enter a valid email address.', true);
    if (!sb) return say('Login is not set up yet.', true);
    var send = $('loginSendBtn');
    send.disabled = true;
    say('Sending\u2026');
    try {
      var res = await sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: back() } });
      if (res.error) say(res.error.message, true);
      else say('Check your email and tap the sign-in link.');
    } catch (err) {
      say('Could not send the link. Try again.', true);
    } finally {
      send.disabled = false;
    }
  });

  if (logoutBtn) logoutBtn.addEventListener('click', async function () {
    var res = await sb.auth.signOut();
    if (res.error) return say(res.error.message, true);
    user = null;
    checked = false;
    render();
    close();
  });

  /* Link to the full login and sign up page. */
  var fullLink = document.createElement('a');
  fullLink.id = 'loginFullLink';
  fullLink.href = LOGIN_URL;
  fullLink.textContent = 'Open full login page';
  fullLink.style.cssText = 'display:block;text-align:center;font-size:13px;font-weight:600;color:#832342;text-decoration:underline;';
  if (msg && msg.parentNode) msg.parentNode.insertBefore(fullLink, msg);

  window.WD_LOGIN = { open: open, accountUrl: ACCOUNT_URL, dashboardUrl: DASHBOARD_URL, loginUrl: LOGIN_URL };
  render();
  if (sb) {
    sb.auth.getSession().then(function (res) {
      user = (res && res.data && res.data.session && res.data.session.user) || null;
      render();
      checkProfile();
    });
    sb.auth.onAuthStateChange(function (event, session) {
      user = (session && session.user) || null;
      if (user) checked = false;
      render();
      if (user) setTimeout(checkProfile, 0);
    });
  }
})();
