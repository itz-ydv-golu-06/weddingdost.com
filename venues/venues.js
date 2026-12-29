/* Wedding venues page: filters, search, sorting, collections, phone login, app link and Dost AI chat. */
(function () {
  'use strict';

  var API_BASE = (window.WD_CONFIG && window.WD_CONFIG.apiBase) ||
    (location.protocol !== 'file:' && location.port === '5173' ? 'http://127.0.0.1:8787' : '');

  var IMG = '../assets/img/';

  /* Venue list for the page. Prices are in rupees. */
  var VENUES = [
    {
      name: 'Mogra Marriage Garden', type: 'Marriage Garden', city: 'Jaipur', state: 'Rajasthan', locality: 'Ajmer Road',
      rating: 4.7, reviews: 124, plate: 1100, rental: 120000, capacity: 500, featured: 1, photos: 8,
      features: ['Outdoor', 'Indoor', 'Lawn'], capacityText: 'Outdoor & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration'], img: 'venue-mogra.jpg'
    },
    {
      name: 'Crystal Grand Banquets', type: 'Banquet Hall', city: 'Jaipur', state: 'Rajasthan', locality: 'Bani Park',
      rating: 4.6, reviews: 98, plate: 900, rental: 85000, capacity: 800, featured: 2, photos: 8,
      features: ['Indoor', 'AC Hall', 'Lawn'], capacityText: 'Indoor',
      catering: ['In-house catering'], accommodation: [],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-crystal.jpg'
    },
    {
      name: 'Pink Petal Ballroom', type: 'Hotel', city: 'Jaipur', state: 'Rajasthan', locality: 'Tonk Road',
      rating: 4.8, reviews: 211, plate: 1500, rental: 200000, capacity: 350, featured: 3, photos: 8,
      features: ['Indoor', 'AC Hall', 'Poolside'], capacityText: 'Indoor, AC hall',
      catering: ['In-house catering'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'insp-decor.jpg'
    },
    {
      name: 'Heritage Palace Retreat', type: 'Palace', city: 'Jaipur', state: 'Rajasthan', locality: 'Amer Road',
      rating: 4.9, reviews: 143, plate: 2200, rental: 350000, capacity: 300, featured: 4, photos: 8,
      features: ['Indoor', 'Outdoor', 'Lawn', 'AC Hall'], capacityText: 'Indoor & outdoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-heritage.jpg'
    },
    {
      name: 'Chokhi Lawn Estates', type: 'Farmhouse', city: 'Jaipur', state: 'Rajasthan', locality: 'Ajmer Road',
      rating: 4.5, reviews: 76, plate: 700, rental: 60000, capacity: 1000, featured: 5, photos: 8,
      features: ['Outdoor', 'Lawn'], capacityText: 'Outdoor lawn',
      catering: ['Outside catering allowed'], accommodation: [],
      facilities: ['Parking', 'Bridal room', 'Decoration'], img: 'insp-mandap.jpg'
    },
    {
      name: 'Samskara Resort', type: 'Resort', city: 'Jaipur', state: 'Rajasthan', locality: 'Amer Road',
      rating: 4.7, reviews: 188, plate: 1300, rental: 180000, capacity: 450, featured: 6, photos: 8,
      features: ['Indoor', 'Poolside', 'Lawn', 'AC Hall'], capacityText: 'Poolside & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-venues.jpg'
    },
    {
      name: 'Lakeview Luxury Resort', type: 'Resort', city: 'Udaipur', state: 'Rajasthan', locality: 'Lake Pichola',
      rating: 4.9, reviews: 167, plate: 3000, rental: 450000, capacity: 600, featured: 7, photos: 12,
      features: ['Poolside', 'Lawn', 'Outdoor', 'Indoor'], capacityText: 'Poolside & lawn',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-lakeview.jpg'
    },
    {
      name: 'Lakeside Estate', type: 'Resort', city: 'Udaipur', state: 'Rajasthan', locality: 'Lake Pichola',
      rating: 4.8, reviews: 132, plate: 2600, rental: 380000, capacity: 500, featured: 8, photos: 10,
      features: ['Outdoor', 'Lawn', 'Poolside'], capacityText: 'Outdoor & poolside',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-venues.jpg'
    },
    {
      name: 'Samskara Poolside Resort', type: 'Resort', city: 'Jaipur', state: 'Rajasthan', locality: 'Amer Road',
      rating: 4.7, reviews: 188, plate: 1300, rental: 180000, capacity: 450, featured: 9, photos: 8,
      features: ['Poolside', 'Lawn', 'Indoor'], capacityText: 'Poolside & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-lakeview.jpg'
    },
    {
      name: 'Mandap Grounds', type: 'Marriage Garden', city: 'Jodhpur', state: 'Rajasthan', locality: 'Ratanada',
      rating: 4.3, reviews: 54, plate: 550, rental: 45000, capacity: 1200, featured: 10, photos: 6,
      features: ['Outdoor', 'Lawn'], capacityText: 'Outdoor lawn',
      catering: ['Outside catering allowed'], accommodation: [],
      facilities: ['Parking', 'Bridal room', 'Decoration'], img: 'cat-decorators.jpg'
    },
    {
      name: 'City Banquet Hall', type: 'Banquet Hall', city: 'Delhi NCR', state: 'Delhi', locality: '',
      rating: 4.4, reviews: 67, plate: 600, rental: 70000, capacity: 500, featured: 11, photos: 7,
      features: ['Indoor', 'AC Hall'], capacityText: 'Indoor, AC hall',
      catering: ['In-house catering'], accommodation: [],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-djs.jpg'
    },
    {
      name: 'Beachside Mandap Resort', type: 'Destination Wedding Venue', city: 'Goa', state: 'Goa', locality: 'Candolim',
      rating: 4.6, reviews: 89, plate: 2800, rental: 400000, capacity: 400, featured: 12, photos: 9,
      features: ['Outdoor', 'Poolside', 'Lawn'], capacityText: 'Beachside & poolside',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-decorators.jpg'
    },
    {
      name: 'Sunset Shore Resort', type: 'Resort', city: 'Goa', state: 'Goa', locality: 'Anjuna',
      rating: 4.5, reviews: 72, plate: 2400, rental: 320000, capacity: 300, featured: 13, photos: 8,
      features: ['Outdoor', 'Poolside', 'Indoor'], capacityText: 'Poolside & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'cat-venues.jpg'
    },
    {
      name: 'Khaas Courtyard Haveli', type: 'Destination Wedding Venue', city: 'Jodhpur', state: 'Rajasthan', locality: 'Old City',
      rating: 4.8, reviews: 118, plate: 1900, rental: 280000, capacity: 250, featured: 14, photos: 10,
      features: ['Outdoor', 'Indoor', 'AC Hall'], capacityText: 'Courtyard & indoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'venue-heritage.jpg'
    },
    {
      name: 'Ajit Heritage Palace', type: 'Palace', city: 'Jodhpur', state: 'Rajasthan', locality: 'Old City',
      rating: 4.7, reviews: 95, plate: 2500, rental: 320000, capacity: 350, featured: 15, photos: 8,
      features: ['Indoor', 'Outdoor', 'Lawn', 'AC Hall'], capacityText: 'Indoor & outdoor',
      catering: ['In-house catering', 'Outside catering allowed'], accommodation: ['Rooms available', 'Guest accommodation'],
      facilities: ['Parking', 'Bridal room', 'Decoration', 'Alcohol allowed'], img: 'insp-decor.jpg'
    }
  ];

  /* Venue names for each collection row, in the PDF order. */
  var COLLECTIONS = {
    popular: { title: 'Popular Wedding Venues in Jaipur', names: ['Mogra Marriage Garden', 'Crystal Grand Banquets', 'Chokhi Lawn Estates', 'Heritage Palace Retreat'] },
    luxury: { title: 'Luxury Wedding Venues', names: ['Lakeview Luxury Resort', 'Pink Petal Ballroom', 'Samskara Poolside Resort', 'Lakeside Estate'] },
    budget: { title: 'Budget-Friendly Wedding Venues', names: ['Chokhi Lawn Estates', 'Mandap Grounds', 'City Banquet Hall', 'Mogra Marriage Garden'] },
    destination: { title: 'Destination Wedding Venues', names: ['Beachside Mandap Resort', 'Sunset Shore Resort', 'Khaas Courtyard Haveli', 'Ajit Heritage Palace'] },
    rajasthan: { title: 'Popular Wedding Venues in Rajasthan', names: ['Lakeview Luxury Resort', 'Khaas Courtyard Haveli', 'Lakeside Estate', 'Samskara Poolside Resort'] },
    recent: { title: 'Recently Viewed Venues', names: ['Crystal Grand Banquets', 'Mandap Grounds', 'Pink Petal Ballroom', 'Heritage Palace Retreat'] }
  };

  var PAGE_SIZE = 6;

  var state = {
    city: 'Jaipur', locality: '', query: '', priceMode: 'plate', priceMax: 500000,
    types: [], capacities: [], features: [], catering: [], accommodation: [], facilities: [], ratings: [],
    sort: 'recommended', view: 'grid', collection: '', visible: PAGE_SIZE
  };

  var liked = {};
  try { liked = JSON.parse(localStorage.getItem('wd_liked_venues') || '{}') || {}; } catch (e) { liked = {}; }

  var $ = function (id) { return document.getElementById(id); };
  var citySelect = $('venueCity');
  var dateInput = $('venueDate');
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
    locCity.textContent = city || 'All cities';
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
      var names = COLLECTIONS[state.collection] ? COLLECTIONS[state.collection].names : [];
      if (names.indexOf(v.name) === -1) return false;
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
    var price = state.priceMode === 'rental' ? v.rental : v.plate;
    if (price > state.priceMax) return false;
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
    if (state.sort === 'rating') copy.sort(function (a, b) { return b.rating - a.rating || b.reviews - a.reviews; });
    else if (state.sort === 'price-asc') copy.sort(function (a, b) { return a.plate - b.plate; });
    else if (state.sort === 'price-desc') copy.sort(function (a, b) { return b.plate - a.plate; });
    else copy.sort(function (a, b) { return a.featured - b.featured; });
    return copy;
  }

  function cardHtml(v) {
    var isLiked = !!liked[v.name];
    return (
      '<article class="vp-card">' +
        '<div class="vp-photo">' +
          '<img src="' + IMG + escapeHtml(v.img) + '" alt="' + escapeHtml(v.name) + '" loading="lazy" />' +
          '<span class="verified">Verified</span>' +
          '<button class="vp-like' + (isLiked ? ' is-liked' : '') + '" type="button" data-like="' + escapeHtml(v.name) + '" aria-label="Save ' + escapeHtml(v.name) + '" aria-pressed="' + (isLiked ? 'true' : 'false') + '">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg>' +
          '</button>' +
          '<span class="vp-photo-count">1 / ' + v.photos + ' photos</span>' +
        '</div>' +
        '<div class="vp-card-body">' +
          '<p class="vp-type">' + escapeHtml(v.type) + '</p>' +
          '<h3>' + escapeHtml(v.name) + '</h3>' +
          '<p class="vp-meta">' + escapeHtml(v.city) + ', ' + escapeHtml(v.state) + ' \u00B7 <strong>\u2605 ' + v.rating.toFixed(1) + '</strong> (' + v.reviews + ' reviews)</p>' +
          '<p class="vp-price">From ' + rupees(v.plate) + ' <small>per plate</small></p>' +
          '<p class="vp-rental">Venue rental ' + rupees(v.rental) + ' onwards</p>' +
          '<p class="vp-facts">Up to ' + Number(v.capacity).toLocaleString('en-IN') + ' guests \u00B7 ' + escapeHtml(v.capacityText) + '</p>' +
          '<div class="vp-actions">' +
            '<button class="btn vp-btn-light" type="button" data-quote="Tell me about ' + escapeHtml(v.name) + '">View Details</button>' +
            '<button class="btn btn-maroon" type="button" data-quote="I want a quote for ' + escapeHtml(v.name) + '">Get Quote</button>' +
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
    venueEmpty.hidden = list.length > 0;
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
    if (btn) openChat(btn.getAttribute('data-quote'));
  });

  /* Collections */
  function renderCollections() {
    document.querySelectorAll('[data-collection-list]').forEach(function (box) {
      var key = box.getAttribute('data-collection-list');
      var names = COLLECTIONS[key] ? COLLECTIONS[key].names : [];
      box.innerHTML = names.map(function (name) {
        var v = VENUES.filter(function (x) { return x.name === name; })[0];
        if (!v) return '';
        return (
          '<button class="vp-mini" type="button" data-open-venue="' + escapeHtml(v.name) + '">' +
            '<span class="vp-mini-img"><img src="' + IMG + escapeHtml(v.img) + '" alt="' + escapeHtml(v.name) + '" loading="lazy" /></span>' +
            '<h3>' + escapeHtml(v.name) + '</h3>' +
            '<p>' + escapeHtml(v.city) + '</p>' +
            '<p class="vp-mini-price">From ' + rupees(v.plate) + ' per plate</p>' +
          '</button>'
        );
      }).join('');
    });
  }

  document.querySelectorAll('[data-open-venue]').forEach(function (b) {
    b.addEventListener('click', function () { openVenue(b.getAttribute('data-open-venue')); });
  });

  function openVenue(name) {
    var v = VENUES.filter(function (x) { return x.name === name; })[0];
    if (!v) return;
    resetFilters(false);
    citySelect.value = v.city;
    fillLocalities(v.city);
    queryInput.value = v.name;
    state.city = v.city;
    state.query = v.name;
    state.visible = PAGE_SIZE;
    render();
    $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  }

  function localReplyFor(text) {
    var t = text.toLowerCase();
    if (t.indexOf('quote') !== -1 || t.indexOf('price') !== -1 || t.indexOf('cost') !== -1 || t.indexOf('budget') !== -1) {
      return 'As a simple rule, keep the venue at 25 to 30 percent of your total budget. Use the filters on this page to compare starting prices per plate and venue rental.';
    }
    if (t.indexOf('guest') !== -1) {
      return 'Check your guest count first, then use the Guest Capacity filter to see venues that can hold everyone.';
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

  /* ---------- First draw ---------- */

  fillLocalities(state.city);
  updatePriceLabel();
  renderCollections();
  render();
})();
