/* Vendor dashboard: overview, business profile, services, gallery, enquiries, bookings, reviews, analytics and plans. All data is in Supabase. */
(function () {
  'use strict';

  var sb = window.WD_SB;
  var $ = function (id) { return document.getElementById(id); };
  var user = null;
  var profile = null;
  var vendor = null;
  var CAT = {};
  var PLURAL = {};
  var IMG = '../../assets/img/';
  var enqCache = [];
  var bkCache = [];
  var plansCache = [];
  var subCache = null;
  var PAY_MSG = 'Run supabase/upgrade-4.sql in Supabase first.';

  (window.WD_VENDOR_CATEGORIES || []).forEach(function (c) { CAT[c.slug] = c; });
  var PLURALS = {
    Photographers: 'Photographers', Cinematographers: 'Cinematographers', Makeup: 'Makeup Artists',
    Hairstylists: 'Hairstylists', Mehndi: 'Mehndi Artists', Decorators: 'Decorators',
    Planners: 'Wedding Planners', Caterers: 'Caterers', DJs: 'DJs & Live Bands', Venues: 'Venues'
  };
  Object.keys(PLURALS).forEach(function (k) { PLURAL[k] = PLURALS[k]; });

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function say(el, text, isError) {
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('error', !!isError);
  }
  function cleanPhone(v) { return String(v || '').replace(/\D/g, ''); }
  function isEmail(v) { return /^\S+@\S+\.\S+$/.test(v); }
  function rupees(n) { return '\u20B9' + Number(n || 0).toLocaleString('en-IN'); }
  function initials(name) {
    var p = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return 'WD';
    return (p[0].charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase();
  }
  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function stars(r) {
    var n = Math.max(1, Math.min(5, Math.round(Number(r) || 0)));
    return '\u2605'.repeat(n) + '\u2606'.repeat(5 - n);
  }
  function dateKey(d) {
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  function logoHtml() {
    if (vendor && vendor.logo_url) return '<img src="' + escapeHtml(vendor.logo_url) + '" alt="Logo" />';
    return escapeHtml(initials(vendor && vendor.name));
  }
  function vendorImage() {
    if (!vendor) return IMG + 'cat-venues.jpg';
    if (vendor.cover_url) return vendor.cover_url;
    if (Array.isArray(vendor.gallery) && vendor.gallery.length) return vendor.gallery[0];
    var c = CAT[vendor.category] || { img: 'cat-venues.jpg' };
    return window.WD_IMG ? window.WD_IMG(IMG, vendor.img || c.img) : IMG + (vendor.img || c.img);
  }
  function tag(status) {
    var cls = status === 'active' || status === 'approved' || status === 'paid' || status === 'confirmed' || status === 'completed' || status === 'replied' ? 'ok'
      : (status === 'pending' || status === 'new' ? 'warn' : '');
    return '<span class="vd-pill ' + cls + '">' + escapeHtml(status) + '</span>';
  }
  function statusClass(s) {
    if (s === 'active' || s === 'approved' || s === 'paid' || s === 'confirmed' || s === 'completed') return 'ok';
    if (s === 'pending' || s === 'new') return 'warn';
    return '';
  }
  function pill(s, label) {
    return '<span class="vd-pill ' + statusClass(s) + '">' + escapeHtml(label || s) + '</span>';
  }
  function gateMsg(text, linkText, href) {
    $('vdGate').hidden = false;
    $('vdApp').hidden = true;
    $('vdGateText').textContent = text;
    if (linkText && href) {
      $('vdGateLink').textContent = linkText;
      $('vdGateLink').href = href;
      $('vdGateLink').hidden = false;
    } else {
      $('vdGateLink').hidden = true;
    }
  }

  function renderBars(el, labels, values) {
    var max = Math.max.apply(null, values.concat([1]));
    el.innerHTML = labels.map(function (label, i) {
      var v = values[i] || 0;
      var h = v ? Math.max(8, Math.round(v / max * 112)) : 2;
      return '<div class="vd-barcol">' +
        '<span class="vd-barval">' + v + '</span>' +
        '<span class="vd-barfill' + (v ? '' : ' zero') + '" style="height:' + h + 'px"></span>' +
        '<span class="vd-barlabel">' + escapeHtml(label) + '</span>' +
      '</div>';
    }).join('');
  }

  /* ---------- Top card and strength ---------- */

  function renderTop() {
    var name = vendor.name || 'Your business';
    $('ovName').textContent = name;
    var c = CAT[vendor.category];
    $('ovCat').textContent = PLURAL[vendor.category] || (c ? c.label + 's' : (vendor.category || 'Vendor'));
    $('ovLoc').textContent = [vendor.loc, vendor.city].filter(Boolean).join(', ') || 'Add your city in Business Profile';
    $('ovStatus').innerHTML = pill(vendor.is_active ? 'active' : 'pending', vendor.is_active ? 'Visible on site' : 'Pending admin review');
    $('ovLogo').innerHTML = logoHtml();
    var active = !!vendor.is_active;
    var link = '../profile/?vendor=' + encodeURIComponent(vendor.slug);
    $('ovViewLink').href = link;
    $('ovViewLink').hidden = !active;
    $('ovViewLink').style.display = active ? '' : 'none';
    $('stRating').textContent = Number(vendor.rating || 0).toFixed(1);
    $('stReviews').textContent = Number(vendor.reviews || 0) + ' review' + (Number(vendor.reviews || 0) === 1 ? '' : 's');
    renderStrength();
  }

  function renderStrength() {
    var s = Array.isArray(vendor.services) ? vendor.services : [];
    var p = Array.isArray(vendor.packages) ? vendor.packages : [];
    var g = Array.isArray(vendor.gallery) ? vendor.gallery : [];
    var checks = [
      { ok: !!(vendor.name && vendor.name.length > 1), label: 'Business name' },
      { ok: !!vendor.category, label: 'Category' },
      { ok: !!(vendor.city && vendor.city.length > 1), label: 'City' },
      { ok: !!(vendor.loc && vendor.loc.length > 1), label: 'Area / locality' },
      { ok: Number(vendor.price) > 0, label: 'Starting price' },
      { ok: !!(vendor.about && vendor.about.length >= 40), label: 'About the business (40+ characters)' },
      { ok: /^[6-9]\d{9}$/.test(vendor.phone || ''), label: 'Business phone' },
      { ok: !!(vendor.cover_url || g.length), label: 'Cover photo or portfolio photo' },
      { ok: !!vendor.logo_url, label: 'Logo' },
      { ok: s.length > 0, label: 'At least one service' },
      { ok: p.length > 0, label: 'At least one package' },
      { ok: Array.isArray(vendor.facilities) && vendor.facilities.length > 0, label: 'At least one facility' }
    ];
    var done = checks.filter(function (c) { return c.ok; }).length;
    var pct = Math.round(done / checks.length * 100);
    $('vdStrengthBar').style.width = pct + '%';
    $('vdStrengthText').textContent = pct + '% complete';
    var missing = checks.filter(function (c) { return !c.ok; }).map(function (c) { return '<li>' + escapeHtml(c.label) + '</li>'; }).join('');
    $('vdMissing').innerHTML = missing ? '<li class="vd-muted" style="list-style:none;margin-left:-18px">To finish your profile:</li>' + missing : '';
  }

  /* ---------- Overview ---------- */

  async function loadOverview() {
    var slug = vendor.slug;
    var start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 6);

    var results = await Promise.all([
      sb.from('vendor_views').select('id', { count: 'exact', head: true }).eq('vendor_slug', slug),
      sb.from('enquiries').select('id', { count: 'exact', head: true }).eq('vendor_slug', slug),
      sb.from('bookings').select('id', { count: 'exact', head: true }).eq('vendor_slug', slug),
      sb.from('vendor_views').select('created_at').eq('vendor_slug', slug).gte('created_at', start.toISOString()),
      sb.from('enquiries').select('*').eq('vendor_slug', slug).order('created_at', { ascending: false }).limit(5)
    ]);
    var vCount = results[0], eCount = results[1], bCount = results[2], views = results[3], recent = results[4];

    $('stViews').textContent = vCount.error ? '—' : (vCount.count || 0);
    $('stEnq').textContent = eCount.error ? '—' : (eCount.count || 0);
    $('stBook').textContent = bCount.error ? '—' : (bCount.count || 0);

    if (views.error) {
      $('ovChart').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
    } else {
      var days = [], labels = [], counts = {};
      for (var i = 0; i < 7; i++) {
        var d = new Date(start);
        d.setDate(start.getDate() + i);
        var key = dateKey(d);
        days.push(key);
        labels.push(d.toLocaleDateString('en-IN', { weekday: 'short' }));
        counts[key] = 0;
      }
      (views.data || []).forEach(function (r) {
        var k = dateKey(new Date(r.created_at));
        if (k in counts) counts[k]++;
      });
      renderBars($('ovChart'), labels, days.map(function (k) { return counts[k]; }));
    }

    if (recent.error) {
      $('ovRecentEnq').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
    } else if (!recent.data.length) {
      $('ovRecentEnq').innerHTML = '<p class="vd-muted">No enquiries yet. Couples send quote requests from your public profile page.</p>';
    } else {
      $('ovRecentEnq').innerHTML = recent.data.map(function (e) {
        var bits = [];
        if (e.wedding_date) bits.push('Wedding ' + fmtDate(e.wedding_date));
        if (e.guests) bits.push(e.guests + ' guests');
        bits.push('Sent ' + fmtDate(e.created_at));
        return '<div class="vd-row">' +
          '<div class="vd-row-main"><strong>' + escapeHtml(e.name) + '</strong>' +
            '<span>' + escapeHtml(e.phone || '') + (bits.length ? ' &middot; ' + escapeHtml(bits.join(' · ')) : '') + '</span></div>' +
          pill(e.status) +
        '</div>';
      }).join('');
    }
  }

  /* ---------- Business profile ---------- */

  function fillCategoryOptions() {
    var sel = $('bCategory');
    sel.innerHTML = '<option value="">Select a category</option>';
    var seen = {};
    (window.WD_VENDOR_CATEGORIES || []).forEach(function (c) {
      seen[c.slug] = true;
      var o = document.createElement('option');
      o.value = c.slug;
      o.textContent = PLURAL[c.slug] || c.label;
      sel.appendChild(o);
    });
    if (vendor.category && !seen[vendor.category]) {
      var extra = document.createElement('option');
      extra.value = vendor.category;
      extra.textContent = vendor.category;
      sel.appendChild(extra);
    }
  }

  function fillBusinessForm() {
    $('bName').value = vendor.name || '';
    $('bCategory').value = vendor.category || '';
    $('bCity').value = vendor.city || '';
    $('bLoc').value = vendor.loc || '';
    $('bPrice').value = vendor.price || '';
    $('bUnit').value = vendor.unit || '';
    $('bPhone').value = vendor.phone || '';
    $('bEmail').value = vendor.email || '';
    $('bYear').value = vendor.established_year || '';
    $('bCapacity').value = Number(vendor.capacity) > 0 ? vendor.capacity : '';
    $('bRooms').value = Number(vendor.rooms) > 0 ? vendor.rooms : '';
    $('bAbout').value = vendor.about || '';
    renderBusinessMedia();
    renderFacilities();
  }
  function renderBusinessMedia() {
    var cover = $('bpCover');
    if (vendor.cover_url) cover.innerHTML = '<img src="' + escapeHtml(vendor.cover_url) + '" alt="Cover photo" />';
    else cover.textContent = 'No cover photo yet';
    $('bpLogo').innerHTML = logoHtml();
  }

  async function updateVendor(patch, msgEl, okText) {
    var res = await sb.from('vendors').update(patch).eq('slug', vendor.slug);
    if (res.error) {
      say(msgEl, res.error.message || 'Could not save. Try again.', true);
      return false;
    }
    Object.keys(patch).forEach(function (k) { vendor[k] = patch[k]; });
    if (okText) say(msgEl, okText);
    return true;
  }

  $('bizForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = $('bizMsg');
    var name = $('bName').value.trim();
    var category = $('bCategory').value;
    var city = $('bCity').value.trim();
    var loc = $('bLoc').value.trim();
    var price = Number($('bPrice').value);
    var unit = $('bUnit').value.trim();
    var phone = cleanPhone($('bPhone').value);
    var email = $('bEmail').value.trim();
    var year = $('bYear').value;
    var capacity = $('bCapacity').value;
    var rooms = $('bRooms').value;
    var about = $('bAbout').value.trim();
    if (name.length < 2) return say(msg, 'Enter your business name.', true);
    if (!category) return say(msg, 'Select a category.', true);
    if (city.length < 2) return say(msg, 'Enter your city.', true);
    if (loc.length < 2) return say(msg, 'Enter your area or locality.', true);
    if (!(price >= 0)) return say(msg, 'Enter a valid starting price.', true);
    if (phone && !/^[6-9]\d{9}$/.test(phone)) return say(msg, 'Enter a valid 10 digit phone number.', true);
    if (email && !isEmail(email)) return say(msg, 'Enter a valid email address.', true);
    if (year && (Number(year) < 1900 || Number(year) > 2100)) return say(msg, 'Enter a valid year between 1900 and 2100.', true);
    if (capacity !== '' && Number(capacity) < 0) return say(msg, 'Enter a valid guest capacity.', true);
    if (rooms !== '' && Number(rooms) < 0) return say(msg, 'Enter a valid room count.', true);
    var btn = $('bizSave');
    btn.disabled = true;
    say(msg, 'Saving\u2026');
    var ok = await updateVendor({
      name: name, category: category, city: city, loc: loc, price: Math.round(price), unit: unit,
      phone: phone, email: email, established_year: year ? Number(year) : null, about: about,
      capacity: capacity === '' ? null : Math.round(Number(capacity)),
      rooms: rooms === '' ? null : Math.round(Number(rooms))
    }, msg, 'Business profile saved.');
    btn.disabled = false;
    if (ok) { renderTop(); fillBusinessForm(); }
  });

  async function uploadImage(file, folder) {
    if (!file) return { error: 'Pick a photo.' };
    if (['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) === -1) return { error: 'Use a JPG, PNG or WebP photo.' };
    if (file.size > 5 * 1024 * 1024) return { error: 'Photo must be under 5 MB.' };
    var ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    var path = 'vendors/' + user.id + '/' + folder + '-' + Date.now() + '-' + Math.floor(Math.random() * 1000) + '.' + ext;
    var up = await sb.storage.from('wd-media').upload(path, file, { upsert: true });
    if (up.error) return { error: 'Could not upload. Make sure you ran supabase/upgrade-4.sql (storage rules).' };
    var pub = sb.storage.from('wd-media').getPublicUrl(path);
    var url = pub && pub.data && pub.data.publicUrl;
    if (!url) return { error: 'Could not get the photo link. Try again.' };
    return { url: url };
  }

  $('coverBtn').addEventListener('click', function () { $('coverInput').click(); });
  $('logoBtn').addEventListener('click', function () { $('logoInput').click(); });

  $('coverInput').addEventListener('change', async function () {
    var file = this.files && this.files[0];
    var msg = $('mediaMsg');
    this.value = '';
    if (!file) return;
    say(msg, 'Uploading cover photo\u2026');
    var r = await uploadImage(file, 'cover');
    if (r.error) return say(msg, r.error, true);
    var ok = await updateVendor({ cover_url: r.url }, msg, 'Cover photo updated.');
    if (ok) { renderBusinessMedia(); renderGallery(); }
  });

  $('logoInput').addEventListener('change', async function () {
    var file = this.files && this.files[0];
    var msg = $('mediaMsg');
    this.value = '';
    if (!file) return;
    say(msg, 'Uploading logo\u2026');
    var r = await uploadImage(file, 'logo');
    if (r.error) return say(msg, r.error, true);
    var ok = await updateVendor({ logo_url: r.url }, msg, 'Logo updated.');
    if (ok) { renderBusinessMedia(); renderTop(); }
  });

  /* ---------- Services and packages ---------- */

  function renderServices() {
    var list = $('svList');
    var arr = Array.isArray(vendor.services) ? vendor.services : [];
    if (!arr.length) {
      list.innerHTML = '<p class="vd-muted">No services yet. Add what you offer below.</p>';
      return;
    }
    list.innerHTML = arr.map(function (s, i) {
      return '<span class="vd-chip">' + escapeHtml(s) +
        '<button type="button" data-sv-remove="' + i + '" aria-label="Remove ' + escapeHtml(s) + '">&times;</button></span>';
    }).join('');
  }
  function renderPackages() {
    var box = $('pkList');
    var arr = Array.isArray(vendor.packages) ? vendor.packages : [];
    if (!arr.length) {
      box.innerHTML = '<p class="vd-muted">No packages yet. Add your first package below.</p>';
      return;
    }
    var unit = vendor.unit ? ' ' + vendor.unit : '';
    box.innerHTML = arr.map(function (p, i) {
      return '<div class="vd-pkg">' +
        '<button type="button" data-pk-remove="' + i + '" aria-label="Remove package">&times;</button>' +
        '<h4>' + escapeHtml(p.name || 'Package') + '</h4>' +
        '<strong>' + rupees(p.price) + escapeHtml(unit) + '</strong>' +
        '<p>' + escapeHtml(p.note || '') + '</p>' +
      '</div>';
    }).join('');
  }

  $('svForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = $('svMsg');
    var input = $('svInput');
    var val = input.value.trim();
    if (val.length < 2) return say(msg, 'Type a service name first.', true);
    var arr = (Array.isArray(vendor.services) ? vendor.services : []).slice();
    if (arr.some(function (s) { return s.toLowerCase() === val.toLowerCase(); })) return say(msg, 'That service is already in your list.', true);
    arr.push(val);
    say(msg, 'Saving\u2026');
    if (await updateVendor({ services: arr }, msg, 'Service added.')) {
      input.value = '';
      renderServices();
      renderStrength();
    }
  });

  $('svList').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('[data-sv-remove]') : null;
    if (!btn) return;
    var arr = (Array.isArray(vendor.services) ? vendor.services : []).slice();
    arr.splice(Number(btn.getAttribute('data-sv-remove')), 1);
    if (await updateVendor({ services: arr }, $('svMsg'), 'Service removed.')) {
      renderServices();
      renderStrength();
    }
  });

  $('pkForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = $('pkMsg');
    var name = $('pkName').value.trim();
    var price = $('pkPrice').value;
    var note = $('pkNote').value.trim();
    if (name.length < 2) return say(msg, 'Enter a package name.', true);
    if (price === '' || Number(price) < 0) return say(msg, 'Enter a valid package price.', true);
    var arr = (Array.isArray(vendor.packages) ? vendor.packages : []).slice();
    arr.push({ name: name, price: Math.round(Number(price)), note: note });
    say(msg, 'Saving\u2026');
    if (await updateVendor({ packages: arr }, msg, 'Package added.')) {
      $('pkForm').reset();
      renderPackages();
      renderStrength();
    }
  });

  $('pkList').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('[data-pk-remove]') : null;
    if (!btn) return;
    var arr = (Array.isArray(vendor.packages) ? vendor.packages : []).slice();
    arr.splice(Number(btn.getAttribute('data-pk-remove')), 1);
    if (await updateVendor({ packages: arr }, $('pkMsg'), 'Package removed.')) {
      renderPackages();
      renderStrength();
    }
  });

  /* ---------- Gallery ---------- */

  function renderGallery() {
    var grid = $('galGrid');
    var arr = Array.isArray(vendor.gallery) ? vendor.gallery : [];
    if (!arr.length) {
      grid.innerHTML = '<p class="vd-muted">No photos yet. Upload photos of your work.</p>';
      return;
    }
    grid.innerHTML = arr.map(function (url, i) {
      var isCover = vendor.cover_url ? vendor.cover_url === url : i === 0;
      return '<div class="vd-gal-item">' +
        '<img src="' + escapeHtml(url) + '" alt="Portfolio photo ' + (i + 1) + '" loading="lazy" />' +
        (isCover ? '<span class="vd-gal-tag">Cover</span>' : '') +
        '<div class="vd-gal-actions">' +
          (isCover ? '' : '<button type="button" data-gal-cover="' + i + '">Set cover</button>') +
          '<button type="button" class="danger" data-gal-remove="' + i + '">Remove</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  $('galBtn').addEventListener('click', function () { $('galInput').click(); });

  $('galInput').addEventListener('change', async function () {
    var files = Array.prototype.slice.call(this.files || []);
    var msg = $('galMsg');
    this.value = '';
    if (!files.length) return;
    var btn = $('galBtn');
    btn.disabled = true;
    var arr = (Array.isArray(vendor.gallery) ? vendor.gallery : []).slice();
    var added = 0;
    for (var i = 0; i < files.length; i++) {
      say(msg, 'Uploading photo ' + (i + 1) + ' of ' + files.length + '\u2026');
      var r = await uploadImage(files[i], 'gallery');
      if (r.error) { say(msg, r.error, true); break; }
      arr.push(r.url);
      added++;
    }
    if (added) {
      var patch = { gallery: arr };
      if (!vendor.cover_url && arr.length) patch.cover_url = arr[0];
      var ok = await updateVendor(patch, msg, added + ' photo' + (added > 1 ? 's' : '') + ' uploaded.');
      if (ok) {
        renderGallery();
        renderBusinessMedia();
        renderStrength();
      }
    }
    btn.disabled = false;
  });

  $('galGrid').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    var arr = (Array.isArray(vendor.gallery) ? vendor.gallery : []).slice();
    var msg = $('galMsg');
    var cover = btn.getAttribute('data-gal-cover');
    var remove = btn.getAttribute('data-gal-remove');
    if (cover !== null) {
      var url = arr[Number(cover)];
      if (!url) return;
      if (await updateVendor({ cover_url: url }, msg, 'Cover photo updated.')) {
        renderGallery();
        renderBusinessMedia();
      }
      return;
    }
    if (remove !== null) {
      var idx = Number(remove);
      var removed = arr[idx];
      arr.splice(idx, 1);
      var patch = { gallery: arr };
      if (removed && vendor.cover_url === removed) patch.cover_url = arr[0] || '';
      if (await updateVendor(patch, msg, 'Photo removed.')) {
        renderGallery();
        renderBusinessMedia();
        renderStrength();
      }
    }
  });

  /* ---------- Enquiries ---------- */

  function renderEnquiries() {
    var box = $('enqList');
    if (!enqCache.length) {
      box.innerHTML = '<p class="vd-muted">No enquiries yet. Couples send quote requests from your public profile page.</p>';
      return;
    }
    box.innerHTML = enqCache.map(function (e) {
      var opts = ['new', 'replied', 'closed'].map(function (s) {
        return '<option value="' + s + '"' + (e.status === s ? ' selected' : '') + '>' + s + '</option>';
      }).join('');
      var meta = [];
      if (e.phone) meta.push('<span>Phone: ' + escapeHtml(e.phone) + '</span>');
      if (e.wedding_date) meta.push('<span>Wedding: ' + escapeHtml(fmtDate(e.wedding_date)) + '</span>');
      if (e.guests) meta.push('<span>Guests: ' + escapeHtml(e.guests) + '</span>');
      meta.push('<span>Sent: ' + escapeHtml(fmtDate(e.created_at)) + '</span>');
      return '<article class="vd-enq">' +
        '<div class="vd-enq-head">' +
          '<strong>' + escapeHtml(e.name || 'Couple') + '</strong>' +
          '<label class="sr-only" for="enq-' + escapeHtml(e.id) + '">Enquiry status</label>' +
          '<select id="enq-' + escapeHtml(e.id) + '" data-enq-status="' + escapeHtml(e.id) + '">' + opts + '</select>' +
        '</div>' +
        '<div class="vd-enq-meta">' + meta.join('') + '</div>' +
        (e.message ? '<p>' + escapeHtml(e.message) + '</p>' : '') +
      '</article>';
    }).join('');
  }
  function renderEnqBadge() {
    var n = enqCache.filter(function (e) { return e.status === 'new'; }).length;
    var b = $('enqBadge');
    b.hidden = !n;
    b.textContent = n;
  }

  async function loadEnquiries() {
    var res = await sb.from('enquiries').select('*').eq('vendor_slug', vendor.slug).order('created_at', { ascending: false });
    if (res.error) {
      $('enqList').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
      return;
    }
    enqCache = res.data || [];
    renderEnquiries();
    renderEnqBadge();
  }

  $('enqList').addEventListener('change', async function (e) {
    var sel = e.target.closest ? e.target.closest('[data-enq-status]') : null;
    if (!sel) return;
    var id = sel.getAttribute('data-enq-status');
    var status = sel.value;
    var res = await sb.from('enquiries').update({ status: status }).eq('id', id);
    if (res.error) return say($('enqMsg'), 'Could not update the enquiry. Try again.', true);
    enqCache.forEach(function (x) { if (x.id === id) x.status = status; });
    renderEnqBadge();
    say($('enqMsg'), 'Enquiry marked as ' + status + '.');
  });

  /* ---------- Bookings ---------- */

  function renderBookings() {
    var box = $('bkList');
    if (!bkCache.length) {
      box.innerHTML = '<p class="vd-muted">No bookings yet. Add your first booking above.</p>';
      return;
    }
    box.innerHTML = '<table class="vd-table"><thead><tr>' +
      '<th>Customer</th><th>Event</th><th>Date</th><th>Guests</th><th>Amount</th><th>Status</th><th></th>' +
      '</tr></thead><tbody>' +
      bkCache.map(function (b) {
        var opts = ['pending', 'confirmed', 'completed', 'cancelled'].map(function (s) {
          return '<option value="' + s + '"' + (b.status === s ? ' selected' : '') + '>' + s + '</option>';
        }).join('');
        return '<tr>' +
          '<td><strong>' + escapeHtml(b.customer_name) + '</strong><br><small>' + escapeHtml(b.phone || '') + '</small></td>' +
          '<td>' + escapeHtml(b.event_type || '') + (b.notes ? '<br><small>' + escapeHtml(b.notes) + '</small>' : '') + '</td>' +
          '<td>' + escapeHtml(fmtDate(b.event_date)) + '</td>' +
          '<td>' + escapeHtml(b.guests || 0) + '</td>' +
          '<td>' + escapeHtml(rupees(b.amount)) + '</td>' +
          '<td><label class="sr-only" for="bk-' + escapeHtml(b.id) + '">Booking status</label>' +
            '<select id="bk-' + escapeHtml(b.id) + '" data-bk-status="' + escapeHtml(b.id) + '">' + opts + '</select></td>' +
          '<td><button type="button" class="vd-mini-danger" data-bk-delete="' + escapeHtml(b.id) + '">Delete</button></td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  async function loadBookings() {
    var res = await sb.from('bookings').select('*').eq('vendor_slug', vendor.slug).order('event_date', { ascending: false });
    if (res.error) {
      $('bkList').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
      return;
    }
    bkCache = res.data || [];
    renderBookings();
  }

  $('bkForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = $('bkMsg');
    var name = $('bkName').value.trim();
    var phone = cleanPhone($('bkPhone').value);
    var type = $('bkType').value;
    var date = $('bkDate').value;
    var guests = Number($('bkGuests').value || 0);
    var amount = Number($('bkAmount').value || 0);
    var notes = $('bkNotes').value.trim();
    if (name.length < 2) return say(msg, 'Enter the customer name.', true);
    if (!/^[6-9]\d{9}$/.test(phone)) return say(msg, 'Enter a valid 10 digit mobile number.', true);
    if (!date) return say(msg, 'Pick the event date.', true);
    if (guests < 0 || guests > 100000) return say(msg, 'Enter a valid guest count.', true);
    if (amount < 0) return say(msg, 'Enter a valid amount.', true);
    var btn = $('bkSave');
    btn.disabled = true;
    say(msg, 'Saving\u2026');
    var res = await sb.from('bookings').insert({
      vendor_slug: vendor.slug, customer_name: name, phone: phone, event_type: type,
      event_date: date, guests: Math.round(guests), amount: Math.round(amount), notes: notes, status: 'pending'
    });
    btn.disabled = false;
    if (res.error) return say(msg, 'Could not add the booking. Make sure you ran supabase/upgrade-4.sql.', true);
    say(msg, 'Booking added.');
    $('bkForm').reset();
    await loadBookings();
    await refreshBusyForDate(date);
  });

  $('bkList').addEventListener('change', async function (e) {
    var sel = e.target.closest ? e.target.closest('[data-bk-status]') : null;
    if (!sel) return;
    var id = sel.getAttribute('data-bk-status');
    var res = await sb.from('bookings').update({ status: sel.value }).eq('id', id);
    if (res.error) return alert('Could not update the booking. Try again.');
    say($('bkMsg'), 'Booking updated.');
    var row = bkCache.filter(function (x) { return x.id === id; })[0];
    if (row) { row.status = sel.value; await refreshBusyForDate(row.event_date); }
  });

  $('bkList').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('[data-bk-delete]') : null;
    if (!btn) return;
    if (!confirm('Delete this booking?')) return;
    var delId = btn.getAttribute('data-bk-delete');
    var gone = bkCache.filter(function (x) { return x.id === delId; })[0];
    var res = await sb.from('bookings').delete().eq('id', delId);
    if (res.error) return alert('Could not delete the booking. Try again.');
    say($('bkMsg'), 'Booking deleted.');
    await loadBookings();
    if (gone) await refreshBusyForDate(gone.event_date);
  });

  /* ---------- Reviews ---------- */

  var reviewCache = [];

  function renderReviews() {
    var approved = reviewCache.filter(function (r) { return r.status === 'approved'; });
    var rated = approved.filter(function (r) { return r.rating; });
    var avg = rated.length
      ? (rated.reduce(function (s, r) { return s + Number(r.rating); }, 0) / rated.length)
      : Number(vendor.rating || 0);
    $('rvAvg').textContent = avg.toFixed(1);
    $('rvStars').textContent = stars(avg);
    $('rvCount').textContent = approved.length + ' approved review' + (approved.length === 1 ? '' : 's');
    var total = approved.length;
    var bars = '';
    for (var n = 5; n >= 1; n--) {
      var c = approved.filter(function (r) { return Number(r.rating) === n; }).length;
      var pct = total ? Math.round(c / total * 100) : 0;
      bars += '<div class="vd-rv-line"><span>' + n + ' \u2605</span><span class="vd-rv-track"><i style="width:' + pct + '%"></i></span><span>' + c + '</span></div>';
    }
    $('rvBars').innerHTML = bars;

    if (!reviewCache.length) {
      $('rvList').innerHTML = '<article class="vd-card"><p class="vd-muted">No reviews yet. Couples can review your business from your public profile page.</p></article>';
      return;
    }
    $('rvList').innerHTML = reviewCache.map(function (r) {
      var who = r.author_name || 'Guest';
      var reply = r.vendor_reply ? '<div class="vd-rv-reply"><strong>Your reply</strong>' + escapeHtml(r.vendor_reply) + '</div>' : '';
      return '<article class="vd-rv">' +
        '<div class="vd-rv-head"><strong>' + escapeHtml(who) + (r.status !== 'approved' ? ' ' + tag(r.status) : '') + '</strong>' +
          '<span>' + escapeHtml(fmtDate(r.created_at)) + '</span></div>' +
        (r.rating ? '<p class="vd-stars" aria-label="' + escapeHtml(r.rating) + ' out of 5 stars">' + stars(r.rating) + '</p>' : '') +
        '<p class="vd-rv-body">' + escapeHtml(r.body) + '</p>' +
        reply +
        '<form class="vd-rv-form" data-reply-form="' + escapeHtml(r.id) + '">' +
          '<label class="sr-only" for="rp-' + escapeHtml(r.id) + '">Reply to review</label>' +
          '<input id="rp-' + escapeHtml(r.id) + '" type="text" maxlength="500" placeholder="' + (r.vendor_reply ? 'Update your reply' : 'Write a public reply') + '" />' +
          '<button class="btn btn-maroon" type="submit">' + (r.vendor_reply ? 'Update reply' : 'Reply') + '</button>' +
        '</form>' +
      '</article>';
    }).join('');
  }

  async function loadReviews() {
    var res = await sb.from('reviews').select('*').eq('vendor_slug', vendor.slug).order('created_at', { ascending: false });
    if (res.error) {
      $('rvList').innerHTML = '<article class="vd-card"><p class="vd-muted">' + PAY_MSG + '</p></article>';
      return;
    }
    reviewCache = res.data || [];
    renderReviews();
  }

  $('rvList').addEventListener('submit', async function (e) {
    var form = e.target.closest ? e.target.closest('[data-reply-form]') : null;
    if (!form) return;
    e.preventDefault();
    var id = form.getAttribute('data-reply-form');
    var input = form.querySelector('input');
    var text = input.value.trim();
    if (text.length < 2) return say($('rvMsg'), 'Write a reply first.', true);
    var res = await sb.rpc('vendor_reply_review', { p_review_id: Number(id), p_reply: text });
    if (res.error || res.data === false) return say($('rvMsg'), 'Could not save the reply. Make sure you ran supabase/upgrade-4.sql.', true);
    say($('rvMsg'), 'Reply saved.');
    loadReviews();
  });

  /* ---------- Analytics ---------- */

  async function loadAnalytics() {
    var slug = vendor.slug;
    var start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 55);

    var results = await Promise.all([
      sb.from('vendor_views').select('id', { count: 'exact', head: true }).eq('vendor_slug', slug),
      sb.from('enquiries').select('id', { count: 'exact', head: true }).eq('vendor_slug', slug),
      sb.from('bookings').select('id', { count: 'exact', head: true }).eq('vendor_slug', slug),
      sb.from('vendor_views').select('created_at').eq('vendor_slug', slug).gte('created_at', start.toISOString()),
      sb.from('enquiries').select('created_at, status').eq('vendor_slug', slug)
    ]);
    var viewsCount = results[0], enqCount = results[1], bkCount = results[2], views = results[3], enqs = results[4];

    var vc = viewsCount.error ? 0 : (viewsCount.count || 0);
    var ec = enqCount.error ? 0 : (enqCount.count || 0);
    var bc = bkCount.error ? 0 : (bkCount.count || 0);
    $('anViews').textContent = viewsCount.error ? '—' : vc;
    $('anEnq').textContent = enqCount.error ? '—' : ec;
    $('anBook').textContent = bkCount.error ? '—' : bc;
    $('anConv').textContent = ec ? Math.round(bc / ec * 100) + '%' : '0%';

    if (views.error) {
      $('anChart').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
    } else {
      var labels = [], counts = [], buckets = [];
      for (var i = 7; i >= 0; i--) {
        var s = new Date();
        s.setHours(0, 0, 0, 0);
        s.setDate(s.getDate() - (i * 7 + 6));
        var e = new Date(s);
        e.setDate(s.getDate() + 7);
        buckets.push({ start: s, end: e, n: 0 });
        labels.push(s.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
      }
      (views.data || []).forEach(function (r) {
        var t = new Date(r.created_at).getTime();
        buckets.forEach(function (b) {
          if (t >= b.start.getTime() && t < b.end.getTime()) b.n++;
        });
      });
      counts = buckets.map(function (b) { return b.n; });
      renderBars($('anChart'), labels, counts);
    }

    if (enqs.error) {
      $('anStatus').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
    } else {
      var list = enqs.data || [];
      var total = list.length;
      var statuses = ['new', 'replied', 'closed'];
      if (!total) {
        $('anStatus').innerHTML = '<p class="vd-muted">No enquiries yet.</p>';
      } else {
        $('anStatus').innerHTML = statuses.map(function (st) {
          var c = list.filter(function (x) { return x.status === st; }).length;
          var pct = total ? Math.round(c / total * 100) : 0;
          return '<div class="vd-st"><span class="vd-st-label">' + st + '</span>' +
            '<span class="vd-st-track"><i style="width:' + pct + '%"></i></span>' +
            '<span class="vd-st-num">' + c + '</span></div>';
        }).join('');
      }
    }
  }

  /* ---------- Subscription & payments ---------- */

  function renderBilling() {
    var box = $('billCurrent');
    if (!subCache) {
      box.innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
      return;
    }
    var plan = plansCache.filter(function (p) { return p.code === subCache.plan; })[0] || { name: subCache.plan, price: 0, period: 'month', features: [] };
    var features = Array.isArray(plan.features) ? plan.features : [];
    var statusLabel = subCache.status === 'active' ? 'Active plan' : (subCache.status === 'pending' ? 'Waiting for approval' : subCache.status);
    var html = '<span class="vd-pill">' + escapeHtml(statusLabel) + '</span>' +
      '<h3>' + escapeHtml(plan.name) + ' plan</h3>' +
      '<p class="vd-plan-price">' + (Number(plan.price) > 0 ? rupees(plan.price) + ' / ' + escapeHtml(plan.period || 'month') : 'Free') + '</p>';
    if (subCache.status === 'pending') html += '<p>The admin will confirm your payment and turn on this plan.</p>';
    var dates = [];
    if (subCache.started_at) dates.push('Started ' + fmtDate(subCache.started_at));
    if (subCache.status === 'active' && subCache.renews_at) dates.push('Renews ' + fmtDate(subCache.renews_at));
    if (dates.length) html += '<p>' + escapeHtml(dates.join(' · ')) + '</p>';
    if (features.length) {
      html += '<ul class="vd-plan-features">' + features.map(function (f) { return '<li>' + escapeHtml(f) + '</li>'; }).join('') + '</ul>';
    }
    box.innerHTML = html;

    $('billPlans').innerHTML = plansCache.map(function (p) {
      var isNow = subCache.plan === p.code && subCache.status === 'active';
      var isPending = subCache.plan === p.code && subCache.status === 'pending';
      var feats = Array.isArray(p.features) ? p.features : [];
      var action;
      if (isNow) action = '<span class="vd-pill ok">Current plan</span>';
      else if (isPending) action = '<span class="vd-pill warn">Waiting for approval</span>';
      else action = '<button class="btn ' + (Number(p.price) > 0 ? 'btn-maroon' : 'vd-btn-soft') + '" type="button" data-plan="' + escapeHtml(p.code) + '">' +
        (Number(p.price) > 0 ? 'Request plan' : 'Switch to ' + escapeHtml(p.name)) + '</button>';
      return '<article class="vd-plan' + (isNow ? ' is-now' : '') + '">' +
        '<h4>' + escapeHtml(p.name) + '</h4>' +
        '<p class="vd-plan-price">' + (Number(p.price) > 0 ? rupees(p.price) + ' / ' + escapeHtml(p.period || 'month') : 'Free') + '</p>' +
        '<ul>' + feats.map(function (f) { return '<li>' + escapeHtml(f) + '</li>'; }).join('') + '</ul>' +
        action +
      '</article>';
    }).join('');
  }

  function renderPayments(rows) {
    var box = $('billPay');
    if (!rows.length) {
      box.innerHTML = '<p class="vd-muted">No payments yet.</p>';
      return;
    }
    box.innerHTML = '<table class="vd-table"><thead><tr><th>Date</th><th>Plan</th><th>Amount</th><th>Status</th></tr></thead><tbody>' +
      rows.map(function (p) {
        var plan = plansCache.filter(function (x) { return x.code === p.plan; })[0];
        return '<tr>' +
          '<td>' + escapeHtml(fmtDate(p.created_at)) + '</td>' +
          '<td>' + escapeHtml(plan ? plan.name : p.plan) + '</td>' +
          '<td>' + escapeHtml(rupees(p.amount)) + '</td>' +
          '<td>' + pill(p.status) + (p.paid_at ? '<br><small>' + escapeHtml(fmtDate(p.paid_at)) + '</small>' : '') + '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }

  async function loadBilling() {
    var plansRes = await sb.from('plans').select('*').order('sort');
    if (plansRes.error) {
      renderBilling();
      $('billPlans').innerHTML = '';
      $('billPay').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
      return;
    }
    plansCache = plansRes.data || [];

    var subRes = await sb.from('vendor_subscriptions').select('*').eq('vendor_slug', vendor.slug).maybeSingle();
    if (subRes.error) {
      subCache = null;
      renderBilling();
      $('billPlans').innerHTML = '';
      $('billPay').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
      return;
    }
    subCache = subRes.data;
    if (!subCache) {
      var ins = await sb.from('vendor_subscriptions').insert({
        vendor_slug: vendor.slug, plan: 'free', status: 'active', started_at: new Date().toISOString()
      }).select('*').maybeSingle();
      subCache = ins.data || { vendor_slug: vendor.slug, plan: 'free', status: 'active', started_at: new Date().toISOString() };
    }
    renderBilling();

    var payRes = await sb.from('vendor_payments').select('*').eq('vendor_slug', vendor.slug).order('created_at', { ascending: false });
    if (payRes.error) $('billPay').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
    else renderPayments(payRes.data || []);
  }

  $('billPlans').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('[data-plan]') : null;
    if (!btn) return;
    var code = btn.getAttribute('data-plan');
    var plan = plansCache.filter(function (p) { return p.code === code; })[0];
    if (!plan) return;
    var msg = $('billMsg');
    var paid = Number(plan.price) > 0;
    if (!confirm(paid
      ? 'Request the ' + plan.name + ' plan for ' + rupees(plan.price) + ' per ' + (plan.period || 'month') + '?'
      : 'Switch to the ' + plan.name + ' plan?')) return;
    btn.disabled = true;
    say(msg, 'Saving\u2026');
    var up = await sb.from('vendor_subscriptions').update({
      plan: code, status: paid ? 'pending' : 'active', updated_at: new Date().toISOString()
    }).eq('vendor_slug', vendor.slug);
    if (up.error) {
      btn.disabled = false;
      return say(msg, 'Could not change the plan. Try again.', true);
    }
    if (paid) {
      var pay = await sb.from('vendor_payments').insert({
        vendor_slug: vendor.slug, plan: code, amount: Number(plan.price), status: 'pending'
      });
      if (pay.error) say(msg, 'Plan requested, but the payment record failed. Contact support.', true);
      else say(msg, 'Plan requested. The team will contact you for payment.');
    } else {
      say(msg, 'Plan switched to ' + plan.name + '.');
    }
    loadBilling();
  });


  /* ---------- Facilities ---------- */

  function renderFacilities() {
    var box = $('facList');
    if (!box) return;
    var arr = Array.isArray(vendor.facilities) ? vendor.facilities : [];
    if (!arr.length) {
      box.innerHTML = '<p class="vd-muted">No facilities added yet.</p>';
      return;
    }
    box.innerHTML = arr.map(function (f, i) {
      return '<span class="vd-chip">' + escapeHtml(f) +
        '<button type="button" data-fac-remove="' + i + '" aria-label="Remove ' + escapeHtml(f) + '">&times;</button></span>';
    }).join('');
  }

  if ($('facForm')) {
    $('facForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      var msg = $('facMsg');
      var input = $('facInput');
      var val = input.value.trim();
      if (val.length < 2) return say(msg, 'Type a facility name first.', true);
      var arr = (Array.isArray(vendor.facilities) ? vendor.facilities : []).slice();
      if (arr.some(function (x) { return x.toLowerCase() === val.toLowerCase(); })) return say(msg, 'That facility is already in your list.', true);
      arr.push(val);
      say(msg, 'Saving...');
      if (await updateVendor({ facilities: arr }, msg, 'Facility added.')) {
        input.value = '';
        renderFacilities();
      }
    });
    $('facList').addEventListener('click', async function (e) {
      var btn = e.target.closest ? e.target.closest('[data-fac-remove]') : null;
      if (!btn) return;
      var arr = (Array.isArray(vendor.facilities) ? vendor.facilities : []).slice();
      arr.splice(Number(btn.getAttribute('data-fac-remove')), 1);
      if (await updateVendor({ facilities: arr }, $('facMsg'), 'Facility removed.')) renderFacilities();
    });
  }

  /* ---------- Spaces (rows in the full Booking Calendar) ---------- */

  var spCache = [];

  function renderSpaces() {
    var box = $('spList');
    if (!box) return;
    if (!spCache.length) {
      box.innerHTML = '<p class="vd-muted">No spaces added yet. Add your halls, lawns or rooms below.</p>';
      return;
    }
    box.innerHTML = spCache.map(function (r) {
      return '<span class="vd-chip">' + escapeHtml(r.name) +
        '<button type="button" data-sp-remove="' + escapeHtml(r.id) + '" aria-label="Remove ' + escapeHtml(r.name) + '">&times;</button></span>';
    }).join('');
  }

  async function loadSpaces() {
    if (!$('spList')) return;
    var res = await sb.from('vendor_resources').select('*').eq('vendor_slug', vendor.slug).order('id');
    if (res.error) {
      spCache = [];
      $('spList').innerHTML = '<p class="vd-muted">Could not load your spaces. Run supabase/upgrade-8.sql in Supabase first.</p>';
      return;
    }
    spCache = res.data || [];
    renderSpaces();
  }

  if ($('spForm')) {
    $('spForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      var msg = $('spMsg');
      var input = $('spInput');
      var val = input.value.trim();
      if (val.length < 2) return say(msg, 'Type a space name first.', true);
      if (spCache.some(function (r) { return String(r.name).toLowerCase() === val.toLowerCase(); })) return say(msg, 'That space is already in your list.', true);
      say(msg, 'Saving...');
      var ins = await sb.from('vendor_resources').insert({ vendor_slug: vendor.slug, name: val, detail: '' });
      if (ins.error) return say(msg, 'Could not save the space. Run supabase/upgrade-8.sql in Supabase first.', true);
      input.value = '';
      say(msg, 'Space added. It now shows in the Booking Calendar.');
      await loadSpaces();
    });
    $('spList').addEventListener('click', async function (e) {
      var btn = e.target.closest ? e.target.closest('[data-sp-remove]') : null;
      if (!btn) return;
      var row = spCache.filter(function (r) { return String(r.id) === btn.getAttribute('data-sp-remove'); })[0];
      if (!row) return;
      if (!confirm('Remove the space "' + row.name + '"? Bookings on it stay in your list.')) return;
      var msg = $('spMsg');
      var del = await sb.from('vendor_resources').delete().eq('id', row.id).eq('vendor_slug', vendor.slug);
      if (del.error) return say(msg, 'Could not remove the space. Try again.', true);
      say(msg, 'Space removed.');
      await loadSpaces();
    });
  }

  /* ---------- Booking calendar ---------- */

  var busyCache = {};
  var calDate = new Date();
  calDate.setHours(0, 0, 0, 0);
  var calView = 'month';
  var calQuery = '';

  function calIso(d) { return dateKey(d); }
  function calAddDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function calStartOfWeek(d) {
    var x = new Date(d);
    x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }
  function calFmtShort(d) { return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }

  function calStatusClass(st) {
    st = String(st || '').toLowerCase();
    if (st === 'confirmed' || st === 'pending' || st === 'tentative' || st === 'completed' || st === 'cancelled') return st;
    return 'pending';
  }
  function calIcon(st) {
    if (st === 'blocked') return '\u2298 ';
    if (st === 'cancelled') return '\u00d7 ';
    if (st === 'pending' || st === 'tentative') return '\u25d4 ';
    return '\u2713 ';
  }

  /* All items for a date: bookings and manual blocks. */
  function calItemsFor(date, skipQuery) {
    var out = [];
    bkCache.forEach(function (b) {
      if (b.event_date !== date) return;
      if (!skipQuery && calQuery) {
        var hay = ((b.customer_name || '') + ' ' + (b.event_type || '') + ' ' + (b.phone || '') + ' ' + (b.notes || '')).toLowerCase();
        if (hay.indexOf(calQuery) === -1) return;
      }
      var bits = [];
      if (b.event_type) bits.push(b.event_type);
      if (b.guests) bits.push(b.guests + ' guests');
      if (b.notes) bits.push(b.notes);
      out.push({
        cls: calStatusClass(b.status),
        title: b.customer_name || 'Booking',
        sub: bits.join(' \u00b7 ') || 'Booking',
        icon: calIcon(calStatusClass(b.status)),
        bookingId: b.id
      });
    });
    if (!calQuery || 'blocked'.indexOf(calQuery) !== -1) {
      if (busyCache[date] === 'manual' && !bkCache.some(function (b) { return b.event_date === date && b.status !== 'cancelled'; })) {
        out.push({ cls: 'blocked', title: 'Blocked', sub: 'Unavailable', icon: calIcon('blocked') });
      }
    }
    return out;
  }

  function calChip(it, compact) {
    return '<div class="bc-chip ' + it.cls + '" title="' + escapeHtml(it.title + ' - ' + it.sub) + '">' +
      '<strong>' + escapeHtml(it.icon + it.title) + '</strong>' +
      (compact ? '' : '<small>' + escapeHtml(it.sub) + '</small>') +
    '</div>';
  }

  function renderCalendar() {
    var grid = $('calGrid');
    if (!grid) return;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var todayKey = calIso(today);
    var cursorKey = calIso(calDate);
    var html = '';

    if (calView === 'month') {
      var y = calDate.getFullYear(), m = calDate.getMonth();
      var first = new Date(y, m, 1);
      var startPad = (first.getDay() + 6) % 7;
      var total = new Date(y, m + 1, 0).getDate();
      $('calTitle').textContent = calDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      html += '<div class="bc-monthhead">';
      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(function (d) { html += '<span>' + d + '</span>'; });
      html += '</div><div class="bc-month">';
      for (var p = 0; p < startPad; p++) html += '<div class="bc-cell is-empty"></div>';
      for (var day = 1; day <= total; day++) {
        var d = new Date(y, m, day);
        var key = calIso(d);
        var items = calItemsFor(key, false);
        var hasManual = busyCache[key] === 'manual';
        var cls = 'bc-cell' + (key === todayKey ? ' is-today' : '') + (d < today ? ' is-past' : '') + (hasManual ? ' is-blocked' : '');
        html += '<button type="button" class="' + cls + '" data-cal-date="' + key + '"' + (d < today ? ' disabled' : '') + ' aria-label="' + escapeHtml(calFmtShort(d)) + '">' +
          '<span class="bc-daynum">' + day + '</span>' +
          '<span class="bc-chipwrap">' + items.slice(0, 2).map(function (it) { return calChip(it, true); }).join('') +
          (items.length > 2 ? '<small class="bc-more">+' + (items.length - 2) + ' more</small>' : '') + '</span>' +
        '</button>';
      }
      html += '</div>';
    } else if (calView === 'week') {
      var ws = calStartOfWeek(calDate);
      var we = calAddDays(ws, 6);
      $('calTitle').textContent = calFmtShort(ws) + ' \u2013 ' + calFmtShort(we) + ' ' + we.getFullYear();
      html += '<div class="bc-week">';
      for (var i = 0; i < 7; i++) {
        var wd = calAddDays(ws, i);
        var wk = calIso(wd);
        var witems = calItemsFor(wk, false);
        var wcls = 'bc-wcol' + (wk === todayKey ? ' is-today' : '') + (wd < today ? ' is-past' : '');
        html += '<div class="' + wcls + '">' +
          '<button type="button" class="bc-whead" data-cal-date="' + wk + '"' + (wd < today ? ' disabled' : '') + '>' +
            '<span>' + wd.toLocaleDateString('en-IN', { weekday: 'short' }) + '</span>' +
            '<strong>' + wd.getDate() + '</strong>' +
            '<small>' + wd.toLocaleDateString('en-IN', { month: 'short' }) + '</small>' +
          '</button>' +
          '<div class="bc-wbody" data-cal-date="' + wk + '">' +
            (witems.length ? witems.map(function (it) { return calChip(it, false); }).join('') : '<span class="bc-free">Free</span>') +
          '</div>' +
        '</div>';
      }
      html += '</div>';
    } else {
      $('calTitle').textContent = calDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      var ditems = calItemsFor(cursorKey, false);
      html += '<div class="bc-dayview">' +
        '<div class="bc-wbody bc-daybody" data-cal-date="' + cursorKey + '">' +
          (ditems.length ? ditems.map(function (it) { return calChip(it, false); }).join('') : '<span class="bc-free">No bookings or blocks on this day. Tap to block it.</span>') +
        '</div>' +
        (cursorKey >= todayKey ? '<p class="vd-sub">' + (busyCache[cursorKey] === 'manual' ? 'This date is blocked.' : 'This date is free.') + '</p>' : '') +
      '</div>';
    }
    grid.innerHTML = html;

    /* Summary */
    var occupied = 0, blocked = 0, cancelled = 0;
    var sy, sm;
    if (calView === 'month') { sy = calDate.getFullYear(); sm = calDate.getMonth(); }
    else if (calView === 'week') { var w0 = calStartOfWeek(calDate); sy = w0.getFullYear(); sm = w0.getMonth(); }
    bkCache.forEach(function (b) {
      var bd = new Date(b.event_date + 'T00:00:00');
      if (b.status === 'cancelled') { if (b.event_date === cursorKey) cancelled++; return; }
      if (b.status === 'confirmed' || b.status === 'completed') occupied++;
      else if (b.status === 'pending') occupied++;
    });
    Object.keys(busyCache).forEach(function (k) { if (busyCache[k] === 'manual' && (!bkCache.some(function (b) { return b.event_date === k && b.status !== 'cancelled'; }))) blocked++; });
    var totalDays = calView === 'month' ? new Date(calDate.getFullYear(), calDate.getMonth() + 1, 0).getDate() : (calView === 'week' ? 7 : 1);
    var slots = Math.max(0, totalDays - occupied - blocked);
    $('calSummary').textContent = 'Available slots this period: ' + slots + ' \u00b7 Occupied: ' + occupied + ' \u00b7 Blocked: ' + blocked + (cancelled ? ' \u00b7 Cancelled: ' + cancelled : '');
  }

  async function loadCalendar() {
    var res = await sb.from('vendor_busy_dates').select('busy_date,source').eq('vendor_slug', vendor.slug);
    if (res.error) {
      $('calMsg').textContent = PAY_MSG;
      busyCache = {};
      renderCalendar();
      return;
    }
    busyCache = {};
    (res.data || []).forEach(function (r) { busyCache[r.busy_date] = r.source || 'manual'; });
    renderCalendar();
  }

  async function calToggleDate(date) {
    var msg = $('calMsg');
    if (!date) return;
    var hasBooking = bkCache.some(function (b) { return b.event_date === date && b.status !== 'cancelled'; });
    if (hasBooking) return say(msg, 'This date has a booking. Change or delete the booking on the Bookings page to free it.', true);
    if (busyCache[date] === 'manual') {
      var del = await sb.from('vendor_busy_dates').delete().eq('vendor_slug', vendor.slug).eq('busy_date', date);
      if (del.error) return say(msg, 'Could not free this date. Run supabase/upgrade-7.sql first.', true);
      delete busyCache[date];
      say(msg, 'Date freed: ' + date + '.');
    } else {
      var ins = await sb.from('vendor_busy_dates').insert({ vendor_slug: vendor.slug, busy_date: date, source: 'manual' });
      if (ins.error) return say(msg, 'Could not block this date. Run supabase/upgrade-7.sql first.', true);
      busyCache[date] = 'manual';
      say(msg, 'Date blocked: ' + date + '. Couples will not see your business for this date.');
    }
    renderCalendar();
  }

  if ($('calGrid')) {
    $('calPrev').addEventListener('click', function () {
      if (calView === 'month') calDate.setMonth(calDate.getMonth() - 1);
      else if (calView === 'week') calDate = calAddDays(calDate, -7);
      else calDate = calAddDays(calDate, -1);
      renderCalendar();
    });
    $('calNext').addEventListener('click', function () {
      if (calView === 'month') calDate.setMonth(calDate.getMonth() + 1);
      else if (calView === 'week') calDate = calAddDays(calDate, 7);
      else calDate = calAddDays(calDate, 1);
      renderCalendar();
    });
    $('calToday').addEventListener('click', function () {
      calDate = new Date(); calDate.setHours(0, 0, 0, 0);
      renderCalendar();
    });
    document.querySelectorAll('[data-cal-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        calView = b.getAttribute('data-cal-view');
        document.querySelectorAll('[data-cal-view]').forEach(function (o) { o.classList.toggle('is-active', o === b); });
        renderCalendar();
      });
    });
    $('calSearch').addEventListener('input', function () {
      calQuery = this.value.trim().toLowerCase();
      renderCalendar();
    });
    $('calFilterBtn').addEventListener('click', function () { $('calSearch').focus(); });
    $('calAddBtn').addEventListener('click', function () {
      showPanel('bookings');
      if ($('bkName')) $('bkName').focus();
    });
    $('calBlockMode').addEventListener('click', function () {
      say($('calMsg'), 'Tap a free date to block it, or tap a Blocked date to free it.');
      $('calGrid').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    $('calGrid').addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-cal-date]') : null;
      if (!el || el.disabled) return;
      calDate = new Date(el.getAttribute('data-cal-date') + 'T00:00:00');
      calToggleDate(el.getAttribute('data-cal-date'));
    });
  }

  async function refreshBusyForDate(date) {
    if (!date) return;
    var res = await sb.from('bookings').select('id').eq('vendor_slug', vendor.slug).eq('event_date', date).neq('status', 'cancelled').limit(1);
    var hasBooking = !res.error && res.data && res.data.length;
    if (hasBooking) {
      await sb.from('vendor_busy_dates').upsert({ vendor_slug: vendor.slug, busy_date: date, source: 'booking' }, { onConflict: 'vendor_slug,busy_date' });
      busyCache[date] = 'booking';
    } else if (busyCache[date] !== 'manual') {
      await sb.from('vendor_busy_dates').delete().eq('vendor_slug', vendor.slug).eq('busy_date', date);
      delete busyCache[date];
    }
    renderCalendar();
  }

  /* ---------- Messages (live) ---------- */

  var msgConvs = [];
  var msgActive = null;
  var msgLast = {};
  var msgRead = {};
  var msgChannel = null;

  function msgReadKey() { return 'wd_vendor_msg_read_' + (vendor ? vendor.slug : ''); }
  function loadMsgRead() {
    try { msgRead = JSON.parse(localStorage.getItem(msgReadKey()) || '{}') || {}; } catch (e) { msgRead = {}; }
  }
  function saveMsgRead() {
    try { localStorage.setItem(msgReadKey(), JSON.stringify(msgRead)); } catch (e) { /* ignore */ }
  }

  function unreadCount() {
    var n = 0;
    msgConvs.forEach(function (c) {
      var last = msgLast[c.id];
      if (!last || last.sender !== 'guest') return;
      var seen = msgRead[c.id] || '';
      if (!seen || last.created_at > seen) n++;
    });
    return n;
  }
  function renderMsgBadge() {
    var b = $('msgBadge');
    if (!b) return;
    var n = unreadCount();
    b.hidden = !n;
    b.textContent = n;
  }

  function renderConvs() {
    var box = $('msgConvList');
    if (!box) return;
    if (!msgConvs.length) {
      box.innerHTML = '<p class="vd-muted">No messages yet. Couples message you from your public profile page.</p>';
      renderMsgBadge();
      return;
    }
    box.innerHTML = msgConvs.map(function (c) {
      var last = msgLast[c.id];
      var unread = last && last.sender === 'guest' && (!msgRead[c.id] || last.created_at > msgRead[c.id]);
      return '<button type="button" class="vd-conv' + (msgActive && msgActive.id === c.id ? ' is-active' : '') + '" data-conv="' + escapeHtml(c.id) + '">' +
        '<strong>' + escapeHtml(c.name || 'Couple') + (unread ? ' <span class="vd-dot-inline"></span>' : '') + '</strong>' +
        '<span>' + escapeHtml(last ? String(last.body || '').slice(0, 60) : 'No messages yet') + '</span>' +
        '<small>' + escapeHtml(fmtDate(c.updated_at || (last && last.created_at))) + '</small>' +
      '</button>';
    }).join('');
    renderMsgBadge();
  }

  function renderThread(rows) {
    var box = $('msgThread');
    if (!box) return;
    if (!rows.length) {
      box.innerHTML = '<p class="vd-muted">No messages yet. Write the first reply below.</p>';
      return;
    }
    box.innerHTML = rows.map(function (m) {
      var out = m.sender === 'business';
      return '<div class="vd-bub-row ' + (out ? 'out' : 'in') + '">' +
        '<div class="vd-bub">' + escapeHtml(m.body) + '</div>' +
        '<small>' + escapeHtml(fmtDate(m.created_at)) + '</small></div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  async function loadThread() {
    if (!msgActive || !msgActive.id) return;
    var res = await sb.from('messages').select('id,sender,body,created_at').eq('conversation_id', msgActive.id).order('created_at');
    if (res.error) {
      $('msgThread').innerHTML = '<p class="vd-muted">Could not load messages. Run supabase/upgrade-7.sql first.</p>';
      return;
    }
    renderThread(res.data || []);
    msgRead[msgActive.id] = new Date().toISOString();
    saveMsgRead();
    renderMsgBadge();
    renderConvs();
  }

  function subscribeActive() {
    if (msgChannel) { try { sb.removeChannel(msgChannel); } catch (e) { /* ignore */ } msgChannel = null; }
    if (!msgActive || !msgActive.id || !sb.channel) return;
    try {
      msgChannel = sb.channel('vd-msgs-' + vendor.slug)
        .on('postgres_changes', {
          event: 'INSERT', schema: 'public', table: 'messages',
          filter: 'conversation_id=eq.' + msgActive.id
        }, function () { loadThread(); loadMessages(); })
        .subscribe();
    } catch (e) { /* polling still works */ }
  }

  function openConv(id) {
    var row = msgConvs.filter(function (c) { return c.id === id; })[0];
    if (!row) return;
    msgActive = row;
    $('msgThreadHead').textContent = row.name || 'Couple';
    $('msgReplyForm').hidden = false;
    say($('msgReplyStatus'), '');
    renderConvs();
    loadThread();
    subscribeActive();
  }

  async function loadMessages() {
    if (!vendor || !$('msgConvList')) return;
    var res = await sb.from('conversations').select('id,user_id,vendor_name,updated_at').eq('vendor_slug', vendor.slug).order('updated_at', { ascending: false });
    if (res.error) {
      $('msgConvList').innerHTML = '<p class="vd-muted">' + PAY_MSG + '</p>';
      return;
    }
    msgConvs = res.data || [];
    var names = {};
    var uids = msgConvs.map(function (c) { return c.user_id; });
    if (uids.length) {
      var pr = await sb.from('profiles').select('id,full_name').in('id', uids);
      if (!pr.error && pr.data) pr.data.forEach(function (x) { if (x.full_name) names[x.id] = x.full_name; });
    }
    msgConvs.forEach(function (c) { c.name = names[c.user_id] || 'Couple'; });
    msgLast = {};
    var ids = msgConvs.map(function (c) { return c.id; });
    if (ids.length) {
      var mr = await sb.from('messages').select('conversation_id,sender,body,created_at').in('conversation_id', ids).order('created_at', { ascending: false });
      if (!mr.error && mr.data) mr.data.forEach(function (m) { if (!msgLast[m.conversation_id]) msgLast[m.conversation_id] = m; });
    }
    if (msgActive) {
      var nowRow = msgConvs.filter(function (c) { return c.id === msgActive.id; })[0];
      if (nowRow) msgActive = nowRow;
    }
    renderConvs();
    if (msgActive) loadThread();
  }

  if ($('msgConvList')) {
    $('msgConvList').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-conv]') : null;
      if (!btn) return;
      openConv(btn.getAttribute('data-conv'));
    });
    $('msgReplyForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!msgActive) return;
      var input = $('msgReplyInput');
      var text = input.value.trim();
      var st = $('msgReplyStatus');
      if (!text) return say(st, 'Write a message first.', true);
      var btn = $('msgReplyForm').querySelector('button[type="submit"]');
      btn.disabled = true;
      say(st, 'Sending...');
      var ins = await sb.from('messages').insert({ conversation_id: msgActive.id, sender: 'business', body: text });
      btn.disabled = false;
      if (ins.error) return say(st, 'Could not send. Run supabase/upgrade-7.sql first.', true);
      input.value = '';
      say(st, 'Sent.');
      await sb.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', msgActive.id);
      loadThread();
      loadMessages();
    });
    setInterval(function () {
      if (document.hidden || !vendor || !$('vd-panel-messages') || $('vd-panel-messages').hidden) return;
      loadMessages();
    }, 4000);
  }

  /* ---------- Navigation ---------- */

  function showPanel(name) {
    var target = $('vd-panel-' + name);
    if (!target) return;
    document.querySelectorAll('.vd-panel').forEach(function (p) { p.hidden = p !== target; });
    document.querySelectorAll('.vd-side-link').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-panel') === name);
    });
    try { history.replaceState(null, '', '#' + name); } catch (e) { /* ignore */ }
    var top = $('main');
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('.vd-side-link').forEach(function (b) {
    b.addEventListener('click', function () { showPanel(b.getAttribute('data-panel')); });
  });
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-goto]') : null;
    if (!el) return;
    showPanel(el.getAttribute('data-goto'));
  });

  async function doLogout() {
    if (sb) await sb.auth.signOut();
    location.href = '../../login/?mode=vendor-login';
  }
  $('vdLogout').addEventListener('click', doLogout);

  var menuBtn = $('menuBtn');
  var mainNav = $('mainNav');
  if (menuBtn && mainNav) menuBtn.addEventListener('click', function () {
    var open = mainNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  /* ---------- Start ---------- */

  async function loadAll() {
    renderTop();
    fillCategoryOptions();
    fillBusinessForm();
    renderServices();
    renderPackages();
    renderGallery();
    loadMsgRead();
    await Promise.all([loadOverview(), loadEnquiries(), loadBookings(), loadReviews(), loadAnalytics(), loadBilling(), loadCalendar(), loadMessages(), loadSpaces()]);
    var hash = (location.hash || '').replace('#', '');
    if (hash && $('vd-panel-' + hash)) showPanel(hash);
  }

  async function boot(u) {
    user = u;
    var pr = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (pr.error) {
      gateMsg('Could not read your profile. Run supabase/upgrade-2.sql and upgrade-3.sql in Supabase.', 'Vendor login', '../../login/?mode=vendor-login');
      return;
    }
    profile = pr.data || {};
    if (profile.role !== 'vendor' && profile.role !== 'admin') {
      gateMsg('This is a guest account. Open your guest profile page instead.', 'Open my profile', '../../account/');
      return;
    }
    var vr = await sb.from('vendors').select('*').eq('owner_id', user.id).limit(1);
    if (vr.error) {
      gateMsg('Vendor accounts are not ready. Run supabase/upgrade-3.sql in Supabase.', 'Vendor login', '../../login/?mode=vendor-login');
      return;
    }
    if (!vr.data || !vr.data.length) {
      gateMsg('No business profile is linked to this account yet. Log in with Vendor Login to finish the setup.', 'Vendor login', '../../login/?mode=vendor-login&next=/vendors/dashboard/');
      return;
    }
    vendor = vr.data[0];
    $('vdGate').hidden = true;
    $('vdApp').hidden = false;
    await loadAll();
  }

  if (!sb) {
    gateMsg('Login is not set up yet. Check js/supabase-config.js.');
    return;
  }

  sb.auth.getSession().then(function (res) {
    var u = (res && res.data && res.data.session && res.data.session.user) || null;
    if (!u) { gateMsg('Log in with your vendor account to open your dashboard.', 'Vendor login', '../../login/?mode=vendor-login&next=/vendors/dashboard/'); return; }
    boot(u);
  });

  sb.auth.onAuthStateChange(function (event, session) {
    var u = session && session.user;
    if (!user) return;
    if (!u || u.id !== user.id) location.reload();
  });
})();
