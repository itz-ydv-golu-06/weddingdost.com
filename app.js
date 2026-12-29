/* WeddingDost — vendor search, phone login, reviews, app link and chat. Talks to the API in server/. */
(function () {
  'use strict';

  /* The API runs on the same origin when the Node server serves this page. On port 5173 (plain static server) use the local API. */
  var API_BASE = (window.WD_CONFIG && window.WD_CONFIG.apiBase) ||
    (location.protocol !== 'file:' && location.port === '5173' ? 'http://127.0.0.1:8787' : '');

  /* Same 12 vendors as the server seed. Used only when the API cannot be reached (for example on a static host). */
  var FALLBACK_VENDORS = [
    { slug: 'royal-garden-banquets', name: 'Royal Garden Banquets', category: 'Venues', city: 'Delhi NCR', price: 1800, unit: 'per plate', rating: 4.8, reviews: 212 },
    { slug: 'palace-courtyard-lawns', name: 'Palace Courtyard Lawns', category: 'Venues', city: 'Jaipur', price: 2500, unit: 'per plate', rating: 4.9, reviews: 176 },
    { slug: 'candid-clicks-studio', name: 'Candid Clicks Studio', category: 'Photographers', city: 'Mumbai', price: 65000, unit: 'per day', rating: 4.7, reviews: 148 },
    { slug: 'shutter-stories', name: 'Shutter Stories', category: 'Photographers', city: 'Bengaluru', price: 52000, unit: 'per day', rating: 4.8, reviews: 121 },
    { slug: 'glow-by-naina', name: 'Glow by Naina', category: 'Makeup', city: 'Delhi NCR', price: 28000, unit: 'bridal package', rating: 4.9, reviews: 203 },
    { slug: 'blush-bridal-studio', name: 'Blush Bridal Studio', category: 'Makeup', city: 'Pune', price: 22000, unit: 'bridal package', rating: 4.6, reviews: 97 },
    { slug: 'phool-mandap-decor', name: 'Phool Mandap Decor', category: 'Decorators', city: 'Jaipur', price: 150000, unit: 'onwards', rating: 4.8, reviews: 139 },
    { slug: 'dream-drapes-events', name: 'Dream Drapes Events', category: 'Decorators', city: 'Hyderabad', price: 120000, unit: 'onwards', rating: 4.7, reviews: 88 },
    { slug: 'ink-and-vows-cards', name: 'Ink & Vows Cards', category: 'Invitations', city: 'Lucknow', price: 85, unit: 'per card', rating: 4.7, reviews: 74 },
    { slug: 'petal-press-invites', name: 'Petal Press Invites', category: 'Invitations', city: 'Bengaluru', price: 110, unit: 'per card', rating: 4.6, reviews: 63 },
    { slug: 'henna-by-kavya', name: 'Henna by Kavya', category: 'Mehndi', city: 'Mumbai', price: 12000, unit: 'bridal', rating: 4.9, reviews: 165 },
    { slug: 'mehendi-kaar', name: 'Mehendi Kaar', category: 'Mehndi', city: 'Delhi NCR', price: 9000, unit: 'bridal', rating: 4.5, reviews: 58 }
  ];

  var grid = document.getElementById('vendorGrid');

  /* ---------- API helper ---------- */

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

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function maskPhone(p) {
    return '+91 ' + p.slice(0, 2) + '\u2022\u2022\u2022 \u2022\u2022' + p.slice(-3);
  }

  /* ---------- Home featured vendors: six only. The full list lives on the All Vendors page. ---------- */

  var FEATURED = [
    { name: 'Royal Garden Banquets', category: 'Venues', city: 'Delhi NCR', price: 1800, unit: 'per plate', rating: 4.8, reviews: 212 },
    { name: 'Candid Clicks Studio', category: 'Photographers', city: 'Mumbai', price: 65000, unit: 'per day', rating: 4.7, reviews: 148 },
    { name: 'Glow by Naina', category: 'Makeup', city: 'Delhi NCR', price: 28000, unit: 'bridal package', rating: 4.9, reviews: 203 },
    { name: 'Phool Mandap Decor', category: 'Decorators', city: 'Jaipur', price: 150000, unit: 'onwards', rating: 4.8, reviews: 139 },
    { name: 'Saffron Kitchen', category: 'Caterers', city: 'New Delhi', price: 800, unit: 'per plate', rating: 4.7, reviews: 310 },
    { name: 'Henna by Kavya', category: 'Mehndi', city: 'Mumbai', price: 12000, unit: 'bridal', rating: 4.9, reviews: 165 }
  ];

  var CAT_IMG = {
    Venues: 'assets/img/venue-heritage.jpg',
    Photographers: 'assets/img/vendor-photographer.jpg',
    Makeup: 'assets/img/vendor-makeup.jpg',
    Decorators: 'assets/img/vendor-decorator.jpg',
    Caterers: 'assets/img/vendor-caterer.jpg',
    Mehndi: 'assets/img/cat-mehndi.jpg'
  };
  var CAT_LABEL = {
    Venues: 'Venue',
    Photographers: 'Photographer',
    Makeup: 'Makeup Artist',
    Decorators: 'Decorator',
    Caterers: 'Caterer',
    Mehndi: 'Mehndi Artist'
  };

  function formatPrice(v) {
    return '\u20B9' + Number(v.price).toLocaleString('en-IN') + ' <small>' + escapeHtml(v.unit) + '</small>';
  }

  function cardHtml(v) {
    var img = CAT_IMG[v.category] || 'assets/img/cat-venues.jpg';
    var label = CAT_LABEL[v.category] || v.category;
    return (
      '<article class="vendor-card">' +
        '<div class="vendor-photo">' +
          '<img src="' + img + '" alt="' + escapeHtml(v.name) + '" loading="lazy" />' +
          '<span class="verified">Verified</span>' +
          '<span class="vendor-like" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#i-heart"/></svg></span>' +
        '</div>' +
        '<p class="vendor-cat">' + escapeHtml(label) + '</p>' +
        '<h3>' + escapeHtml(v.name) + '</h3>' +
        '<p class="vendor-meta">' + escapeHtml(v.city) + ', India</p>' +
        '<p class="vendor-rating"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>' + Number(v.rating).toFixed(1) + ' \u00B7 ' + Number(v.reviews) + ' reviews</p>' +
        '<p class="vendor-price">Starting from ' + formatPrice(v) + '</p>' +
        '<a class="card-btn profile-btn" href="vendors/">View Profile</a>' +
      '</article>'
    );
  }

  function renderFeatured() {
    if (!grid) return;
    grid.innerHTML = FEATURED.map(cardHtml).join('');
  }

  /* Hero search sends the choice to the All Vendors page. */
  var heroForm = document.getElementById('heroSearch');
  heroForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var category = document.getElementById('vendorType').value;
    var city = document.getElementById('citySelect').value;
    if (category === 'Venues') {
      location.href = 'venues/';
      return;
    }
    var params = new URLSearchParams();
    if (category) params.set('category', category);
    if (city) params.set('city', city);
    var query = params.toString();
    location.href = 'vendors/' + (query ? '?' + query : '');
  });

  /* Mobile menu */
  var menuBtn = document.getElementById('menuBtn');
  var mainNav = document.getElementById('mainNav');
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

  /* Highlight current section in nav */
  var navLinks = Array.prototype.slice.call(mainNav.querySelectorAll('a'));
  var sections = navLinks.map(function (a) {
    var href = a.getAttribute('href') || '';
    return href.charAt(0) === '#' ? document.querySelector(href) : null;
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        navLinks.forEach(function (a) {
          if ((a.getAttribute('href') || '').charAt(0) === '#') a.classList.toggle('is-current', a.getAttribute('href') === id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { if (s) io.observe(s); });
  }

  /* Global search dialog */
  var dialog = document.getElementById('searchDialog');
  var searchBtn = document.getElementById('searchBtn');
  var globalInput = document.getElementById('globalSearch');

  searchBtn.addEventListener('click', function () {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    globalInput.focus();
  });
  document.getElementById('dialogClose').addEventListener('click', function () {
    if (dialog.open) dialog.close();
  });

  /* The search dialog sends the words to the All Vendors page. */
  function runGlobalSearch(value) {
    var q = (value || '').trim();
    if (dialog.open) dialog.close();
    location.href = 'vendors/' + (q ? '?q=' + encodeURIComponent(q) : '');
  }

  document.getElementById('globalSearchGo').addEventListener('click', function (e) {
    e.preventDefault();
    runGlobalSearch(globalInput.value);
  });
  globalInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      runGlobalSearch(globalInput.value);
    }
  });
  document.querySelectorAll('.search-chips button').forEach(function (b) {
    b.addEventListener('click', function () {
      globalInput.value = b.getAttribute('data-q');
      runGlobalSearch(globalInput.value);
    });
  });

  /* ---------- Login (phone OTP) ---------- */

  var auth = { user: null };
  var loginBtn = document.getElementById('loginBtn');
  var loginDialog = document.getElementById('loginDialog');
  var loginForm = document.getElementById('loginForm');
  var loginStepPhone = document.getElementById('loginStepPhone');
  var loginStepCode = document.getElementById('loginStepCode');
  var loginStepAccount = document.getElementById('loginStepAccount');
  var loginPhone = document.getElementById('loginPhone');
  var loginCode = document.getElementById('loginCode');
  var loginHint = document.getElementById('loginHint');
  var loginMsg = document.getElementById('loginMsg');
  var loginTitle = document.getElementById('loginTitle');
  var loginLead = document.getElementById('loginLead');
  var loginSendBtn = document.getElementById('loginSendBtn');
  var loginVerifyBtn = document.getElementById('loginVerifyBtn');
  var loginResendBtn = document.getElementById('loginResendBtn');
  var logoutBtn = document.getElementById('logoutBtn');
  var accountPhone = document.getElementById('accountPhone');
  var loginBusy = false;
  var loginStep = 'phone';
  var loginPhoneValue = '';
  var pendingReview = false;

  function updateLoginButton() {
    if (auth.user) {
      loginBtn.textContent = maskPhone(auth.user.phone);
      loginBtn.setAttribute('aria-label', 'Account, logged in as ' + maskPhone(auth.user.phone));
    } else {
      loginBtn.textContent = 'Log in';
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
      logoutBtn.focus();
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
      loginHint.textContent = '';
      if (data.devCode) {
        loginHint.textContent = 'Dev mode: SMS is not set up. Your code is ' + data.devCode + '.';
        loginCode.value = data.devCode;
      }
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
      if (pendingReview) {
        pendingReview = false;
        submitReview();
      }
    } catch (err) {
      loginMsg.textContent = err.message;
      loginMsg.classList.add('error');
    } finally {
      loginBusy = false;
      loginVerifyBtn.disabled = false;
    }
  }

  async function doLogout() {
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
  }

  loginBtn.addEventListener('click', openLogin);
  document.getElementById('loginClose').addEventListener('click', closeLogin);
  loginDialog.addEventListener('click', function (e) {
    if (e.target === loginDialog) closeLogin();
  });
  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (loginBusy) return;
    if (loginStep === 'phone') requestCode();
    else if (loginStep === 'code') verifyCode();
  });
  loginResendBtn.addEventListener('click', function () {
    if (loginBusy) return;
    loginPhone.value = loginPhoneValue;
    requestCode();
  });
  logoutBtn.addEventListener('click', doLogout);

  api('/api/auth/me').then(function (data) {
    auth.user = data.user || null;
    updateLoginButton();
  }).catch(function () {
    updateLoginButton();
  });

  /* Dost AI links open chat */
  document.getElementById('genieLink').addEventListener('click', function (e) {
    e.preventDefault();
    chatWidget.hidden = false;
    chatInput.focus();
  });

  /* ---------- App link form ---------- */

  var appForm = document.getElementById('appForm');
  var appMsg = document.getElementById('appMsg');
  var appBtn = appForm.querySelector('button[type="submit"]');

  appForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var phone = document.getElementById('phone').value.replace(/\D/g, '');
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
      if (data.dev) appMsg.textContent = 'Dev mode: SMS is not set up. The link request for ' + maskPhone(phone) + ' is saved.';
      else appMsg.textContent = 'Sent. Check your messages at ' + maskPhone(phone) + '.';
      appForm.reset();
    } catch (err) {
      appMsg.textContent = err.message;
      appMsg.classList.add('error');
    } finally {
      appBtn.disabled = false;
    }
  });

  /* ---------- Review form ---------- */

  var reviewForm = document.getElementById('reviewForm');
  var reviewMsg = document.getElementById('reviewMsg');
  var reviewText = document.getElementById('reviewText');
  var reviewBtn = reviewForm.querySelector('button[type="submit"]');
  var submittingReview = false;

  async function submitReview() {
    var text = reviewText.value.trim();
    reviewMsg.classList.remove('error');
    if (text.length < 20) {
      reviewMsg.textContent = 'Write at least 20 characters.';
      reviewMsg.classList.add('error');
      reviewText.focus();
      return;
    }
    submittingReview = true;
    reviewBtn.disabled = true;
    reviewMsg.textContent = 'Posting\u2026';
    try {
      var data = await api('/api/reviews', { method: 'POST', body: { body: text } });
      reviewMsg.textContent = data.status === 'pending' ? 'Thanks. Your review is waiting for approval.' : 'Thanks for sharing!';
      reviewForm.reset();
    } catch (err) {
      if (err.status === 401) {
        pendingReview = true;
        reviewMsg.textContent = 'Log in to post your review. Your text is kept here.';
        openLogin();
      } else {
        reviewMsg.textContent = err.message;
        reviewMsg.classList.add('error');
      }
    } finally {
      submittingReview = false;
      reviewBtn.disabled = false;
    }
  }

  reviewForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!submittingReview) submitReview();
  });

  /* ---------- Dost AI chat ---------- */

  var chatBtn = document.getElementById('chatBtn');
  var chatWidget = document.getElementById('chatWidget');
  var chatLog = document.getElementById('chatLog');
  var chatForm = document.getElementById('chatForm');
  var chatInput = document.getElementById('chatInput');
  var chatSendBtn = chatForm.querySelector('button[type="submit"]');
  var chatThread = null;
  try { chatThread = JSON.parse(localStorage.getItem('wd_chat') || 'null'); } catch (e) { chatThread = null; }
  var chatBusy = false;

  function saveChatThread() {
    try {
      if (chatThread) localStorage.setItem('wd_chat', JSON.stringify(chatThread));
      else localStorage.removeItem('wd_chat');
    } catch (e) { /* storage blocked: the thread just lasts for this page view */ }
  }

  function appendChat(cls, text) {
    var p = document.createElement('p');
    p.className = cls;
    p.textContent = text;
    chatLog.appendChild(p);
    chatLog.scrollTop = chatLog.scrollHeight;
    return p;
  }

  /* Same short replies as the server fallback. Used only when the API cannot be reached. */
  function localReplyFor(text) {
    var t = text.toLowerCase();
    if (t.indexOf('budget') !== -1 || t.indexOf('cost') !== -1 || t.indexOf('price') !== -1) {
      return 'As a simple rule, keep the venue at 25 to 30 percent of your total budget. Use the search box in the vendors section to compare starting prices.';
    }
    if (t.indexOf('venue') !== -1 || t.indexOf('hall') !== -1 || t.indexOf('hotel') !== -1) {
      return 'Check guest count first, then shortlist venues by city in the Venues section. Ask about per plate price, decor rules and parking.';
    }
    if (t.indexOf('makeup') !== -1 || t.indexOf('photograph') !== -1) {
      return 'Book makeup artists and photographers 4 to 6 months before the wedding, and take a trial or a pre wedding shoot first.';
    }
    if (t.indexOf('time') !== -1 || t.indexOf('plan') !== -1 || t.indexOf('month') !== -1) {
      return 'A 6 month plan: month 1 for budget and dates, months 2 to 3 for venue and photographer, month 4 for outfits and decor, month 5 for invites and food, month 6 for final counts.';
    }
    return 'I can help with budgets, venues, makeup, photographers and timelines. Try asking "How much should a venue cost?"';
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
          /* Old thread from another browser or a cleared database: start a new chat once. */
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
  document.getElementById('chatClose').addEventListener('click', function () {
    chatWidget.hidden = true;
    chatBtn.focus();
  });
  chatForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = chatInput.value.trim();
    if (!text || chatBusy) return;
    sendChat(text);
  });

  /* ---------- Hero scroll video ---------- */

  /* On wide screens the hero stays pinned and the video moves forward as the page scrolls.
     On small screens, or when the content does not fit, the video plays in a loop instead. */
  function setupHeroVideo() {
    var wrap = document.getElementById('heroScroll');
    var video = document.getElementById('heroVideo');
    if (!wrap || !video) return;
    var headerEl = document.querySelector('.site-header');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saveData = navigator.connection && navigator.connection.saveData;
    if (reduce || saveData) return; /* keep the still photo */

    var mode = '';
    var duration = 10;
    var targetTime = 0;
    var currentTime = 0;
    var ticking = false;
    var loaded = false;

    function rememberHeader() {
      if (headerEl) document.documentElement.style.setProperty('--header-h', headerEl.offsetHeight + 'px');
    }

    function loadVideo() {
      if (loaded) return;
      loaded = true;
      video.preload = 'auto';
      video.load();
    }

    function fitsScrub() {
      wrap.classList.add('is-scrub');
      var head = headerEl ? headerEl.offsetHeight : 68;
      var inner = wrap.querySelector('.hero-inner');
      var ok = !!inner && inner.scrollHeight + head <= window.innerHeight;
      if (!ok) wrap.classList.remove('is-scrub');
      return ok;
    }

    function progress() {
      var total = wrap.offsetHeight - window.innerHeight;
      if (total <= 0) return 0;
      var p = -wrap.getBoundingClientRect().top / total;
      return Math.min(1, Math.max(0, p));
    }

    function tick() {
      ticking = false;
      var diff = targetTime - currentTime;
      if (Math.abs(diff) < 0.01) currentTime = targetTime;
      else currentTime += diff * 0.22;
      if (video.readyState >= 2 && Math.abs(video.currentTime - currentTime) > 0.004) {
        try { video.currentTime = currentTime; } catch (e) { /* seek not ready yet */ }
      }
      if (currentTime !== targetTime) {
        ticking = true;
        requestAnimationFrame(tick);
      }
    }

    function onScroll() {
      if (mode !== 'scrub') return;
      targetTime = progress() * duration;
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(tick);
      }
    }

    function applyMode() {
      rememberHeader();
      var wantScrub = window.innerWidth >= 900 && fitsScrub();
      if (wantScrub) {
        if (mode === 'scrub') return;
        mode = 'scrub';
        video.pause();
        video.loop = false;
        loadVideo();
        targetTime = currentTime = progress() * duration;
        if (video.readyState >= 1) {
          try { video.currentTime = currentTime; } catch (e) { /* wait for metadata */ }
        }
        window.addEventListener('scroll', onScroll, { passive: true });
      } else {
        wrap.classList.remove('is-scrub');
        if (mode === 'loop') return;
        mode = 'loop';
        window.removeEventListener('scroll', onScroll);
        loadVideo();
        video.loop = true;
        video.muted = true;
        var played = video.play();
        if (played && played.catch) played.catch(function () { /* the still photo stays */ });
      }
    }

    function markReady() {
      video.classList.add('ready');
    }

    video.addEventListener('loadedmetadata', function () {
      if (isFinite(video.duration) && video.duration > 0) duration = video.duration;
      if (mode === 'scrub') {
        targetTime = currentTime = progress() * duration;
        try { video.currentTime = currentTime; } catch (e) { /* seek not ready yet */ }
      }
    });
    video.addEventListener('loadeddata', markReady);
    video.addEventListener('playing', markReady);

    applyMode();
    window.addEventListener('resize', function () {
      applyMode();
      if (mode === 'scrub') onScroll();
    });
  }

  setupHeroVideo();
  renderFeatured();
})();
