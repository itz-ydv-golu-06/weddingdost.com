/* WeddingDost — vendor search, phone login, reviews, app link and chat. Talks to the API in server/. */
(function () {
  'use strict';

  /* The API runs on the same origin when the Node server serves this page. On port 5173 (plain static server) use the local API. */
  var API_BASE = (window.WD_CONFIG && window.WD_CONFIG.apiBase) ||
    (location.protocol !== 'file:' && location.port === '5173' ? 'http://127.0.0.1:8787' : '');

  var grid = document.getElementById('vendorGrid');

  /* ---------- API helper ---------- */

  async function api(path, opts) {
    if (window.WD_API) return window.WD_API(path, opts);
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

  /* Six featured vendors from the live vendor list. Each card opens its vendor profile page. */
  var ALL_VENDORS = window.WD_VENDORS || [];
  var FEATURED = ALL_VENDORS.slice(0, 6);
  var CAT_META = {};
  (window.WD_VENDOR_CATEGORIES || []).forEach(function (c) {
    CAT_META[c.slug] = { img: 'assets/img/' + c.img, label: c.label };
  });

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
    return '\u20B9' + Number(v.price).toLocaleString('en-IN') + (v.unit ? ' <small>' + escapeHtml(v.unit) + '</small>' : '');
  }

  function cardHtml(v) {
    var meta = CAT_META[v.category] || { img: CAT_IMG[v.category] || 'assets/img/cat-venues.jpg', label: CAT_LABEL[v.category] || v.category };
    var gallery = Array.isArray(v.gallery) ? v.gallery : [];
    var photo = v.cover_url || gallery[0] || v.img;
    var url = 'vendors/profile/?vendor=' + encodeURIComponent(v.slug);
    return (
      '<article class="vendor-card">' +
        '<a class="vendor-photo" href="' + url + '" aria-label="' + escapeHtml(v.name) + '">' +
          '<img src="' + (photo ? window.WD_IMG('assets/img/', escapeHtml(photo)) : meta.img) + '" alt="' + escapeHtml(v.name) + '" loading="lazy" />' +
          (v.verified ? '<span class="verified">Verified</span>' : '') +
          '<span class="vendor-like" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#i-heart"/></svg></span>' +
        '</a>' +
        '<p class="vendor-cat">' + escapeHtml(meta.label) + '</p>' +
        '<h3><a href="' + url + '">' + escapeHtml(v.name) + '</a></h3>' +
        '<p class="vendor-meta">' + escapeHtml(v.loc) + '</p>' +
        '<p class="vendor-rating"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>' + Number(v.rating).toFixed(1) + ' \u00B7 ' + Number(v.reviews) + ' reviews</p>' +
        '<p class="vendor-price">Starting from ' + formatPrice(v) + '</p>' +
        '<a class="card-btn profile-btn" href="' + url + '">View Profile</a>' +
        ' <a class="card-btn" href="' + url + '#reviews">Give Review</a>' +
      '</article>'
    );
  }

  function renderFeatured() {
    if (!grid) return;
    if (!FEATURED.length) {
      grid.innerHTML = '<p class="form-msg">No vendors yet. Check back soon.</p>';
      return;
    }
    grid.innerHTML = FEATURED.map(cardHtml).join('');
  }

  /* Popular venues on the home page come from the live venue list. */
  function renderPopularVenues() {
    var sec = document.getElementById('venues');
    var box = document.getElementById('venueGrid');
    if (!sec || !box) return;
    var list = (window.WD_VENUES || []).slice(0, 4);
    if (!list.length) { sec.hidden = true; return; }
    box.innerHTML = list.map(function (v) {
      var url = 'venues/venue.html?venue=' + encodeURIComponent(v.slug);
      var photo = v.cover_url || v.img || 'cat-venues.jpg';
      var img = window.WD_IMG ? window.WD_IMG('assets/img/', escapeHtml(photo)) : 'assets/img/' + escapeHtml(photo);
      return '<a class="venue-card" href="' + url + '">' +
        '<img src="' + img + '" alt="' + escapeHtml(v.name) + '" loading="lazy" />' +
        '<div class="venue-text"><span>' + escapeHtml(v.type || 'Wedding venue') + '</span>' +
        '<h3>' + escapeHtml(v.name) + '</h3><p>' + escapeHtml(v.city || '') + (v.state ? ', ' + escapeHtml(v.state) : '') + '</p></div></a>';
    }).join('');
  }

  /* City list on the home hero: only cities that have a real vendor or venue. */
  function isoLocal(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }
  function fillHeroCities() {
    var sel = document.getElementById('citySelect');
    if (!sel) return;
    var seen = {}, list = [];
    var HIDDEN = { 'Mumbai': 1, 'Delhi NCR': 1, 'Bengaluru': 1 };
    (window.WD_VENDORS || []).forEach(function (v) { if (v.city && !HIDDEN[v.city] && !seen[v.city]) { seen[v.city] = true; list.push(v.city); } });
    (window.WD_VENUES || []).forEach(function (v) { if (v.city && !HIDDEN[v.city] && !seen[v.city]) { seen[v.city] = true; list.push(v.city); } });
    list.sort();
    sel.innerHTML = '<option value="">All Cities</option>' + list.map(function (c) {
      return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>';
    }).join('');
  }
  fillHeroCities();

  /* Hero date: a wedding date must be at least 5 days from today. */
  var heroDate = document.getElementById('heroDate');
  function minWeddingDate() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 5);
    return d;
  }
  if (heroDate) {
    heroDate.min = isoLocal(minWeddingDate());
    heroDate.addEventListener('input', function () { heroDate.setCustomValidity(''); });
  }

  /* Hero search sends the choice to the All Vendors page. */
  var heroForm = document.getElementById('heroSearch');
  heroForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (heroDate && heroDate.value && new Date(heroDate.value + 'T00:00:00') < minWeddingDate()) {
      heroDate.setCustomValidity('Pick a date at least 5 days from today.');
      heroDate.reportValidity();
      return;
    }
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
    location.href = 'vendors/all/' + (query ? '?' + query : '');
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
    location.href = 'vendors/all/' + (q ? '?q=' + encodeURIComponent(q) : '');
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
      try { localStorage.removeItem('wd_review_draft'); } catch (e) { /* storage blocked */ }
    } catch (err) {
      if (err.status === 401) {
        /* Login leaves the page, so keep the text for when the visitor comes back. */
        try { localStorage.setItem('wd_review_draft', text); } catch (e) { /* storage blocked */ }
        reviewMsg.textContent = 'Log in, then press Post review again. Your text is kept.';
        if (window.WD_LOGIN) window.WD_LOGIN.open();
      } else {
        reviewMsg.textContent = err.message;
        reviewMsg.classList.add('error');
      }
    } finally {
      submittingReview = false;
      reviewBtn.disabled = false;
    }
  }

  try { reviewText.value = localStorage.getItem('wd_review_draft') || ''; } catch (e) { /* storage blocked */ }

  reviewForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!submittingReview) submitReview();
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
  renderPopularVenues();
})();
