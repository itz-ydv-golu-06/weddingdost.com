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

  /* Price helpers: a venue can charge per plate, per day or as a venue rental. */
  function unitOf(v) {
    if (v.priceUnit) return String(v.priceUnit).trim();
    if (v.unit) return String(v.unit).trim();
    return v.plate ? 'per plate' : (v.rental ? 'venue rental' : 'per plate');
  }
  function priceOf(v) {
    if (typeof v.price === 'number' && v.price > 0) return v.price;
    if (v.plate > 0) return v.plate;
    return 0;
  }

  function maskPhone(p) {
    return '+91 ' + p.slice(0, 2) + '\u2022\u2022\u2022 \u2022\u2022' + p.slice(-3);
  }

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
    $('venueLoc').textContent = v.state ? v.city + ', ' + v.state : v.city;
    $('venueRating').textContent = '\u2605 ' + Number(v.rating || 0).toFixed(1) + ' \u00B7 ' + Number(v.reviews || 0) + ' reviews';

    var g = (Array.isArray(v.gallery) && v.gallery.length) ? v.gallery : ['cat-venues.jpg'];
    var photoCount = Math.max(1, Number(v.photos) || g.length);
    $('photoMain').src = window.WD_IMG(IMG, g[0]);
    $('photoMain').alt = v.name + ' photo 1';
    $('photoSide1').src = window.WD_IMG(IMG, g[1] || g[0]);
    $('photoSide1').alt = v.name + ' photo 2';
    $('photoSide2').src = window.WD_IMG(IMG, g[2] || g[0]);
    $('photoSide2').alt = v.name + ' photo 3';
    $('photoCounter').textContent = '1 / ' + photoCount;
    $('viewAllPhotos').textContent = 'View all ' + photoCount + ' photos';

    var startPrice = priceOf(v);
    $('platePrice').textContent = startPrice > 0 ? rupees(startPrice) + ' ' + unitOf(v) : 'Price on request';
    var rentalAmt = Number(v.rental) || 0;
    $('rentalPrice').textContent = rentalAmt > 0 ? 'Venue rental from ' + rupees(rentalAmt) : '';
    $('rentalPrice').hidden = rentalAmt <= 0;
    var pkgUnit = unitOf(v);

    $('gType').textContent = v.typeLabel;
    $('gIndoor').textContent = v.indoor ? 'Up to ' + v.indoor + ' guests' : 'Not available';
    $('gOutdoor').textContent = v.outdoor ? 'Up to ' + v.outdoor + ' guests' : 'Not available';
    $('gRooms').textContent = v.rooms ? v.rooms + ' rooms' : 'No rooms on site';

    $('aboutText').textContent = v.about || '';
    var facilities = Array.isArray(v.venueFacilities) ? v.venueFacilities : [];
    $('facilityList').innerHTML = facilities.map(function (f) {
      return '<li>' + escapeHtml(f) + '</li>';
    }).join('');
    renderPropertyOptions(v);
    var catering = Array.isArray(v.cateringPolicies) ? v.cateringPolicies : [];
    $('cateringList').innerHTML = catering.map(function (c) {
      return '<li>' + escapeHtml(c) + '</li>';
    }).join('');
    $('accomText').textContent = v.accommodationText || '';

    var capRows = Array.isArray(v.capacityRows) ? v.capacityRows : [];
    $('capBody').innerHTML = capRows.map(function (r) {
      return '<tr><td>' + escapeHtml(r.label) + '</td><td>' + escapeHtml(r.indoor) + '</td><td>' + escapeHtml(r.outdoor) + '</td></tr>';
    }).join('');

    var pkgs = Array.isArray(v.packages) ? v.packages : [];
    $('packageList').innerHTML = pkgs.length ? pkgs.map(function (p) {
      return '<div class="vd-pkg">' +
        '<h3>' + escapeHtml(p.name) + '</h3>' +
        '<span class="vd-pkg-price">' + rupees(p.price) + ' ' + escapeHtml(pkgUnit) + '</span>' +
        '<p>' + escapeHtml(p.guests || '') + (p.guests && p.desc ? ' \u00B7 ' : '') + escapeHtml(p.desc || '') + '</p>' +
      '</div>';
    }).join('') : '<p class="vd-lead">Price on request. Send a quote request to ask for packages.</p>';

    renderPortfolio(v);
    loadVenueReviews(v);
    initVenueReviewForm(v);

    var faqs = Array.isArray(v.faqs) ? v.faqs : [];
    $('faqList').innerHTML = faqs.map(function (f) {
      return '<div class="vd-faq"><h3>' + escapeHtml(f.q) + '</h3><p>' + escapeHtml(f.a) + '</p></div>';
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
        '<span class="vd-sim-img"><img src="' + window.WD_IMG(IMG, escapeHtml(x.img)) + '" alt="' + escapeHtml(x.name) + '" loading="lazy" /></span>' +
        '<h3>' + escapeHtml(x.name) + '</h3>' +
        '<p>' + escapeHtml(x.city) + (x.state ? ', ' + escapeHtml(x.state) : '') + '</p>' +
        '<p class="vd-sim-price">' + (priceOf(x) > 0 ? 'From ' + rupees(priceOf(x)) + ' ' + escapeHtml(unitOf(x)) : 'Price on request') + '</p>' +
      '</a>';
    }).join('');
  }

  /* ---------- Portfolio (all real photos, with a photo window) ---------- */

  function renderPortfolio(v) {
    var sec = $('portfolio');
    var grid = $('portfolioGrid');
    var link = $('viewAllPhotos');
    if (!sec || !grid) return;
    var list = [];
    if (v.cover_url) list.push(v.cover_url);
    (Array.isArray(v.gallery) ? v.gallery : []).forEach(function (u) {
      if (u && list.indexOf(u) === -1) list.push(u);
    });
    var photos = list.map(function (u) { return window.WD_IMG(IMG, u); });
    if (!photos.length) {
      grid.innerHTML = '';
      sec.hidden = true;
      if (link) link.hidden = true;
      return;
    }
    grid.innerHTML = photos.map(function (u, i) {
      return '<figure class="vd-port"><button type="button" data-photo="' + escapeHtml(u) + '" aria-label="Open ' + escapeHtml(v.name) + ' photo ' + (i + 1) + '">' +
        '<img src="' + escapeHtml(u) + '" alt="' + escapeHtml(v.name) + ' photo ' + (i + 1) + '" loading="lazy" /></button></figure>';
    }).join('');
    sec.hidden = false;
    if (link) link.hidden = false;
  }

  function openPhoto(src) {
    var dlg = $('photoDialog');
    var img = $('photoBig');
    if (!dlg || !img || !src) return;
    img.src = src;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function closePhoto() {
    var dlg = $('photoDialog');
    if (!dlg) return;
    if (dlg.close && dlg.open) dlg.close(); else dlg.removeAttribute('open');
  }

  if ($('portfolioGrid')) $('portfolioGrid').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-photo]') : null;
    if (btn) openPhoto(btn.getAttribute('data-photo'));
  });
  if ($('viewAllPhotos')) $('viewAllPhotos').addEventListener('click', function (e) {
    var first = document.querySelector('#portfolioGrid [data-photo]');
    if (!first) return;
    e.preventDefault();
    openPhoto(first.getAttribute('data-photo'));
  });
  if ($('photoClose')) $('photoClose').addEventListener('click', closePhoto);
  if ($('photoDialog')) $('photoDialog').addEventListener('click', function (e) { if (e.target === $('photoDialog')) closePhoto(); });
  if ($('photoMain')) $('photoMain').addEventListener('click', function () { openPhoto(this.src); });

  /* ---------- Property options ---------- */

  function renderPropertyOptions(v) {
    var block = $('propOptionsBlock');
    var box = $('propOptionsList');
    if (!block || !box) return;
    var picked = Array.isArray(v.propertyOptions) ? v.propertyOptions : [];
    var html = window.WD_propertyOptionView ? window.WD_propertyOptionView(picked) : '';
    box.innerHTML = html;
    block.hidden = !html;
  }

  /* ---------- Reviews from Supabase ---------- */

  function fmtReviewDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function staticReviews(v) {
    var revs = Array.isArray(v.guestReviews) ? v.guestReviews : [];
    return revs.length ? revs.map(function (r) {
      return '<article class="vd-review">' +
        '<p class="vd-stars" aria-label="5 out of 5 stars">\u2605\u2605\u2605\u2605\u2605</p>' +
        '<blockquote>\u201C' + escapeHtml(r.text) + '\u201D</blockquote>' +
        '<cite>' + escapeHtml(r.who) + ' \u00B7 ' + escapeHtml(r.event) + ' \u00B7 ' + escapeHtml(r.date) + '</cite>' +
      '</article>';
    }).join('') : '<p class="vd-lead">No reviews yet.</p>';
  }

  function renderDbReviews(list, v) {
    return list.map(function (r) {
      var n = Math.max(1, Math.min(5, Number(r.rating) || 5));
      var who = r.author_name || 'Guest';
      var reply = r.vendor_reply ? '<div class="vd-reply"><strong>Reply from ' + escapeHtml(v.name) + '</strong><p>' + escapeHtml(r.vendor_reply) + '</p></div>' : '';
      return '<article class="vd-review">' +
        '<p class="vd-stars" aria-label="' + n + ' out of 5 stars">' + '\u2605'.repeat(n) + '\u2606'.repeat(5 - n) + '</p>' +
        '<blockquote>\u201C' + escapeHtml(r.body) + '\u201D</blockquote>' +
        '<cite>' + escapeHtml(who) + ' \u00B7 ' + escapeHtml(fmtReviewDate(r.created_at)) + '</cite>' +
        reply +
      '</article>';
    }).join('');
  }

  async function loadVenueReviews(v) {
    var box = $('reviewList');
    var sb = window.WD_SB;
    if (!sb) { box.innerHTML = staticReviews(v); return; }
    box.innerHTML = '<p class="vd-lead">Loading reviews\u2026</p>';
    var res = await sb.from('reviews').select('*').eq('vendor_slug', v.slug).eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (res.error) { box.innerHTML = staticReviews(v); return; }
    var list = res.data || [];
    if (!list.length) {
      var hasStatic = Array.isArray(v.guestReviews) && v.guestReviews.length;
      box.innerHTML = hasStatic ? staticReviews(v)
        : '<p class="vd-lead">No reviews yet. Be the first to review ' + escapeHtml(v.name) + '.</p>';
      return;
    }
    box.innerHTML = renderDbReviews(list, v);
  }

  function initVenueReviewForm(v) {
    var wrap = $('venueReviewWrap');
    var form = $('venueReviewForm');
    var sb = window.WD_SB;
    if (!wrap || !form || !sb) return;
    function setVisible(session) {
      wrap.hidden = !session || (v.owner_id && session.user.id === v.owner_id);
    }
    sb.auth.getSession().then(function (res) { setVisible(res && res.data && res.data.session); });
    sb.auth.onAuthStateChange(function (event, session) { setVisible(session); });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var msg = $('vrMsg');
      var rating = Number($('vrRating').value);
      var text = $('vrText').value.trim();
      msg.classList.remove('error');
      if (text.length < 20) { msg.textContent = 'Write at least 20 characters.'; msg.classList.add('error'); return; }
      var session = (await sb.auth.getSession()).data.session;
      if (!session) { wrap.hidden = true; return; }
      msg.textContent = 'Posting\u2026';
      var author = '';
      var pr = await sb.from('profiles').select('full_name').eq('id', session.user.id).maybeSingle();
      if (!pr.error && pr.data) author = pr.data.full_name || '';
      var res = await sb.from('reviews').insert({
        user_id: session.user.id,
        body: text,
        rating: rating,
        vendor_slug: v.slug,
        vendor_name: v.name,
        author_name: author,
        status: 'pending'
      });
      if (res.error) {
        msg.textContent = 'Could not post the review. Make sure you ran supabase/upgrade-9.sql.';
        msg.classList.add('error');
        return;
      }
      form.reset();
      msg.textContent = 'Thanks. Your review is waiting for approval.';
    });
  }

  /* ---------- Quote form ---------- */

  var quoteForm = $('quoteForm');
  var quoteMsg = $('quoteMsg');

  function quoteError(text) {
    quoteMsg.textContent = text;
    quoteMsg.classList.add('error');
  }

  /* A wedding date must be at least 5 days from today. */
  function isoLocal(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }
  var minDay = new Date();
  minDay.setHours(0, 0, 0, 0);
  minDay.setDate(minDay.getDate() + 5);
  if ($('qDate')) {
    $('qDate').min = isoLocal(minDay);
    $('qDate').addEventListener('input', function () { $('qDate').setCustomValidity(''); });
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
    if (new Date(date + 'T00:00:00') < minDay) return quoteError('Pick a date at least 5 days from today.');
    if (window.WD_IS_BUSY && window.WD_IS_BUSY(venue.slug, date)) return quoteError('Sorry, this date is already booked. Pick another date.');
    var prefill = 'I want a quote from ' + venue.name + ', ' + venue.city + ', for ' + guests + ' guests on ' + date + '. Name: ' + name + '. Phone: +91 ' + phone + '.';
    location.href = '../chat/?to=' + encodeURIComponent(venue.slug) + '&name=' + encodeURIComponent(venue.name) + '&prefill=' + encodeURIComponent(prefill);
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

  /* App link form removed. */

})();
