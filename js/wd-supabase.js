/* Supabase data, login and storage. Load after supabase-js and supabase-config.js.
   data-next="page.js" runs that script once vendors/venues have loaded.
   With no config, or if Supabase is unreachable, the site keeps its built-in sample data. */
(function () {
  'use strict';
  var next = document.currentScript.getAttribute('data-next');
  var cfg = window.WD_SUPABASE || {};
  var sb = cfg.url && cfg.key && window.supabase ? window.supabase.createClient(cfg.url, cfg.key) : null;

  /* A full URL or "storage:path" comes from Supabase Storage; a plain file name stays in assets/img. */
  window.WD_SB = sb;
  window.WD_BUSY = window.WD_BUSY || {};

  window.WD_IMG = function (base, value) {
    value = String(value || '');
    if (/^https?:\/\//.test(value)) return value;
    if (value.indexOf('storage:') === 0 && cfg.url) return cfg.url + '/storage/v1/object/public/wd-media/' + value.slice(8);
    return base + value;
  };

  function fail(message, status, code) {
    var e = new Error(message); e.status = status || 400; e.code = code || ''; return e;
  }

  /* Answers the same paths the old Node server did. */
  if (sb) window.WD_API = async function (path, opts) {
    var body = (opts && opts.body) || {};
    var res;
    if (path === '/api/reviews') {
      var session = (await sb.auth.getSession()).data.session;
      if (!session) throw fail('Log in to post your review.', 401);
      var author = '';
      var pr = await sb.from('profiles').select('full_name').eq('id', session.user.id).maybeSingle();
      if (!pr.error && pr.data) author = pr.data.full_name || '';
      res = await sb.from('reviews').insert({ user_id: session.user.id, body: body.body, author_name: author });
      if (res.error) throw fail('Could not post the review. Try again.');
      return { status: 'pending' };
    }
    if (path === '/api/app-link') {
      res = await sb.from('app_link_requests').insert({ phone: body.phone });
      if (res.error) throw fail('Could not save your request. Try again.');
      return { dev: true };
    }
    /* AI chat needs a secret key, so it cannot run in the browser: use the built-in replies. */
    throw fail('Chat is offline.', 0, 'NETWORK');
  };

  /* A business in the vendors table with category Venues also shows on the Venues pages. */
  function vendorToVenue(v) {
    var gallery = Array.isArray(v.gallery) ? v.gallery.filter(Boolean) : [];
    if (v.cover_url) gallery = [v.cover_url].concat(gallery.filter(function (u) { return u !== v.cover_url; }));
    if (!gallery.length) gallery = ['cat-venues.jpg'];
    var services = Array.isArray(v.services) ? v.services.filter(Boolean) : [];
    var unit = String(v.unit || '').trim();
    return {
      slug: v.slug,
      name: v.name,
      type: 'Wedding Venue',
      typeLabel: 'Wedding Venue',
      city: v.city || '',
      state: '',
      locality: v.loc || '',
      price: Number(v.price) || 0,
      priceUnit: unit || 'per plate',
      unit: unit || 'per plate',
      plate: /plate/i.test(unit) || !unit ? (Number(v.price) || 0) : 0,
      rental: 0,
      capacity: Number(v.capacity) || 0,
      capacityText: Number(v.capacity) ? String(v.capacity) + ' guests' : 'Ask the venue for guest capacity',
      rating: Number(v.rating) || 0,
      reviews: Number(v.reviews) || 0,
      featured: 0,
      gallery: gallery,
      photos: gallery.length,
      img: gallery[0],
      cover_url: v.cover_url || '',
      about: v.about || (v.name + ' is a wedding venue' + (v.loc ? ' in ' + v.loc : '') + (v.city ? ', ' + v.city : '') + '.'),
      venueFacilities: (Array.isArray(v.facilities) && v.facilities.length) ? v.facilities : (services.length ? services : ['Wedding functions', 'Custom setup']),
      facilities: Array.isArray(v.facilities) ? v.facilities : [],
      propertyOptions: Array.isArray(v.property_options) ? v.property_options : [],
      owner_id: v.owner_id || null,
      cateringPolicies: ['Ask the venue about catering options.'],
      accommodationText: 'Ask the venue about rooms for guests.',
      features: [], catering: [], accommodation: [], facilities: [],
      indoor: 0, outdoor: 0, rooms: Number(v.rooms) || 0,
      capacityRows: [],
      packages: Array.isArray(v.packages) ? v.packages.map(function (p) {
        return { name: p.name || 'Package', price: Number(p.price) || 0, guests: '', desc: p.note || '' };
      }) : [],
      guestReviews: [],
      faqs: []
    };
  }

  window.WD_IS_BUSY = function (slug, date) {
    if (!slug || !date) return false;
    var m = window.WD_BUSY && window.WD_BUSY[slug];
    return !!(m && m[date]);
  };

  async function loadData() {
    if (!sb) return;
    var jobs = [];
    jobs.push(sb.from('vendor_busy_dates').select('vendor_slug,busy_date').then(function (r) {
      if (!r.error && r.data) {
        var map = {};
        r.data.forEach(function (row) { (map[row.vendor_slug] = map[row.vendor_slug] || {})[row.busy_date] = true; });
        window.WD_BUSY = map;
      }
    }));
    if (window.WD_VENDORS) jobs.push(sb.from('vendors').select('*').eq('is_active', true).order('sort').then(function (r) {
      if (!r.error && r.data.length) window.WD_VENDORS = r.data;
    }));
    if (window.WD_VENUES) jobs.push(sb.from('venues').select('data').eq('is_active', true).order('sort').then(function (r) {
      var list = (!r.error && r.data.length) ? r.data.map(function (row) { return row.data; }).filter(Boolean) : [];
      var have = {};
      list.forEach(function (v) { if (v.slug) have[v.slug] = true; });
      return sb.from('vendors').select('*').eq('is_active', true).eq('category', 'Venues').order('sort').then(function (vr) {
        if (!vr.error && vr.data) {
          vr.data.forEach(function (v) {
            if (v.slug && !have[v.slug]) { have[v.slug] = true; list.push(vendorToVenue(v)); }
          });
        }
        if (list.length) window.WD_VENUES = list;
      });
    }));
    await Promise.race([Promise.all(jobs), new Promise(function (ok) { setTimeout(ok, 4000); })]);
  }

  loadData().catch(function (e) { console.warn('Supabase load failed', e); }).then(function () {
    if (!next) return;
    var s = document.createElement('script');
    s.src = next;
    document.body.appendChild(s);
  });
})();
