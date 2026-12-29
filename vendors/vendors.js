/* All Vendors page: categories, full vendor list with filters, sort, Grid/List view and Load More. Data comes from vendor-data.js. */
(function () {
  'use strict';

  var ALL = window.WD_VENDORS || [];
  var GROUPS = window.WD_VENDOR_GROUPS || [];
  var CATS = window.WD_VENDOR_CATEGORIES || [];
  var CITY_COUNTS = window.WD_VENDOR_CITIES || [];
  var PAGE = window.WD_VENDOR_PAGE_SIZE || 6;

  var $ = function (id) { return document.getElementById(id); };
  var IMG = '../assets/img/';
  var COMING = '../coming-soon/';
  var CAT = {};
  CATS.forEach(function (c) { CAT[c.slug] = c; });

  var PLURAL = {
    Photographers: 'Photographers', Cinematographers: 'Cinematographers', Makeup: 'Makeup Artists',
    Hairstylists: 'Hairstylists', Mehndi: 'Mehndi Artists', Decorators: 'Decorators',
    Planners: 'Wedding Planners', Caterers: 'Caterers', DJs: 'DJs & Live Bands'
  };

  var state = {
    cats: [], city: '', min: null, max: null, rating: 0, verified: false, q: '',
    sort: 'recommended', view: 'grid', visible: PAGE
  };

  /* Prefill filters from the URL, for example ?category=Photographers&city=Jaipur */
  var qs = new URLSearchParams(location.search);
  if (qs.get('category') && CAT[qs.get('category')]) state.cats = [qs.get('category')];
  if (qs.get('city')) state.city = qs.get('city');
  if (qs.get('q')) state.q = qs.get('q');

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function rupees(n) { return '\u20B9' + Number(n).toLocaleString('en-IN'); }

  function cities() {
    var seen = {};
    var out = [];
    ALL.forEach(function (v) { if (!seen[v.city]) { seen[v.city] = true; out.push(v.city); } });
    return out.sort();
  }

  /* ---------- Likes (saved in this browser only) ---------- */

  var LIKES_KEY = 'wd_vendor_likes';
  var likes = {};
  try { likes = JSON.parse(localStorage.getItem(LIKES_KEY) || '{}') || {}; } catch (e) { likes = {}; }

  function saveLike(name) {
    try { localStorage.setItem(LIKES_KEY, JSON.stringify(likes)); } catch (e) { /* private mode */ }
  }

  /* ---------- Cards ---------- */

  function cardHtml(v) {
    var c = CAT[v.category] || { label: v.category, img: 'vendor-photographer.jpg' };
    var price = rupees(v.price) + (v.unit ? ' ' + escapeHtml(v.unit) : '');
    return (
      '<article class="vnd-card">' +
        '<div class="vnd-photo">' +
          '<img src="' + IMG + escapeHtml(c.img) + '" alt="' + escapeHtml(v.name) + '" loading="lazy" />' +
          (v.verified ? '<span class="verified">Verified</span>' : '') +
          '<button class="vnd-like' + (likes[v.name] ? ' is-liked' : '') + '" type="button" data-like="' + escapeHtml(v.name) + '" aria-label="Save ' + escapeHtml(v.name) + '" aria-pressed="' + (likes[v.name] ? 'true' : 'false') + '">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg>' +
          '</button>' +
        '</div>' +
        '<p class="vnd-cat">' + escapeHtml(c.label) + '</p>' +
        '<h3>' + escapeHtml(v.name) + '</h3>' +
        '<p class="vnd-loc">' + escapeHtml(v.loc) + '</p>' +
        '<p class="vnd-rating"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>' + Number(v.rating).toFixed(1) + ' (' + Number(v.reviews) + ' reviews)</p>' +
        '<p class="vnd-price">From ' + price + '</p>' +
        '<div class="vnd-actions">' +
          '<a class="btn vnd-btn" href="' + COMING + '">View Profile</a>' +
          '<a class="btn btn-maroon vnd-btn" href="' + COMING + '">Get Quote</a>' +
        '</div>' +
      '</article>'
    );
  }

  /* ---------- Category groups ---------- */

  function drawGroups() {
    $('catGroups').innerHTML = GROUPS.map(function (g) {
      return (
        '<section class="vnd-group">' +
          '<div class="vnd-group-head">' +
            '<h3>' + escapeHtml(g.title) + '</h3>' +
            '<a href="' + escapeHtml(g.seeAll) + '">See all <span aria-hidden="true">\u2192</span></a>' +
          '</div>' +
          '<div class="vnd-group-items">' +
            g.items.map(function (it) {
              return (
                '<a class="vnd-service-card" href="' + escapeHtml(it.href) + '">' +
                  '<strong>' + escapeHtml(it.label) + '</strong>' +
                  '<span>' + escapeHtml(it.note) + '</span>' +
                  '<em>Explore <span aria-hidden="true">\u2192</span></em>' +
                '</a>'
              );
            }).join('') +
          '</div>' +
        '</section>'
      );
    }).join('');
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

  /* Puts the state into the form controls. */
  function syncControls() {
    $('fCity').value = state.city;
    $('searchCity').value = state.city;
    $('searchCat').value = state.cats.length === 1 ? state.cats[0] : '';
    $('searchQ').value = state.q;
    $('fMin').value = state.min === null ? '' : state.min;
    $('fMax').value = state.max === null ? '' : state.max;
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
    $('vendorEmpty').hidden = list.length > 0;
    $('loadMore').hidden = list.length <= state.visible;
    $('vendorShown').textContent = 'Showing ' + shown.length + ' of ' + list.length + (list.length === 1 ? ' vendor' : ' vendors');

    var parts = [];
    if (state.cats.length) parts.push(state.cats.map(function (s) { return PLURAL[s] || s; }).join(', '));
    if (state.city) parts.push('in ' + state.city);
    var label = state.cats.length || state.city ? parts.join(' ') : 'All vendors';
    $('vendorCount').textContent = list.length + (list.length === 1 ? ' vendor found' : ' vendors found') + ' \u00B7 ' + label;
  }

  function readControls(keepQuery) {
    state.city = $('fCity').value;
    state.cats = [];
    $('fCats').querySelectorAll('input[type="checkbox"]:checked').forEach(function (cb) { state.cats.push(cb.value); });
    var minRaw = $('fMin').value.trim();
    var maxRaw = $('fMax').value.trim();
    state.min = minRaw === '' ? null : Number(minRaw);
    state.max = maxRaw === '' ? null : Number(maxRaw);
    if (state.min !== null && (isNaN(state.min) || state.min < 0)) state.min = null;
    if (state.max !== null && (isNaN(state.max) || state.max < 0)) state.max = null;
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
    state.rating = 0; state.verified = false; state.q = ''; state.visible = PAGE;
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

  /* Like hearts: one handler for every card grid. */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.vnd-like') : null;
    if (!btn) return;
    var name = btn.getAttribute('data-like');
    likes[name] = !likes[name];
    if (!likes[name]) delete likes[name];
    saveLike(name);
    btn.classList.toggle('is-liked', !!likes[name]);
    btn.setAttribute('aria-pressed', likes[name] ? 'true' : 'false');
  });

  /* ---------- Strips and city grid ---------- */

  function drawStrips() {
    $('topPhotogs').innerHTML = ALL.filter(function (v) { return v.category === 'Photographers'; }).slice(0, 4).map(cardHtml).join('');
    $('topMakeup').innerHTML = ALL.filter(function (v) { return v.category === 'Makeup'; }).slice(0, 4).map(cardHtml).join('');
    $('cityGrid').innerHTML = CITY_COUNTS.map(function (c) {
      return (
        '<a class="vnd-city" href="?city=' + encodeURIComponent(c.name) + '">' +
          '<strong>' + escapeHtml(c.name) + '</strong>' +
          '<span>' + c.count + '+ vendors</span>' +
        '</a>'
      );
    }).join('');
  }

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
  drawGroups();
  drawFilterOptions();
  drawStrips();
  syncControls();
  $('sortBy').value = state.sort;
  render();
})();
