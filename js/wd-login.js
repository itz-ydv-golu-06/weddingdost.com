/* Login with Google or an emailed link (Supabase Auth). Shared by all pages that have the login dialog. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var sb = window.WD_SB;
  var dialog = $('loginDialog');
  var button = $('loginBtn');
  var msg = $('loginMsg');
  var user = null;

  function say(text, isError) {
    msg.textContent = text;
    msg.classList.toggle('error', !!isError);
  }

  function render() {
    var label = user ? (user.email || 'Account').split('@')[0].slice(0, 14) : 'Log in';
    button.textContent = label;
    button.setAttribute('aria-label', user ? 'Account, logged in as ' + user.email : 'Log in');
    $('loginStepEmail').hidden = !!user;
    $('loginStepAccount').hidden = !user;
    $('loginTitle').textContent = user ? 'Your account' : 'Log in';
    $('accountEmail').textContent = user ? user.email : '';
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

  button.addEventListener('click', open);
  $('loginClose').addEventListener('click', close);
  dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });

  $('googleBtn').addEventListener('click', async function () {
    if (!sb) return say('Login is not set up yet.', true);
    say('Opening Google\u2026');
    var res = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back() } });
    if (res.error) say(res.error.message, true);
  });

  $('loginForm').addEventListener('submit', async function (e) {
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

  $('logoutBtn').addEventListener('click', async function () {
    var res = await sb.auth.signOut();
    if (res.error) return say(res.error.message, true);
    user = null;
    render();
    close();
  });

  window.WD_LOGIN = { open: open };
  render();
  if (sb) sb.auth.onAuthStateChange(function (event, session) {
    user = session && session.user || null;
    render();
  });
})();
