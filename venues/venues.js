/* Wedding venues page: filters, search, sorting, collections, phone login and app link. */
(function () {
  'use strict';

  var API_BASE = (window.WD_CONFIG && window.WD_CONFIG.apiBase) ||
    (location.protocol !== 'file:' && location.port === '5173' ? 'http://127.0.0.1:8787' : '');

  var IMG = '../assets/img/';

  /* Venue list and details come from venue-data.js. */
  var VENUES = window.WD_VENUES || [];

  /* Price helpers: a venue can charge per plate, per day or as a venue rental. */
  function unitOf(v) {
    if (v.priceUnit) return String(v.priceUnit).trim();
    if (v.unit) return String(v.unit).trim();
    return v.plate ? 'per plate' : (v.rental ? 'venue rental' : 'per plate');
  }
  function priceOf(v) {
    if (typeof v.price === 'number' && v.price > 0) return v.price;
    if (v.plate > 0) return v.plate;
    if (v.rental > 0) return v.rental;
    return 0;
  }
  function isPlate(v) { return /plate/i.test(unitOf(v)); }
  function priceLine(v) {
    var p = priceOf(v);
    return p > 0 ? 'From ' + rupees(p) + ' ' + escapeHtml(unitOf(v)) : 'Price on request';
  }

  /* Collection rows are built from the live venue list. No fixed names. */
  function buildCollections() {
    var byRating = VENUES.slice().sort(function (a, b) { return (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0); });
    var raj = VENUES.filter(function (v) { return String(v.state || '').trim() === 'Rajasthan'; });
    var dest = VENUES.filter(function (v) {
      return /palace|resort|destination/i.test((v.name || '') + ' ' + (v.type || '') + ' ' + (v.typeLabel || '') + ' ' + (v.capacityText || '') + ' ' + (Array.isArray(v.features) ? v.features.join(' ') : ''));
    });
    var budget = VENUES.filter(function (v) {
      var p = priceOf(v);
      if (p <= 0) return false;
      return isPlate(v) ? p <= 3000 : p <= 100000;
    }).sort(function (a, b) { return priceOf(a) - priceOf(b); });
    var luxury = VENUES.filter(function (v) { return priceOf(v) > 0; })
      .sort(function (a, b) { return priceOf(b) - priceOf(a); });
    return {
      popular: { title: 'Popular Wedding Venues', list: byRating.slice(0, 4) },
      luxury: { title: 'Luxury Wedding Venues', list: luxury.slice(0, 4) },
      budget: { title: 'Budget-Friendly Wedding Venues', list: budget.slice(0, 4) },
      destination: { title: 'Destination Wedding Venues', list: dest.slice(0, 4) },
      rajasthan: { title: 'Wedding Venues in Rajasthan', list: raj.slice(0, 4) },
      recent: { title: 'Recently Added Venues', list: VENUES.slice(-4).reverse() }
    };
  }
  var COLLECTIONS = buildCollections();

  var PAGE_SIZE = 6;

  var state = {
    city: '', locality: '', query: '', priceMode: 'plate', priceMax: 500000,
    types: [], capacities: [], features: [], catering: [], accommodation: [], facilities: [], ratings: [],
    sort: 'recommended', view: 'grid', collection: '', visible: PAGE_SIZE
  };

  var liked = {};
  try { liked = JSON.parse(localStorage.getItem('wd_liked_venues') || '{}') || {}; } catch (e) { liked = {}; }

  var $ = function (id) { return document.getElementById(id); };
  var citySelect = $('venueCity');
  var dateInput = $('venueDate');
  function isoLocal(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }
  var minDay = new Date();
  minDay.setHours(0, 0, 0, 0);
  minDay.setDate(minDay.getDate() + 5);
  if (dateInput) {
    dateInput.min = isoLocal(minDay);
    dateInput.addEventListener('input', function () { dateInput.setCustomValidity(''); });
  }
  var queryInput = $('venueQuery');
  var localitySelect = $('localitySelect');
  var priceSlider = $('priceSlider');
  var priceLabel = $('priceLabel');
  var locCity = $('locCity');
  var resultsTitle = $('resultsTitle');
  var venueCount = $('venueCount');
  var venueList = $('venueList');
  var venueEmpty = $('venueEmpty');
  var venueMore = $('venueMore');
  var shownCount = $('shownCount');
  var loadMoreBtn = $('loadMore');
  var sortSelect = $('venueSort');
  var filterPanel = $('filterPanel');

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

  /* ---------- Filters and list ---------- */

  function checkedValues(name) {
    return Array.prototype.slice.call(filterPanel.querySelectorAll('input[name="' + name + '"]:checked'))
      .map(function (el) { return el.value; });
  }

  function setChecked(name, values) {
    filterPanel.querySelectorAll('input[name="' + name + '"]').forEach(function (el) {
      el.checked = values.indexOf(el.value) !== -1;
    });
  }

  function updatePriceLabel() {
    var max = Number(priceSlider.value);
    priceLabel.textContent = rupees(1000) + ' \u2013 ' + rupees(max) + (state.priceMode === 'rental' ? ' venue rental' : ' per plate');
  }

  function fillLocalities(city) {
    var seen = {};
    var list = [];
    VENUES.forEach(function (v) {
      if (city && v.city !== city) return;
      if (v.locality && !seen[v.locality]) { seen[v.locality] = true; list.push(v.locality); }
    });
    localitySelect.innerHTML = '<option value="">All localities</option>' + list.map(function (l) {
      return '<option value="' + escapeHtml(l) + '">' + escapeHtml(l) + '</option>';
    }).join('');
    locCity.textContent = city || 'All Cities';
  }

  function readFilters() {
    state.city = citySelect.value;
    state.locality = localitySelect.value;
    state.query = queryInput.value.trim();
    state.priceMode = filterPanel.querySelector('.vp-seg button.is-active').getAttribute('data-price-mode');
    state.priceMax = Number(priceSlider.value);
    state.types = checkedValues('vtype');
    state.capacities = checkedValues('capacity');
    state.features = checkedValues('feature');
    state.catering = checkedValues('catering');
    state.accommodation = checkedValues('accommodation');
    state.facilities = checkedValues('facility');
    state.ratings = checkedValues('rating');
    state.sort = sortSelect.value;
  }

  function clearFilterFields() {
    filterPanel.querySelectorAll('input[type="checkbox"]').forEach(function (el) { el.checked = false; });
    queryInput.value = '';
    dateInput.value = '';
    priceSlider.value = '500000';
    state.priceMode = 'plate';
    filterPanel.querySelectorAll('.vp-seg button').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-price-mode') === 'plate');
    });
    updatePriceLabel();
  }

  function inCapacity(cap, band) {
    if (band === '0-100') return cap <= 100;
    if (band === '100-300') return cap > 100 && cap <= 300;
    if (band === '300-500') return cap > 300 && cap <= 500;
    if (band === '500-1000') return cap > 500 && cap <= 1000;
    return cap > 1000;
  }

  function hasAll(list, wanted) {
    for (var i = 0; i < wanted.length; i++) {
      if (list.indexOf(wanted[i]) === -1) return false;
    }
    return true;
  }

  function matches(v) {
    if (state.city && v.city !== state.city) return false;
    if (state.locality && v.locality !== state.locality) return false;
    if (state.collection) {
      var col = COLLECTIONS[state.collection];
      var inList = col && col.list.some(function (x) { return x.slug === v.slug; });
      if (!inList) return false;
    }
    if (state.types.length && state.types.indexOf(v.type) === -1) return false;
    if (state.capacities.length && !state.capacities.some(function (b) { return inCapacity(v.capacity, b); })) return false;
    if (state.features.length && !hasAll(v.features, state.features)) return false;
    if (state.catering.length && !hasAll(v.catering, state.catering)) return false;
    if (state.accommodation.length && !hasAll(v.accommodation, state.accommodation)) return false;
    if (state.facilities.length && !hasAll(v.facilities, state.facilities)) return false;
    if (state.ratings.length) {
      var min = state.ratings.indexOf('4') !== -1 ? 4 : 3;
      if (v.rating < min) return false;
    }
    var filterPrice = state.priceMode === 'rental' ? (Number(v.rental) || 0) : (isPlate(v) ? priceOf(v) : 0);
    if (filterPrice > state.priceMax) return false;
    var words = state.query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length) {
      var hay = (v.name + ' ' + v.type + ' ' + v.city + ' ' + v.state + ' ' + v.locality).toLowerCase();
      for (var i = 0; i < words.length; i++) {
        if (hay.indexOf(words[i]) === -1) return false;
      }
    }
    return true;
  }

  function sorted(list) {
    var copy = list.slice();
    if (state.sort === 'rating') copy.sort(function (a, b) { return (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0); });
    else if (state.sort === 'price-asc') copy.sort(function (a, b) { return priceOf(a) - priceOf(b); });
    else if (state.sort === 'price-desc') copy.sort(function (a, b) { return priceOf(b) - priceOf(a); });
    else copy.sort(function (a, b) { return a.featured - b.featured; });
    return copy;
  }

  function cardHtml(v) {
    var isLiked = !!liked[v.name];
    var photos = Number(v.photos) || (Array.isArray(v.gallery) ? v.gallery.length : 1) || 1;
    var rental = Number(v.rental) || 0;
    var cap = Number(v.capacity) || 0;
    var facts = (cap > 0 ? 'Up to ' + cap.toLocaleString('en-IN') + ' guests' : '') +
      (cap > 0 && v.capacityText ? ' \u00B7 ' : '') + (v.capacityText || '');
    return (
      '<article class="vp-card">' +
        '<div class="vp-photo">' +
          '<img src="' + window.WD_IMG(IMG, escapeHtml(v.cover_url || v.img)) + '" alt="' + escapeHtml(v.name) + '" loading="lazy" />' +
          '<span class="verified">Verified</span>' +
          '<button class="vp-like' + (isLiked ? ' is-liked' : '') + '" type="button" data-like="' + escapeHtml(v.name) + '" aria-label="Save ' + escapeHtml(v.name) + '" aria-pressed="' + (isLiked ? 'true' : 'false') + '">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg>' +
          '</button>' +
          '<span class="vp-photo-count">1 / ' + photos + ' photos</span>' +
        '</div>' +
        '<div class="vp-card-body">' +
          '<p class="vp-type">' + escapeHtml(v.type) + '</p>' +
          '<h3>' + escapeHtml(v.name) + '</h3>' +
          '<p class="vp-meta">' + escapeHtml(v.city) + (v.state ? ', ' + escapeHtml(v.state) : '') + ' \u00B7 <strong>\u2605 ' + Number(v.rating || 0).toFixed(1) + '</strong> (' + Number(v.reviews || 0) + ' reviews)</p>' +
          '<p class="vp-price">' + priceLine(v) + '</p>' +
          (rental > 0 ? '<p class="vp-rental">Venue rental ' + rupees(rental) + ' onwards</p>' : '') +
          (facts ? '<p class="vp-facts">' + facts + '</p>' : '') +
          '<div class="vp-actions">' +
            '<a class="btn vp-btn-light" href="venue.html?venue=' + encodeURIComponent(v.slug) + '">View Details</a>' +
            '<button class="btn btn-maroon" type="button" data-quote="I want a quote for ' + escapeHtml(v.name) + '" data-slug="' + escapeHtml(v.slug) + '" data-name="' + escapeHtml(v.name) + '">Get Quote</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function render() {
    var list = sorted(VENUES.filter(matches));
    var label = state.collection && COLLECTIONS[state.collection]
      ? COLLECTIONS[state.collection].title
      : 'Wedding Venues in ' + (state.city || 'India');
    resultsTitle.textContent = label;
    venueCount.textContent = list.length + (list.length === 1 ? ' venue found' : ' venues found');
    var shown = list.slice(0, state.visible);
    venueList.innerHTML = shown.map(cardHtml).join('');
    venueList.classList.toggle('is-list', state.view === 'list');
    if (list.length === 0) {
      var typeExists = !state.types.length || VENUES.some(function (x) { return state.types.indexOf(x.type) !== -1; });
      if (window.WD_ADMIN_MSG) {
        window.WD_ADMIN_MSG.render(venueEmpty, {
          id: 'venueEmptyMsg',
          context: 'Venue search',
          title: (!VENUES.length || !typeExists)
            ? "Sorry, currently we don't have any of this type of venue."
            : "Sorry, we don't have a venue that matches your filters right now.",
          line: (!VENUES.length || !typeExists)
            ? 'Do you know someone? Tell them to join us :)'
            : 'Tell us what you need. Our team will find the right venue and reply in your chat.'
        });
      } else {
        venueEmpty.hidden = false;
        venueEmpty.textContent = 'No venues match your filters. Try fewer options or another city.';
      }
    } else if (window.WD_ADMIN_MSG) {
      window.WD_ADMIN_MSG.hide(venueEmpty);
    } else {
      venueEmpty.hidden = true;
    }
    var hasMore = list.length > state.visible;
    venueMore.hidden = list.length === 0;
    if (list.length) {
      shownCount.textContent = 'Showing ' + shown.length + ' of ' + list.length + ' venues';
      loadMoreBtn.hidden = !hasMore;
    }
  }

  function applyFilters() {
    readFilters();
    state.collection = '';
    state.visible = PAGE_SIZE;
    render();
  }

  function resetFilters(keepCity) {
    clearFilterFields();
    state.types = []; state.capacities = []; state.features = []; state.catering = [];
    state.accommodation = []; state.facilities = []; state.ratings = [];
    state.locality = ''; state.query = ''; state.priceMax = 500000; state.collection = '';
    if (!keepCity) citySelect.value = '';
    fillLocalities(citySelect.value);
    localitySelect.value = '';
  }

  citySelect.addEventListener('change', function () {
    fillLocalities(citySelect.value);
  });
  priceSlider.addEventListener('input', updatePriceLabel);
  filterPanel.querySelectorAll('.vp-seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      filterPanel.querySelectorAll('.vp-seg button').forEach(function (o) { o.classList.remove('is-active'); });
      b.classList.add('is-active');
      state.priceMode = b.getAttribute('data-price-mode');
      updatePriceLabel();
    });
  });
  $('applyFilters').addEventListener('click', function () {
    applyFilters();
    /* On phones the filter panel is a fold-out: close it after applying. */
    if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) {
      filterPanel.classList.remove('is-open');
      $('filtersToggle').setAttribute('aria-expanded', 'false');
      $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  $('filtersToggle').addEventListener('click', function () {
    var open = filterPanel.classList.toggle('is-open');
    $('filtersToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  filterPanel.querySelectorAll('[data-clear-all], [data-clear-top]').forEach(function (b) {
    b.addEventListener('click', function () {
      resetFilters(true);
      state.visible = PAGE_SIZE;
      render();
    });
  });
  $('venueSearch').addEventListener('submit', function (e) {
    e.preventDefault();
    if (dateInput && dateInput.value && new Date(dateInput.value + 'T00:00:00') < minDay) {
      dateInput.setCustomValidity('Pick a date at least 5 days from today.');
      dateInput.reportValidity();
      return;
    }
    applyFilters();
    $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  sortSelect.addEventListener('change', function () {
    state.sort = sortSelect.value;
    render();
  });
  document.querySelectorAll('.vp-toggle button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.vp-toggle button').forEach(function (o) { o.classList.remove('is-active'); });
      b.classList.add('is-active');
      state.view = b.getAttribute('data-view');
      render();
    });
  });
  loadMoreBtn.addEventListener('click', function () {
    state.visible += PAGE_SIZE;
    render();
  });

  /* Hearts, details buttons */
  venueList.addEventListener('click', function (e) {
    var like = e.target.closest ? e.target.closest('[data-like]') : null;
    if (like) {
      var name = like.getAttribute('data-like');
      liked[name] = !liked[name];
      like.classList.toggle('is-liked', liked[name]);
      like.setAttribute('aria-pressed', liked[name] ? 'true' : 'false');
      try { localStorage.setItem('wd_liked_venues', JSON.stringify(liked)); } catch (err) { /* ignore */ }
      return;
    }
    var btn = e.target.closest ? e.target.closest('[data-quote]') : null;
    if (btn) {
      var q = btn.getAttribute('data-quote');
      var slug = btn.getAttribute('data-slug') || '';
      var name = btn.getAttribute('data-name') || '';
      location.href = '../chat/?to=' + encodeURIComponent(slug) + '&name=' + encodeURIComponent(name) + '&prefill=' + encodeURIComponent(q);
    }
  });

  /* Collections */
  function renderCollections() {
    document.querySelectorAll('[data-collection-list]').forEach(function (box) {
      var key = box.getAttribute('data-collection-list');
      var col = COLLECTIONS[key];
      var list = col ? col.list : [];
      box.innerHTML = list.map(function (v) {
        return (
          '<a class="vp-mini" href="venue.html?venue=' + encodeURIComponent(v.slug) + '">' +
            '<span class="vp-mini-img"><img src="' + window.WD_IMG(IMG, escapeHtml(v.img)) + '" alt="' + escapeHtml(v.name) + '" loading="lazy" /></span>' +
            '<h3>' + escapeHtml(v.name) + '</h3>' +
            '<p>' + escapeHtml(v.city) + '</p>' +
            '<p class="vp-mini-price">' + (priceOf(v) > 0 ? 'From ' + rupees(priceOf(v)) + ' ' + escapeHtml(unitOf(v)) : 'Price on request') + '</p>' +
          '</a>'
        );
      }).join('');
      var sec = box.closest('.vp-band');
      if (sec) sec.hidden = list.length === 0;
    });
  }

  document.querySelectorAll('[data-collection]').forEach(function (b) {
    b.addEventListener('click', function () {
      var key = b.getAttribute('data-collection');
      resetFilters(false);
      state.city = '';
      state.locality = '';
      state.collection = key;
      state.visible = PAGE_SIZE;
      render();
      $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ---------- Header: menu and search icon ---------- */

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
    queryInput.focus();
    queryInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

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

  function fillCities() {
    var HIDDEN = { 'Mumbai': 1, 'Delhi NCR': 1, 'Bengaluru': 1 };
    var seen = {};
    var list = [];
    VENUES.forEach(function (v) {
      if (v.city && !HIDDEN[v.city] && !seen[v.city]) { seen[v.city] = true; list.push(v.city); }
    });
    list.sort();
    var current = citySelect.value;
    citySelect.innerHTML = '<option value="">All Cities</option>' + list.map(function (c) {
      return '<option' + (c === current ? ' selected' : '') + '>' + escapeHtml(c) + '</option>';
    }).join('');
    state.city = list.indexOf(current) !== -1 ? current : '';
    citySelect.value = state.city;
  }

  /* ---------- First draw ---------- */

  fillCities();
  fillLocalities(state.city);
  updatePriceLabel();
  renderCollections();
  render();
})();
