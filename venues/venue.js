/* Venue details page: fills the page with one venue from venue-data.js, based on the ?venue= URL value. */
(function () {
  'use strict';

  var API_BASE = (window.WD_CONFIG && window.WD_CONFIG.apiBase) ||
    (location.protocol !== 'file:' && location.port === '5173' ? 'http://127.0.0.1:8787' : '');

  var IMG = '../assets/img/';
  var VENUES = window.WD_VENUES || [];
  var $ = function (id) { return document.getElementById(id); };

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function rupees(n) { return '\u20B9' + Number(n).toLocaleString('en-IN'); }

  function maskPhone(p) {
    return '+91 ' + p.slice(0, 2) + '\u2022\u2022\u2022 \u2022\u2022' + p.slice(-3);
  }

  async function api(path, opts) {
    opts = opts || {};
    var headers = Object.assign({}, opts.headers || {});
    var init = { method: opts.method || 'GET', headers: headers, credentials: 'include' };
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    var res;
    try {
      res = await fetch(API_BASE + path, init);
    } catch (e) {
      var netErr = new Error('Cannot reach the server. Check your connection and try again.');
      netErr.code = 'NETWORK';
      netErr.status = 0;
      throw netErr;
    }
    var data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      var msg = data && data.error && data.error.message ? data.error.message : 'Something went wrong. Try again.';
      var err = new Error(msg);
      err.status = res.status;
      err.code = data && data.error ? data.error.code : '';
      throw err;
    }
    return data || {};
  }

  /* ---------- Find the venue from the URL ---------- */

  var slug = '';
  try { slug = (new URLSearchParams(location.search).get('venue') || '').toLowerCase(); } catch (e) { slug = ''; }
  var venue = VENUES.filter(function (v) { return v.slug === slug; })[0] || null;

  var venueRoot = $('venueRoot');
  var venueMissing = $('venueMissing');

  function renderVenue(v) {
    document.title = v.name + ' — ' + v.city + ' | WeddingDost';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', v.name + ' in ' + v.city + ': photos, prices, capacity, packages and reviews. Book on WeddingDost.');

    $('crumbCity').textContent = 'Wedding Venues in ' + v.city;
    $('crumbCity').setAttribute('href', './');
    $('crumbName').textContent = v.name;
    $('venueName').textContent = v.name;
    $('venueLoc').textContent = v.city + ', ' + v.state;
    $('venueRating').textContent = '\u2605 ' + v.rating.toFixed(1) + ' \u00B7 ' + v.reviews + ' reviews';

    var g = v.gallery;
    $('photoMain').src = IMG + g[0];
    $('photoMain').alt = v.name + ' photo 1';
    $('photoSide1').src = IMG + g[1];
    $('photoSide1').alt = v.name + ' photo 2';
    $('photoSide2').src = IMG + g[2];
    $('photoSide2').alt = v.name + ' photo 3';
    $('photoCounter').textContent = '1 / ' + v.photos;
    $('viewAllPhotos').textContent = 'View all ' + v.photos + ' photos';

    $('platePrice').textContent = rupees(v.plate) + ' per plate';
    $('rentalPrice').textContent = 'Venue rental from ' + rupees(v.rental);

    $('gType').textContent = v.typeLabel;
    $('gIndoor').textContent = v.indoor ? 'Up to ' + v.indoor + ' guests' : 'Not available';
    $('gOutdoor').textContent = v.outdoor ? 'Up to ' + v.outdoor + ' guests' : 'Not available';
    $('gRooms').textContent = v.rooms ? v.rooms + ' rooms' : 'No rooms on site';

    $('aboutText').textContent = v.about;
    $('facilityList').innerHTML = v.venueFacilities.map(function (f) {
      return '<li>' + escapeHtml(f) + '</li>';
    }).join('');
    $('cateringList').innerHTML = v.cateringPolicies.map(function (c) {
      return '<li>' + escapeHtml(c) + '</li>';
    }).join('');
    $('accomText').textContent = v.accommodationText;

    $('capBody').innerHTML = v.capacityRows.map(function (r) {
      return '<tr><td>' + escapeHtml(r.label) + '</td><td>' + escapeHtml(r.indoor) + '</td><td>' + escapeHtml(r.outdoor) + '</td></tr>';
    }).join('');

    $('packageList').innerHTML = v.packages.map(function (p) {
      return '<div class="vd-pkg">' +
        '<h3>' + escapeHtml(p.name) + '</h3>' +
        '<span class="vd-pkg-price">' + rupees(p.price) + ' per plate</span>' +
        '<p>' + escapeHtml(p.guests) + ' \u00B7 ' + escapeHtml(p.desc) + '</p>' +
      '</div>';
    }).join('');

    $('reviewList').innerHTML = v.guestReviews.map(function (r) {
      return '<article class="vd-review">' +
        '<p class="vd-stars" aria-label="5 out of 5 stars">\u2605\u2605\u2605\u2605\u2605</p>' +
        '<blockquote>\u201C' + escapeHtml(r.text) + '\u201D</blockquote>' +
        '<cite>' + escapeHtml(r.who) + ' \u00B7 ' + escapeHtml(r.event) + ' \u00B7 ' + escapeHtml(r.date) + '</cite>' +
      '</article>';
    }).join('');

    $('faqList').innerHTML = v.faqs.map(function (f) {
      return '<div class="vd-faq"><h3>' + escapeHtml(f.q) + '</h3><p>' + escapeHtml(f.a) + '</p></div>';
    }).join('');

    $('photoTitle').textContent = v.name + ' \u2014 ' + v.photos + ' photos';
    $('photoGrid').innerHTML = g.map(function (name, i) {
      return '<img src="' + IMG + escapeHtml(name) + '" alt="' + escapeHtml(v.name) + ' photo ' + (i + 1) + '" loading="lazy" />';
    }).join('');

    var sim = VENUES.filter(function (x) {
      return x.slug !== v.slug && (x.type === v.type || x.city === v.city);
    });
    sim.sort(function (a, b) {
      var typeA = a.type === v.type ? 1 : 0;
      var typeB = b.type === v.type ? 1 : 0;
      return typeB - typeA || Math.abs(b.rating - v.rating) - Math.abs(a.rating - v.rating);
    });
    $('similarList').innerHTML = sim.slice(0, 3).map(function (x) {
      return '<a class="vd-sim-card" href="venue.html?venue=' + encodeURIComponent(x.slug) + '">' +
        '<span class="vd-sim-img"><img src="' + IMG + escapeHtml(x.img) + '" alt="' + escapeHtml(x.name) + '" loading="lazy" /></span>' +
        '<h3>' + escapeHtml(x.name) + '</h3>' +
        '<p>' + escapeHtml(x.city) + ', ' + escapeHtml(x.state) + '</p>' +
        '<p class="vd-sim-price">From ' + rupees(x.plate) + ' per plate</p>' +
      '</a>';
    }).join('');
  }

  /* ---------- Photo dialog ---------- */

  var photoDialog = $('photoDialog');
  function closePhotoDialog() {
    if (typeof photoDialog.close === 'function' && photoDialog.open) photoDialog.close();
    else photoDialog.removeAttribute('open');
  }
  $('viewAllPhotos').addEventListener('click', function () {
    if (typeof photoDialog.showModal === 'function') photoDialog.showModal();
    else photoDialog.setAttribute('open', '');
    $('photoClose').focus();
  });
  $('photoClose').addEventListener('click', closePhotoDialog);
  photoDialog.addEventListener('click', function (e) { if (e.target === photoDialog) closePhotoDialog(); });
  photoDialog.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePhotoDialog(); });

  /* ---------- Quote form ---------- */

  var quoteForm = $('quoteForm');
  var quoteMsg = $('quoteMsg');

  function quoteError(text) {
    quoteMsg.textContent = text;
    quoteMsg.classList.add('error');
  }

  quoteForm.addEventListener('submit', function (e) {
    e.preventDefault();
    quoteMsg.classList.remove('error');
    var date = $('qDate').value;
    var guests = Number($('qGuests').value);
    var name = $('qName').value.trim();
    var phone = $('qPhone').value.replace(/\D/g, '');
    if (!date) return quoteError('Pick your wedding date.');
    if (!guests || guests < 10 || guests > 5000) return quoteError('Enter a guest count between 10 and 5000.');
    if (name.length < 2) return quoteError('Enter your full name.');
    if (!/^[6-9]\d{9}$/.test(phone)) return quoteError('Enter a valid 10 digit mobile number.');
    var before = new Date();
    before.setHours(0, 0, 0, 0);
    if (new Date(date + 'T00:00:00') < before) return quoteError('Pick a date from today or later.');
    quoteMsg.textContent = 'Request ready. Dost AI will send it to ' + venue.name + '. Press Send in the chat.';
    openChat('I want a quote from ' + venue.name + ', ' + venue.city + ', for ' + guests + ' guests on ' + date + '. Name: ' + name + '. Phone: +91 ' + phone + '.');
  });

  /* ---------- Page start ---------- */

  if (venue) {
    renderVenue(venue);
  } else {
    venueRoot.hidden = true;
    venueMissing.hidden = false;
    document.title = 'Venue not found \u2014 WeddingDost';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', 'This venue is not on our list. See all wedding venues on WeddingDost.');
  }

  /* ---------- Header: menu ---------- */

  var menuBtn = $('menuBtn');
  var mainNav = $('mainNav');
  menuBtn.addEventListener('click', function () {
    var open = mainNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  mainNav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      mainNav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', 'Open menu');
    });
  });

  /* ---------- Login (phone OTP) ---------- */

  var auth = { user: null };
  var loginBtn = $('loginBtn');
  var loginDialog = $('loginDialog');
  var loginForm = $('loginForm');
  var loginStepPhone = $('loginStepPhone');
  var loginStepCode = $('loginStepCode');
  var loginStepAccount = $('loginStepAccount');
  var loginPhone = $('loginPhone');
  var loginCode = $('loginCode');
  var loginHint = $('loginHint');
  var loginMsg = $('loginMsg');
  var loginTitle = $('loginTitle');
  var loginLead = $('loginLead');
  var loginSendBtn = $('loginSendBtn');
  var loginVerifyBtn = $('loginVerifyBtn');
  var accountPhone = $('accountPhone');
  var loginBusy = false;
  var loginStep = 'phone';
  var loginPhoneValue = '';

  function updateLoginButton() {
    if (auth.user) {
      loginBtn.textContent = maskPhone(auth.user.phone);
      loginBtn.setAttribute('aria-label', 'Account, logged in as ' + maskPhone(auth.user.phone));
    } else {
      loginBtn.textContent = 'Login';
      loginBtn.setAttribute('aria-label', 'Log in');
    }
  }

  function setLoginStep(step) {
    loginStep = step;
    loginStepPhone.hidden = step !== 'phone';
    loginStepCode.hidden = step !== 'code';
    loginStepAccount.hidden = step !== 'account';
    if (step === 'phone') {
      loginTitle.textContent = 'Log in';
      loginLead.textContent = 'We will text you a 6 digit code.';
    } else if (step === 'code') {
      loginTitle.textContent = 'Enter the code';
      loginLead.textContent = 'We sent a 6 digit code to ' + maskPhone(loginPhoneValue) + '.';
    } else {
      loginTitle.textContent = 'Your account';
      loginLead.textContent = 'You are logged in on this device.';
      accountPhone.textContent = maskPhone(auth.user.phone);
    }
    loginMsg.textContent = '';
    loginMsg.classList.remove('error');
  }

  function openLogin() {
    if (loginDialog.open) return;
    if (typeof loginDialog.showModal === 'function') loginDialog.showModal();
    else loginDialog.setAttribute('open', '');
    if (auth.user) {
      setLoginStep('account');
      $('logoutBtn').focus();
    } else {
      setLoginStep('phone');
      loginPhone.value = loginPhoneValue;
      loginPhone.focus();
    }
  }

  function closeLogin() {
    if (typeof loginDialog.close === 'function' && loginDialog.open) loginDialog.close();
    else loginDialog.removeAttribute('open');
  }

  async function requestCode() {
    var phone = loginPhone.value.replace(/\D/g, '');
    loginMsg.classList.remove('error');
    if (!/^[6-9]\d{9}$/.test(phone)) {
      loginMsg.textContent = 'Enter a 10 digit mobile number.';
      loginMsg.classList.add('error');
      return;
    }
    loginBusy = true;
    loginSendBtn.disabled = true;
    loginMsg.textContent = 'Sending code\u2026';
    try {
      var data = await api('/api/auth/otp', { method: 'POST', body: { phone: phone } });
      loginPhoneValue = phone;
      loginCode.value = '';
      if (data.devCode) loginCode.value = data.devCode;
      setLoginStep('code');
      loginLead.textContent = 'We sent a 6 digit code to ' + maskPhone(loginPhoneValue) + '.';
      loginHint.textContent = data.devCode ? 'Dev mode: SMS is not set up. Your code is ' + data.devCode + '.' : '';
      loginCode.focus();
    } catch (err) {
      loginMsg.textContent = err.message;
      loginMsg.classList.add('error');
    } finally {
      loginBusy = false;
      loginSendBtn.disabled = false;
    }
  }

  async function verifyCode() {
    var code = loginCode.value.replace(/\D/g, '');
    loginMsg.classList.remove('error');
    if (code.length !== 6) {
      loginMsg.textContent = 'Enter the 6 digit code.';
      loginMsg.classList.add('error');
      return;
    }
    loginBusy = true;
    loginVerifyBtn.disabled = true;
    loginMsg.textContent = 'Checking code\u2026';
    try {
      var data = await api('/api/auth/verify', { method: 'POST', body: { phone: loginPhoneValue, code: code } });
      auth.user = data.user;
      loginPhone.value = '';
      loginPhoneValue = '';
      updateLoginButton();
      closeLogin();
    } catch (err) {
      loginMsg.textContent = err.message;
      loginMsg.classList.add('error');
    } finally {
      loginBusy = false;
      loginVerifyBtn.disabled = false;
    }
  }

  loginBtn.addEventListener('click', openLogin);
  $('loginClose').addEventListener('click', closeLogin);
  loginDialog.addEventListener('click', function (e) { if (e.target === loginDialog) closeLogin(); });
  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (loginBusy) return;
    if (loginStep === 'phone') requestCode();
    else if (loginStep === 'code') verifyCode();
  });
  $('loginResendBtn').addEventListener('click', function () {
    if (loginBusy) return;
    loginPhone.value = loginPhoneValue;
    requestCode();
  });
  $('logoutBtn').addEventListener('click', async function () {
    loginMsg.classList.remove('error');
    loginMsg.textContent = 'Logging out\u2026';
    try {
      await api('/api/auth/logout', { method: 'POST' });
      auth.user = null;
      updateLoginButton();
      closeLogin();
    } catch (err) {
      loginMsg.textContent = err.message;
      loginMsg.classList.add('error');
    }
  });

  api('/api/auth/me').then(function (data) {
    auth.user = data.user || null;
    updateLoginButton();
  }).catch(function () { updateLoginButton(); });

  /* ---------- App link form ---------- */

  var appForm = $('appForm');
  var appMsg = $('appMsg');
  var appBtn = appForm.querySelector('button[type="submit"]');
  appForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var phone = $('phone').value.replace(/\D/g, '');
    appMsg.classList.remove('error');
    if (!/^[6-9]\d{9}$/.test(phone)) {
      appMsg.textContent = 'Enter a 10 digit mobile number.';
      appMsg.classList.add('error');
      return;
    }
    appBtn.disabled = true;
    appMsg.textContent = 'Sending\u2026';
    try {
      var data = await api('/api/app-link', { method: 'POST', body: { phone: phone } });
      appMsg.textContent = data.dev
        ? 'Dev mode: SMS is not set up. The link request for ' + maskPhone(phone) + ' is saved.'
        : 'Sent. Check your messages at ' + maskPhone(phone) + '.';
      appForm.reset();
    } catch (err) {
      appMsg.textContent = err.message;
      appMsg.classList.add('error');
    } finally {
      appBtn.disabled = false;
    }
  });

  /* ---------- Dost AI chat ---------- */

  var chatBtn = $('chatBtn');
  var chatWidget = $('chatWidget');
  var chatLog = $('chatLog');
  var chatForm = $('chatForm');
  var chatInput = $('chatInput');
  var chatSendBtn = chatForm.querySelector('button[type="submit"]');
  var chatThread = null;
  try { chatThread = JSON.parse(localStorage.getItem('wd_chat') || 'null'); } catch (e) { chatThread = null; }
  var chatBusy = false;

  function saveChatThread() {
    try {
      if (chatThread) localStorage.setItem('wd_chat', JSON.stringify(chatThread));
      else localStorage.removeItem('wd_chat');
    } catch (e) { /* storage blocked */ }
  }

  function appendChat(cls, text) {
    var p = document.createElement('p');
    p.className = cls;
    p.textContent = text;
    chatLog.appendChild(p);
    chatLog.scrollTop = chatLog.scrollHeight;
    return p;
  }

  function openChat(prefill) {
    chatWidget.hidden = false;
    if (prefill) chatInput.value = prefill;
    chatInput.focus();
    chatWidget.scrollIntoView({ block: 'nearest' });
  }

  function localReplyFor(text) {
    var t = text.toLowerCase();
    if (t.indexOf('quote') !== -1 || t.indexOf('price') !== -1 || t.indexOf('cost') !== -1 || t.indexOf('budget') !== -1) {
      return 'As a simple rule, keep the venue at 25 to 30 percent of your total budget. Use the Venues page to compare starting prices per plate and venue rental.';
    }
    if (t.indexOf('guest') !== -1) {
      return 'Check your guest count first, then use the Guest Capacity filter on the Venues page to see venues that can hold everyone.';
    }
    if (t.indexOf('venue') !== -1 || t.indexOf('hall') !== -1 || t.indexOf('resort') !== -1) {
      return 'Ask about per plate price, decor rules, parking and the time slot before you book a venue.';
    }
    return 'I can help with venue budgets, shortlists and guest counts. Try asking "How much should a venue cost?"';
  }

  async function ensureThread(forceNew) {
    if (chatThread && chatThread.threadId && !forceNew) return chatThread;
    var data = await api('/api/chat/threads', { method: 'POST' });
    chatThread = { threadId: data.threadId, guestToken: data.guestToken || '' };
    saveChatThread();
    return chatThread;
  }

  async function postChat(thread, text) {
    var headers = thread.guestToken ? { 'X-Guest-Token': thread.guestToken } : {};
    return api('/api/chat/threads/' + thread.threadId + '/messages', {
      method: 'POST',
      headers: headers,
      body: { message: text }
    });
  }

  async function sendChat(text) {
    appendChat('user', text);
    var pending = appendChat('bot', '\u2026');
    chatInput.value = '';
    chatBusy = true;
    chatInput.disabled = true;
    chatSendBtn.disabled = true;
    try {
      var thread = await ensureThread(false);
      var data;
      try {
        data = await postChat(thread, text);
      } catch (err) {
        if (err.status === 404 || err.status === 403) {
          chatThread = null;
          saveChatThread();
          thread = await ensureThread(true);
          data = await postChat(thread, text);
        } else {
          throw err;
        }
      }
      pending.textContent = data.reply;
    } catch (err) {
      if (err.code === 'NETWORK') {
        pending.textContent = localReplyFor(text);
      } else {
        pending.textContent = err.message || 'Dost AI is not available right now. Try again.';
        pending.classList.add('error');
      }
    } finally {
      chatBusy = false;
      chatInput.disabled = false;
      chatSendBtn.disabled = false;
      chatInput.focus();
      chatLog.scrollTop = chatLog.scrollHeight;
    }
  }

  chatBtn.addEventListener('click', function () {
    chatWidget.hidden = !chatWidget.hidden;
    if (!chatWidget.hidden) chatInput.focus();
  });
  $('chatClose').addEventListener('click', function () {
    chatWidget.hidden = true;
    chatBtn.focus();
  });
  chatForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = chatInput.value.trim();
    if (!text || chatBusy) return;
    sendChat(text);
  });
})();
