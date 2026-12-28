/* WeddingDost — vendor data, filters, search, chat and small form helpers */
(function () {
  'use strict';

  var vendors = [
    { name: 'Royal Garden Banquets', category: 'Venues', key: 'venues', icon: 'i-venue', city: 'Delhi NCR', price: 1800, unit: 'per plate', rating: 4.8, reviews: 212 },
    { name: 'Palace Courtyard Lawns', category: 'Venues', key: 'venues', icon: 'i-venue', city: 'Jaipur', price: 2500, unit: 'per plate', rating: 4.9, reviews: 176 },
    { name: 'Candid Clicks Studio', category: 'Photographers', key: 'photographers', icon: 'i-camera', city: 'Mumbai', price: 65000, unit: 'per day', rating: 4.7, reviews: 148 },
    { name: 'Shutter Stories', category: 'Photographers', key: 'photographers', icon: 'i-camera', city: 'Bengaluru', price: 52000, unit: 'per day', rating: 4.8, reviews: 121 },
    { name: 'Glow by Naina', category: 'Makeup', key: 'makeup', icon: 'i-makeup', city: 'Delhi NCR', price: 28000, unit: 'bridal package', rating: 4.9, reviews: 203 },
    { name: 'Blush Bridal Studio', category: 'Makeup', key: 'makeup', icon: 'i-makeup', city: 'Pune', price: 22000, unit: 'bridal package', rating: 4.6, reviews: 97 },
    { name: 'Phool Mandap Decor', category: 'Decorators', key: 'decorators', icon: 'i-decor', city: 'Jaipur', price: 150000, unit: 'onwards', rating: 4.8, reviews: 139 },
    { name: 'Dream Drapes Events', category: 'Decorators', key: 'decorators', icon: 'i-decor', city: 'Hyderabad', price: 120000, unit: 'onwards', rating: 4.7, reviews: 88 },
    { name: 'Ink & Vows Cards', category: 'Invitations', key: 'invitations', icon: 'i-invite', city: 'Lucknow', price: 85, unit: 'per card', rating: 4.7, reviews: 74 },
    { name: 'Petal Press Invites', category: 'Invitations', key: 'invitations', icon: 'i-invite', city: 'Bengaluru', price: 110, unit: 'per card', rating: 4.6, reviews: 63 },
    { name: 'Henna by Kavya', category: 'Mehndi', key: 'mehndi', icon: 'i-mehndi', city: 'Mumbai', price: 12000, unit: 'bridal', rating: 4.9, reviews: 165 },
    { name: 'Mehendi Kaar', category: 'Mehndi', key: 'mehndi', icon: 'i-mehndi', city: 'Delhi NCR', price: 9000, unit: 'bridal', rating: 4.5, reviews: 58 }
  ];

  var state = { category: '', city: '', query: '' };

  var grid = document.getElementById('vendorGrid');
  var countEl = document.getElementById('resultCount');
  var emptyEl = document.getElementById('emptyState');
  var queryEl = document.getElementById('vendorQuery');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));

  function formatPrice(v) {
    return '\u20B9' + v.price.toLocaleString('en-IN') + ' <small>' + v.unit + '</small>';
  }

  function renderVendors() {
    var q = state.query.trim().toLowerCase();
    var list = vendors.filter(function (v) {
      if (state.category && v.category !== state.category) return false;
      if (state.city && v.city !== state.city) return false;
      if (q) {
        var hay = (v.name + ' ' + v.category + ' ' + v.city + ' ' + v.price + ' ' + v.key).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    grid.innerHTML = list.map(function (v) {
      return (
        '<article class="vendor-card">' +
          '<div class="vendor-art va-' + v.key + '" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24"><use href="#' + v.icon + '"/></svg>' +
            '<span class="va-tag">' + v.category + '</span>' +
          '</div>' +
          '<div class="vendor-body">' +
            '<div class="vendor-top">' +
              '<span class="rating"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>' + v.rating.toFixed(1) + '</span>' +
              '<span class="vendor-meta">' + v.reviews + ' reviews</span>' +
            '</div>' +
            '<h3>' + v.name + '</h3>' +
            '<p class="vendor-meta">' + v.city + ', India</p>' +
            '<p class="vendor-price">' + formatPrice(v) + '</p>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    emptyEl.hidden = list.length > 0;
    var parts = [];
    if (state.category) parts.push(state.category);
    if (state.city) parts.push('in ' + state.city);
    var label = parts.length ? parts.join(' ') : 'All vendors';
    countEl.textContent = list.length + (list.length === 1 ? ' vendor found' : ' vendors found') + ' \u00B7 ' + label;
    chips.forEach(function (c) {
      var active = c.getAttribute('data-filter') === state.category;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function showVendors(opts) {
    opts = opts || {};
    if (opts.category !== undefined) state.category = opts.category;
    if (opts.city !== undefined) state.city = opts.city;
    if (opts.query !== undefined) state.query = opts.query;
    if (opts.query !== undefined) queryEl.value = opts.query;
    renderVendors();
    var target = document.getElementById('vendors');
    if (target && opts.scroll !== false) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      showVendors({ category: c.getAttribute('data-filter') || '', city: '', query: '', scroll: false });
    });
  });

  queryEl.addEventListener('input', function () {
    state.query = queryEl.value;
    renderVendors();
  });

  document.querySelectorAll('[data-filter]').forEach(function (el) {
    if (el.classList.contains('chip')) return;
    el.addEventListener('click', function (e) {
      e.preventDefault();
      var cat = el.getAttribute('data-filter') || '';
      var city = el.getAttribute('data-city');
      if (city !== null) {
        showVendors({ category: cat, city: city, query: '' });
      } else {
        showVendors({ category: cat, city: '', query: '' });
      }
    });
  });

  /* Hero search */
  var heroForm = document.getElementById('heroSearch');
  heroForm.addEventListener('submit', function (e) {
    e.preventDefault();
    showVendors({
      category: document.getElementById('vendorType').value,
      city: document.getElementById('citySelect').value,
      query: ''
    });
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
    return document.querySelector(a.getAttribute('href'));
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        navLinks.forEach(function (a) {
          a.classList.toggle('is-current', a.getAttribute('href') === id);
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

  function runGlobalSearch(value) {
    var q = (value || '').trim();
    var known = ['Venues', 'Photographers', 'Makeup', 'Decorators', 'Invitations', 'Mehndi'];
    var cat = '';
    var city = '';
    known.forEach(function (k) { if (q.toLowerCase().indexOf(k.toLowerCase()) !== -1) cat = k; });
    vendors.forEach(function (v) { if (q.toLowerCase().indexOf(v.city.toLowerCase().split(' ')[0]) !== -1) city = v.city; });
    state.category = cat;
    state.city = city;
    state.query = q;
    queryEl.value = q;
    renderVendors();
    if (dialog.open) dialog.close();
    showVendors({});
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

  /* Log in (demo) */
  document.getElementById('loginBtn').addEventListener('click', function () {
    alert('Login is not connected in this demo. Browse vendors as a guest.');
  });

  /* Dost Genie link opens chat */
  document.getElementById('genieLink').addEventListener('click', function (e) {
    e.preventDefault();
    chatWidget.hidden = false;
    chatInput.focus();
  });

  /* App form */
  var appForm = document.getElementById('appForm');
  var appMsg = document.getElementById('appMsg');
  appForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var phone = document.getElementById('phone').value.replace(/\D/g, '');
    appMsg.classList.remove('error');
    if (phone.length !== 10) {
      appMsg.textContent = 'Enter a 10 digit mobile number.';
      appMsg.classList.add('error');
      return;
    }
    appMsg.textContent = 'Thanks! A link would go to +91 ' + phone + '. (Demo only, no SMS sent.)';
    appForm.reset();
  });

  /* Review form */
  var reviewForm = document.getElementById('reviewForm');
  var reviewMsg = document.getElementById('reviewMsg');
  reviewForm.addEventListener('submit', function (e) {
    e.preventDefault();
    reviewMsg.classList.remove('error');
    reviewMsg.textContent = 'Thanks for sharing! (Demo only, the review is not stored.)';
    reviewForm.reset();
  });

  /* Dost AI chat */
  var chatBtn = document.getElementById('chatBtn');
  var chatWidget = document.getElementById('chatWidget');
  var chatLog = document.getElementById('chatLog');
  var chatForm = document.getElementById('chatForm');
  var chatInput = document.getElementById('chatInput');

  function replyFor(text) {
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
    if (!text) return;
    var user = document.createElement('p');
    user.className = 'user';
    user.textContent = text;
    chatLog.appendChild(user);
    var bot = document.createElement('p');
    bot.className = 'bot';
    bot.textContent = replyFor(text);
    chatLog.appendChild(bot);
    chatInput.value = '';
    chatLog.scrollTop = chatLog.scrollHeight;
  });

  renderVendors();
})();
