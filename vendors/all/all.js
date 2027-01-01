/* All Vendors list page: search, filters, sort, Grid/List view and Load More. Data comes from ../vendor-data.js. Each card opens the vendor profile page. */
(function () {
  'use strict';

  var ALL = window.WD_VENDORS || [];
  var CATS = window.WD_VENDOR_CATEGORIES || [];
  var PAGE = window.WD_VENDOR_PAGE_SIZE || 6;
  var MAX_PRICE = 200000;

  var $ = function (id) { return document.getElementById(id); };
  var IMG = '../../assets/img/';
  var PROFILE = '../profile/?vendor=';
  var CAT = {};
  CATS.forEach(function (c) { CAT[c.slug] = c; });

  var PLURAL = {
    Photographers: 'Photographers', Cinematographers: 'Cinematographers', Makeup: 'Makeup Artists',
    Hairstylists: 'Hairstylists', Mehndi: 'Mehndi Artists', Decorators: 'Decorators',
    Planners: 'Wedding Planners', Caterers: 'Caterers', DJs: 'DJs & Live Bands'
  };

  var state = {
    cats: [], city: '', min: null, max: null, rating: 0, verified: false, q: '',
    sort: 'recommended', view: 'grid', visible: PAGE, date: ''
  };

  /* Prefill filters from the URL, for example ?category=Photographers&city=Jaipur */
  var qs = new URLSearchParams(location.search);
  if (qs.get('category')) state.cats = [qs.get('category')];
  if (qs.get('city')) state.city = qs.get('city');
  if (qs.get('q')) state.q = qs.get('q');
  if (qs.get('date')) state.date = qs.get('date');

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function rupees(n) { return '\u20B9' + Number(n).toLocaleString('en-IN'); }

  var HIDDEN_CITIES = { 'Mumbai': 1, 'Delhi NCR': 1, 'Bengaluru': 1 };
  function cities() {
    var seen = {};
    var out = [];
    ALL.forEach(function (v) { if (v.city && !HIDDEN_CITIES[v.city] && !seen[v.city]) { seen[v.city] = true; out.push(v.city); } });
    return out.sort();
  }

  /* ---------- Likes (saved in this browser only) ---------- */

  var LIKES_KEY = 'wd_vendor_likes';
  var likes = {};
  try { likes = JSON.parse(localStorage.getItem(LIKES_KEY) || '{}') || {}; } catch (e) { likes = {}; }

  function saveLike() {
    try { localStorage.setItem(LIKES_KEY, JSON.stringify(likes)); } catch (e) { /* private mode */ }
  }

  /* ---------- Cards ---------- */

  function cardHtml(v) {
    var c = CAT[v.category] || { label: v.category, img: 'vendor-photographer.jpg' };
    var gallery = Array.isArray(v.gallery) ? v.gallery : [];
    var photo = v.cover_url || gallery[0] || v.img || c.img;
    var price = v.price > 0 ? 'From ' + rupees(v.price) + (v.unit ? ' ' + escapeHtml(v.unit) : '') : 'Price on request';
    var url = PROFILE + encodeURIComponent(v.slug);
    return (
      '<article class="vnd-card">' +
        '<div class="vnd-photo">' +
          '<a href="' + url + '" aria-label="' + escapeHtml(v.name) + '"><img src="' + window.WD_IMG(IMG, escapeHtml(photo)) + '" alt="' + escapeHtml(v.name) + '" loading="lazy" /></a>' +
          (v.verified ? '<span class="verified">Verified</span>' : '') +
          '<button class="vnd-like' + (likes[v.name] ? ' is-liked' : '') + '" type="button" data-like="' + escapeHtml(v.name) + '" aria-label="Save ' + escapeHtml(v.name) + '" aria-pressed="' + (likes[v.name] ? 'true' : 'false') + '">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg>' +
          '</button>' +
        '</div>' +
        '<p class="vnd-cat">' + escapeHtml(c.label) + '</p>' +
        '<h3><a href="' + url + '">' + escapeHtml(v.name) + '</a></h3>' +
        '<p class="vnd-loc">' + escapeHtml(v.loc) + '</p>' +
        '<p class="vnd-rating"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>' + Number(v.rating).toFixed(1) + ' (' + Number(v.reviews) + ' reviews)</p>' +
        '<p class="vnd-price">' + price + '</p>' +
        '<div class="vnd-actions">' +
          '<a class="btn vnd-btn" href="' + url + '">View Profile</a>' +
          '<a class="btn btn-maroon vnd-btn" href="' + url + '#quote">Get Quote</a>' +
          '<a class="btn vnd-btn" href="' + url + '#reviews">Give Review</a>' +
        '</div>' +
      '</article>'
    );
  }

  /* ---------- Search selects and filter panel ---------- */

  function fillSelect(el) {
    cities().forEach(function (c) {
      var o = document.createElement('option');
      o.value = c;
      o.textContent = c;
      el.appendChild(o);
    });
  }

  function drawFilterOptions() {
    fillSelect($('searchCity'));
    fillSelect($('fCity'));

    CATS.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.slug;
      o.textContent = PLURAL[c.slug] || c.slug;
      $('searchCat').appendChild(o);
    });

    $('fCats').innerHTML = CATS.map(function (c) {
      var count = ALL.filter(function (v) { return v.category === c.slug; }).length;
      return (
        '<label class="vnd-check">' +
          '<input type="checkbox" value="' + escapeHtml(c.slug) + '" />' +
          ' <span>' + escapeHtml(PLURAL[c.slug] || c.slug) + '</span>' +
          '<em>' + count + '</em>' +
        '</label>'
      );
    }).join('');
  }

  /* ---------- Price range slider ---------- */

  var minRange = $('fMinRange');
  var maxRange = $('fMaxRange');

  function drawRange() {
    var lo = Number(minRange.value);
    var hi = Number(maxRange.value);
    var fill = $('rangeFill');
    fill.style.left = (lo / MAX_PRICE * 100) + '%';
    fill.style.width = ((hi - lo) / MAX_PRICE * 100) + '%';
    $('rangeLabel').textContent = (lo === 0 && hi === MAX_PRICE)
      ? 'Any budget'
      : rupees(lo) + ' \u2013 ' + rupees(hi) + (hi === MAX_PRICE ? '+' : '');
  }

  minRange.addEventListener('input', function () {
    if (Number(minRange.value) > Number(maxRange.value)) minRange.value = maxRange.value;
    drawRange();
  });
  maxRange.addEventListener('input', function () {
    if (Number(maxRange.value) < Number(minRange.value)) maxRange.value = minRange.value;
    drawRange();
  });

  /* Puts the state into the form controls. */
  function syncControls() {
    $('fCity').value = state.city;
    $('searchCity').value = state.city;
    $('searchCat').value = state.cats.length === 1 ? state.cats[0] : '';
    $('searchQ').value = state.q;
    if ($('searchDate')) $('searchDate').value = state.date || '';
    minRange.value = state.min === null ? 0 : state.min;
    maxRange.value = state.max === null ? MAX_PRICE : Math.min(state.max, MAX_PRICE);
    drawRange();
    $('fVerified').checked = state.verified;
    document.querySelectorAll('input[name="fRating"]').forEach(function (r) {
      r.checked = Number(r.value) === state.rating;
    });
    $('fCats').querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      cb.checked = state.cats.indexOf(cb.value) !== -1;
    });
  }

  /* ---------- Filter, sort and draw ---------- */

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return ALL.filter(function (v) {
      if (state.cats.length && state.cats.indexOf(v.category) === -1) return false;
      if (state.city && v.city !== state.city) return false;
      if (state.min !== null && v.price < state.min) return false;
      if (state.max !== null && v.price > state.max) return false;
      if (state.rating && v.rating < state.rating) return false;
      if (state.verified && !v.verified) return false;
      if (state.date && window.WD_IS_BUSY && window.WD_IS_BUSY(v.slug, state.date)) return false;
      if (q) {
        var hay = (v.name + ' ' + v.loc + ' ' + v.category + ' ' + (CAT[v.category] ? CAT[v.category].label : '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function sortList(list) {
    if (state.sort === 'rating') list.sort(function (a, b) { return b.rating - a.rating || b.reviews - a.reviews; });
    else if (state.sort === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
    else if (state.sort === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
    return list;
  }

  function render() {
    var list = sortList(filtered());
    var shown = list.slice(0, state.visible);

    $('vendorList').innerHTML = shown.map(cardHtml).join('');
    $('vendorList').classList.toggle('is-list', state.view === 'list');
    var emptyBox = $('vendorEmpty');
    if (list.length === 0) {
      var typeExists = !state.cats.length || ALL.some(function (v) { return state.cats.indexOf(v.category) !== -1; });
      if (window.WD_ADMIN_MSG) {
        window.WD_ADMIN_MSG.render(emptyBox, {
          id: 'vendorEmptyMsg',
          context: 'Vendor search',
          title: (!ALL.length || !typeExists)
            ? "Sorry, currently we don't have any of this type of vendor."
            : "Sorry, we don't have a vendor that matches your filters right now.",
          line: (!ALL.length || !typeExists)
            ? 'Do you know someone? Tell them to join us :)'
            : 'Tell us what you need. Our team will find the right vendor and reply in your chat.'
        });
      } else {
        emptyBox.hidden = false;
        emptyBox.textContent = 'No vendors match your filters. Try another city, category or price range.';
      }
    } else if (window.WD_ADMIN_MSG) {
      window.WD_ADMIN_MSG.hide(emptyBox);
    } else {
      emptyBox.hidden = true;
    }
    $('loadMore').hidden = list.length <= state.visible;
    $('vendorShown').textContent = 'Showing ' + shown.length + ' of ' + list.length + (list.length === 1 ? ' vendor' : ' vendors');

    var parts = [];
    if (state.cats.length) parts.push(state.cats.map(function (s) { return PLURAL[s] || s; }).join(', '));
    if (state.city) parts.push('in ' + state.city);
    if (state.date) parts.push('available on ' + state.date);
    var label = state.cats.length || state.city ? parts.join(' ') : 'All vendors';
    $('vendorCount').textContent = list.length + (list.length === 1 ? ' vendor found' : ' vendors found') + ' \u00B7 ' + label;
  }

  function readControls(keepQuery) {
    state.city = $('fCity').value;
    state.cats = [];
    $('fCats').querySelectorAll('input[type="checkbox"]:checked').forEach(function (cb) { state.cats.push(cb.value); });
    var lo = Number(minRange.value);
    var hi = Number(maxRange.value);
    state.min = lo <= 0 ? null : lo;
    state.max = hi >= MAX_PRICE ? null : hi;
    var checked = document.querySelector('input[name="fRating"]:checked');
    state.rating = checked ? Number(checked.value) : 0;
    state.verified = $('fVerified').checked;
    if (!keepQuery) state.q = $('searchQ').value;
    state.visible = PAGE;
  }

  function closeFilters() {
    $('filterPanel').classList.remove('is-open');
    $('filtersToggle').setAttribute('aria-expanded', 'false');
  }

  /* ---------- Events ---------- */

  $('applyFilters').addEventListener('click', function () {
    readControls(false);
    render();
    closeFilters();
  });

  $('clearFilters').addEventListener('click', function () {
    state.cats = []; state.city = ''; state.min = null; state.max = null;
    state.rating = 0; state.verified = false; state.q = ''; state.date = ''; state.visible = PAGE;
    syncControls();
    render();
  });

  $('vendorSearch').addEventListener('submit', function (e) {
    e.preventDefault();
    state.cats = [];
    var cat = $('searchCat').value;
    if (cat) state.cats = [cat];
    state.city = $('searchCity').value;
    state.q = $('searchQ').value;
    state.date = $('searchDate') ? $('searchDate').value : '';
    state.min = null; state.max = null; state.rating = 0; state.verified = false;
    state.visible = PAGE;
    syncControls();
    render();
    $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('sortBy').addEventListener('change', function () {
    state.sort = $('sortBy').value;
    render();
  });

  document.querySelectorAll('.vnd-view button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.view = b.getAttribute('data-view');
      document.querySelectorAll('.vnd-view button').forEach(function (o) {
        var on = o === b;
        o.classList.toggle('is-active', on);
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      render();
    });
  });

  $('loadMore').addEventListener('click', function () {
    state.visible += PAGE;
    render();
  });

  $('filtersToggle').addEventListener('click', function () {
    var open = $('filterPanel').classList.toggle('is-open');
    $('filtersToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  /* Like hearts: one handler for every card. */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.vnd-like') : null;
    if (!btn) return;
    var name = btn.getAttribute('data-like');
    likes[name] = !likes[name];
    if (!likes[name]) delete likes[name];
    saveLike();
    btn.classList.toggle('is-liked', !!likes[name]);
    btn.setAttribute('aria-pressed', likes[name] ? 'true' : 'false');
  });

  /* ---------- Header menu and search icon ---------- */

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
  $('searchBtn').addEventListener('click', function () {
    $('searchQ').focus();
    $('searchQ').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  /* ---------- Start ---------- */
  drawFilterOptions();
  syncControls();
  $('sortBy').value = state.sort;
  render();
})();
