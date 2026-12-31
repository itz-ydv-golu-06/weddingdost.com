/* All Vendors page (overview): hero search, category rows, vendor carousels, city tiles and header menu. The full filterable list lives on vendors/all/. Data comes from vendor-data.js. */
(function () {
  'use strict';

  var ALL = window.WD_VENDORS || [];
  var GROUPS = window.WD_VENDOR_GROUPS || [];
  var CATS = window.WD_VENDOR_CATEGORIES || [];
  var CITY_COUNTS = window.WD_VENDOR_CITIES || [];

  var $ = function (id) { return document.getElementById(id); };
  var IMG = '../assets/img/';
  var PROFILE = 'profile/?vendor=';
  var CAT = {};
  CATS.forEach(function (c) { CAT[c.slug] = c; });

  var PLURAL = {
    Photographers: 'Photographers', Cinematographers: 'Cinematographers', Makeup: 'Makeup Artists',
    Hairstylists: 'Hairstylists', Mehndi: 'Mehndi Artists', Decorators: 'Decorators',
    Planners: 'Wedding Planners', Caterers: 'Caterers', DJs: 'DJs & Live Bands'
  };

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

  /* ---------- Cards: every card opens the vendor profile page ---------- */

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

  /* ---------- Category rows ---------- */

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
                  '<span class="vnd-service-img"><img src="' + window.WD_IMG(IMG, escapeHtml(it.img)) + '" alt="' + escapeHtml(it.label) + '" loading="lazy" /></span>' +
                  '<strong>' + escapeHtml(it.label) + '</strong>' +
                  '<span class="vnd-service-note">' + escapeHtml(it.note) + '</span>' +
                  '<em>Explore <span aria-hidden="true">\u2192</span></em>' +
                '</a>'
              );
            }).join('') +
          '</div>' +
        '</section>'
      );
    }).join('');
  }

  /* ---------- Hero search: sends the choice to the All Vendors list page ---------- */

  function fillSelect(el) {
    cities().forEach(function (c) {
      var o = document.createElement('option');
      o.value = c;
      o.textContent = c;
      el.appendChild(o);
    });
  }

  function drawSearchOptions() {
    fillSelect($('searchCity'));
    CATS.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.slug;
      o.textContent = PLURAL[c.slug] || c.slug;
      $('searchCat').appendChild(o);
    });
  }

  $('vendorSearch').addEventListener('submit', function (e) {
    e.preventDefault();
    var params = new URLSearchParams();
    if ($('searchCity').value) params.set('city', $('searchCity').value);
    if ($('searchCat').value) params.set('category', $('searchCat').value);
    if ($('searchQ').value.trim()) params.set('q', $('searchQ').value.trim());
    var query = params.toString();
    location.href = 'all/' + (query ? '?' + query : '');
  });

  /* ---------- Card carousels (Popular Wedding Photographers, Top Bridal Makeup Artists) ---------- */

  function setupCarousel(id, list) {
    var track = $(id);
    if (!track) return;
    track.innerHTML = list.map(cardHtml).join('');
    var box = track.closest('.vnd-carousel');
    var step = function () {
      var card = track.querySelector('.vnd-card');
      return card ? card.getBoundingClientRect().width + 18 : 280;
    };
    box.querySelectorAll('.vnd-arrow').forEach(function (b) {
      b.addEventListener('click', function () {
        track.scrollBy({ left: (b.getAttribute('data-dir') === 'next' ? 1 : -1) * step(), behavior: 'smooth' });
      });
    });
    var update = function () {
      var max = track.scrollWidth - track.clientWidth - 2;
      box.querySelector('.vnd-arrow[data-dir="prev"]').disabled = track.scrollLeft <= 2;
      box.querySelector('.vnd-arrow[data-dir="next"]').disabled = track.scrollLeft >= max;
    };
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function drawStrips() {
    setupCarousel('topPhotogs', ALL.filter(function (v) { return v.category === 'Photographers'; }));
    setupCarousel('topMakeup', ALL.filter(function (v) { return v.category === 'Makeup'; }));
  }

  /* ---------- City tiles ---------- */

  function drawCities() {
    var list = CITY_COUNTS.map(function (c) {
      c.count = ALL.filter(function (v) { return v.city === c.name; }).length;
      return c;
    }).filter(function (c) { return c.count > 0; });
    $('cityGrid').innerHTML = list.map(function (c) {
      return (
        '<a class="vnd-city" href="all/?city=' + encodeURIComponent(c.name) + '">' +
          '<img src="' + window.WD_IMG(IMG, escapeHtml(c.img)) + '" alt="Wedding vendors in ' + escapeHtml(c.name) + '" loading="lazy" />' +
          '<span class="vnd-city-text"><strong>' + escapeHtml(c.name) + '</strong><em>' + c.count + (c.count === 1 ? ' vendor' : ' vendors') + '</em></span>' +
        '</a>'
      );
    }).join('');
  }

  /* ---------- Like hearts ---------- */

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
  drawGroups();
  drawSearchOptions();
  drawStrips();
  drawCities();
})();
