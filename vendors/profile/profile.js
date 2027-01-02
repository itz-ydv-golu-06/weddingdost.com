/* Vendor profile page: fills the page with one vendor from ../vendor-data.js, based on the ?vendor= URL value. */
(function () {
  'use strict';

  var ALL = window.WD_VENDORS || [];
  var CATS = window.WD_VENDOR_CATEGORIES || [];
  var IMG = '../../assets/img/';
  var $ = function (id) { return document.getElementById(id); };

  var CAT = {};
  CATS.forEach(function (c) { CAT[c.slug] = c; });

  var PLURAL = {
    Photographers: 'Photographers', Cinematographers: 'Cinematographers', Makeup: 'Makeup Artists',
    Hairstylists: 'Hairstylists', Mehndi: 'Mehndi Artists', Decorators: 'Decorators',
    Planners: 'Wedding Planners', Caterers: 'Caterers', DJs: 'DJs & Live Bands'
  };

  /* Sample photos, services and selling points for each category. */
  var DETAILS = {
    Photographers: {
      gallery: ['vendor-photographer.jpg', 'insp-photography.jpg', 'story-ananya.jpg'],
      services: ['Candid photography', 'Traditional coverage', 'Pre-wedding shoot', 'Wedding albums', 'Drone coverage', 'Same-day edits'],
      why: ['Candid and posed shots at every ritual', 'Edited photos in 30 to 45 days', 'A second shooter for big weddings', 'Prints and a digital album in every package']
    },
    Cinematographers: {
      gallery: ['insp-photography.jpg', 'story-ananya.jpg', 'vendor-photographer.jpg'],
      services: ['Cinematic wedding film', 'Highlight reel', 'Drone video', 'Pre-wedding film', 'Full ceremony recording', 'Teaser for social media'],
      why: ['Films with music and colour grading', 'Short teaser in 10 days', '4K cameras and gimbal support', 'A film copy for every family member']
    },
    Makeup: {
      gallery: ['vendor-makeup.jpg', 'cat-makeup.jpg', 'insp-bridal.jpg'],
      services: ['Bridal makeup', 'HD and airbrush makeup', 'Engagement makeup', 'Party makeup', 'Hair styling', 'Saree and lehenga draping'],
      why: ['Products that last through long functions', 'A trial session before the wedding', 'Makeup for family and friends', 'Draping and hair in one booking']
    },
    Hairstylists: {
      gallery: ['insp-bridal.jpg', 'cat-makeup.jpg', 'vendor-makeup.jpg'],
      services: ['Bridal hair styling', 'Bun and braid styles', 'Hair extensions', 'Party hair', 'Groom hair and styling', 'Trial session'],
      why: ['Styles that hold for long ceremonies', 'Styles matched to your outfit and jewellery', 'Work with a large bridal party', 'Trial session to pick the final look']
    },
    Mehndi: {
      gallery: ['cat-mehndi.jpg', 'insp-mehndi.jpg', 'insp-bridal.jpg'],
      services: ['Bridal mehndi', 'Arabic mehndi', 'Traditional full-hand mehndi', 'Guest mehndi', 'Groom mehndi', 'Families and friends'],
      why: ['Deep colour on hands and feet', 'Natural henna cones only', 'A team for guest mehndi', 'Designs from simple to full bridal']
    },
    Decorators: {
      gallery: ['vendor-decorator.jpg', 'insp-decor.jpg', 'insp-mandap.jpg'],
      services: ['Mandap decoration', 'Stage and backdrop', 'Floral setup', 'Entrance and welcome gate', 'Lighting and drapes', 'Table and seating decor'],
      why: ['Designs with fresh flowers', 'Setup and removal on the same day', 'Theme ideas for every function', 'One team for all event decor']
    },
    Planners: {
      gallery: ['cat-planners.jpg', 'story-meera.jpg', 'insp-decor.jpg'],
      services: ['Full wedding planning', 'Day-of coordination', 'Vendor selection', 'Budget tracking', 'Guest and travel help', 'Event schedule'],
      why: ['One contact for all your vendors', 'Budget plan shared from day one', 'A run sheet for every function', 'Backup plans for weather and delays']
    },
    Caterers: {
      gallery: ['vendor-caterer.jpg', 'cat-caterers.jpg', 'story-ananya.jpg'],
      services: ['Multi-cuisine buffet', 'Live food counters', 'Chaat and snacks', 'Regional thali', 'Desserts and cakes', 'Mocktail and juice bar'],
      why: ['Tasting session before booking', 'Trained staff and clean service', 'Veg and Jain menu options', 'Plates for every budget']
    },
    DJs: {
      gallery: ['cat-djs.jpg', 'story-meera.jpg', 'insp-mandap.jpg'],
      services: ['Sangeet DJ', 'Reception DJ', 'Dhol and brass band', 'Live band', 'Sound and lighting', 'LED and smoke effects'],
      why: ['Playlists made with the couple', 'Sound and lights as one package', 'Music for every age group', 'Backup system on site']
    }
  };

  var DEFAULT_DETAILS = {
    gallery: ['vendor-photographer.jpg', 'story-ananya.jpg', 'insp-photography.jpg'],
    services: ['Consultation', 'On-site service', 'Custom plans', 'Backup team'],
    why: ['Verified by WeddingDost', 'Clear pricing before booking', 'Experienced wedding team', 'Support across India']
  };

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function rupees(n) { return '\u20B9' + Number(n).toLocaleString('en-IN'); }

  function priceText(v) {
    return rupees(v.price) + (v.unit ? ' ' + v.unit : '');
  }

  /* ---------- Find the vendor from the URL ---------- */

  var slug = '';
  try { slug = (new URLSearchParams(location.search).get('vendor') || '').toLowerCase(); } catch (e) { slug = ''; }
  var vendor = ALL.filter(function (v) { return v.slug === slug; })[0] || null;

  var root = $('profileRoot');
  var missing = $('profileMissing');

  function renderVendor(v) {
    var c = CAT[v.category] || { label: v.category, img: 'vendor-photographer.jpg' };
    var d = DETAILS[v.category] || DEFAULT_DETAILS;
    var catPlural = PLURAL[v.category] || v.category;
    var catLower = c.label.toLowerCase();

    document.title = v.name + ' \u2014 ' + c.label + ' in ' + v.city + ' | WeddingDost';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', v.name + ' in ' + v.city + ': prices, services, photos and reviews. Get a free quote on WeddingDost.');

    $('crumbName').textContent = v.name;
    $('vendorCat').textContent = catPlural;
    $('vendorName').textContent = v.name;
    $('vendorLoc').textContent = v.loc;
    $('vendorRating').textContent = Number(v.rating).toFixed(1) + ' (' + Number(v.reviews) + ' reviews)';
    $('vendorVerified').hidden = !v.verified;

    var realPhotos = [];
    if (v.cover_url) realPhotos.push(v.cover_url);
    if (Array.isArray(v.gallery)) v.gallery.forEach(function (u) { if (u && realPhotos.indexOf(u) === -1) realPhotos.push(u); });
    var photos = realPhotos.slice();
    if (!photos.length) photos = d.gallery.map(function (f) { return window.WD_IMG(IMG, f); });
    while (photos.length < 3) photos.push(photos[0]);
    $('photoMain').src = window.WD_IMG(IMG, photos[0]);
    $('photoMain').alt = v.name + ' photo 1';
    $('photoSide1').src = window.WD_IMG(IMG, photos[1]);
    $('photoSide1').alt = v.name + ' photo 2';
    $('photoSide2').src = window.WD_IMG(IMG, photos[2]);
    $('photoSide2').alt = v.name + ' photo 3';

    /* Portfolio: every real photo of this vendor, shown in one grid. */
    var portSec = $('portfolio');
    var portGrid = $('portfolioGrid');
    if (portSec && portGrid) {
      if (realPhotos.length) {
        portGrid.innerHTML = realPhotos.map(function (u, i) {
          var src = window.WD_IMG(IMG, u);
          return '<figure class="vpf-port"><button type="button" data-photo="' + escapeHtml(src) + '" aria-label="Open ' + escapeHtml(v.name) + ' photo ' + (i + 1) + '">' +
            '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(v.name) + ' photo ' + (i + 1) + '" loading="lazy" /></button></figure>';
        }).join('');
        portSec.hidden = false;
      } else {
        portGrid.innerHTML = '';
        portSec.hidden = true;
      }
    }

    $('vendorPrice').textContent = v.price > 0 ? 'From ' + priceText(v) : 'Price on request';
    $('vendorPriceNote').textContent = 'Prices depend on your date, city and package. Ask for a free quote.';

    $('gCat').textContent = c.label;
    $('gCity').textContent = v.city;
    $('gRating').textContent = Number(v.rating).toFixed(1) + ' out of 5';
    $('gReviews').textContent = Number(v.reviews) + ' reviews';

    if (v.about && String(v.about).trim()) {
      $('aboutText').textContent = String(v.about).trim();
    } else {
      $('aboutText').textContent =
        v.name + ' is a wedding ' + catLower + (v.loc ? ' in ' + v.loc : '') + ', ' + v.city + '.' +
        (v.verified ? ' WeddingDost has checked their business details.' : '') +
        ' Share your date and guest count to get a price for your wedding.';
    }

    var services = Array.isArray(v.services) ? v.services : [];
    if ($('serviceHead')) $('serviceHead').hidden = !services.length;
    $('serviceList').hidden = !services.length;
    $('serviceList').innerHTML = services.map(function (s) {
      return '<li>' + escapeHtml(s) + '</li>';
    }).join('');

    var facilities = Array.isArray(v.facilities) ? v.facilities.filter(Boolean) : [];
    if ($('facilityBlock')) $('facilityBlock').hidden = !facilities.length;
    if ($('facilityList')) $('facilityList').innerHTML = facilities.map(function (f) {
      return '<li>' + escapeHtml(f) + '</li>';
    }).join('');
    var propOpts = Array.isArray(v.property_options) ? v.property_options : [];
    if ($('propOptionsBlock')) {
      var poHtml = window.WD_propertyOptionView ? window.WD_propertyOptionView(propOpts) : '';
      $('propOptionsBlock').hidden = !poHtml;
      if ($('propOptionsList')) $('propOptionsList').innerHTML = poHtml;
    }
    if ($('gCapacityRow')) {
      var cap = Number(v.capacity) || 0;
      $('gCapacityRow').hidden = !(cap > 0);
      $('gCapacity').textContent = cap > 0 ? cap + ' guests' : '';
    }
    if ($('gRoomsRow')) {
      var rms = Number(v.rooms) || 0;
      $('gRoomsRow').hidden = !(rms > 0);
      $('gRooms').textContent = rms > 0 ? String(rms) : '';
    }

    var units = v.unit || 'onwards';
    var realPacks = Array.isArray(v.packages) ? v.packages : [];
    if (realPacks.length) {
      $('packageList').innerHTML = realPacks.map(function (p) {
        return '<div class="vpf-pkg">' +
          '<h3>' + escapeHtml(p.name || 'Package') + '</h3>' +
          '<span class="vpf-pkg-price">' + rupees(p.price) + (v.unit ? ' ' + escapeHtml(v.unit) : '') + '</span>' +
          '<p>' + escapeHtml(p.note || '') + '</p>' +
        '</div>';
      }).join('');
    } else if (v.price > 0) {
      var packs = [
        { name: 'Essential', mult: 1, note: 'One main function, core team and a basic delivery.' },
        { name: 'Signature', mult: 1.4, note: 'Two functions, senior team and extra delivery.' },
        { name: 'Luxury', mult: 1.85, note: 'All wedding functions, premium team and all extras.' }
      ];
      $('packageList').innerHTML = packs.map(function (p) {
        var price = Math.round(v.price * p.mult / 100) * 100;
        return '<div class="vpf-pkg">' +
          '<h3>' + escapeHtml(p.name) + '</h3>' +
          '<span class="vpf-pkg-price">' + rupees(price) + ' ' + escapeHtml(units) + '</span>' +
          '<p>' + escapeHtml(p.note) + '</p>' +
        '</div>';
      }).join('');
    } else {
      $('packageList').innerHTML = '<p class="vpf-lead">Price on request. Send a quote request to ask for packages.</p>';
    }

    $('reviewList').innerHTML = '<p class="vpf-lead">Loading reviews\u2026</p>';
    loadVendorReviews(v);
    initReviewForm(v);

    var faqs = [
      { q: 'How do I book ' + v.name + '?', a: 'Send a quote request with your date, guest count and phone number. The team will reply with availability and a price.' },
      { q: 'Does the team travel to other cities?', a: 'Yes. ' + v.name + ' is based in ' + v.city + ' and works across India. Travel cost is added to the quote.' },
      { q: 'How much advance do I pay?', a: 'Most wedding vendors ask for 20 to 30 percent to hold your date. The rest is paid closer to the event.' },
      { q: 'Can I change my event date?', a: 'Yes. Tell the vendor as early as you can. A new date depends on their calendar.' }
    ];
    $('faqList').innerHTML = faqs.map(function (f) {
      return '<div class="vpf-faq"><h3>' + escapeHtml(f.q) + '</h3><p>' + escapeHtml(f.a) + '</p></div>';
    }).join('');

    var sim = ALL.filter(function (x) { return x.slug !== v.slug && x.category === v.category; });
    ALL.forEach(function (x) {
      if (sim.length < 3 && x.slug !== v.slug && sim.indexOf(x) === -1) sim.push(x);
    });
    $('similarList').innerHTML = sim.slice(0, 3).map(function (x) {
      var xc = CAT[x.category] || { label: x.category, img: 'vendor-photographer.jpg' };
      return '<a class="vpf-sim-card" href="?vendor=' + encodeURIComponent(x.slug) + '">' +
        '<span class="vpf-sim-img"><img src="' + window.WD_IMG(IMG, escapeHtml(xc.img)) + '" alt="' + escapeHtml(x.name) + '" loading="lazy" /></span>' +
        '<h3>' + escapeHtml(x.name) + '</h3>' +
        '<p>' + escapeHtml(x.loc) + '</p>' +
        '<p class="vpf-sim-price">From ' + priceText(x) + '</p>' +
      '</a>';
    }).join('');
  }

  /* ---------- Photo window ---------- */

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
  if ($('photoClose')) $('photoClose').addEventListener('click', closePhoto);
  if ($('photoDialog')) $('photoDialog').addEventListener('click', function (e) { if (e.target === $('photoDialog')) closePhoto(); });
  if ($('photoMain')) $('photoMain').addEventListener('click', function () { openPhoto(this.src); });

  /* ---------- Reviews from Supabase ---------- */

  function fmtReviewDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  async function loadVendorReviews(v) {
    var box = $('reviewList');
    var sb = window.WD_SB;
    if (!sb) { box.innerHTML = '<p class="vpf-lead">Reviews are not set up yet.</p>'; return; }
    var res = await sb.from('reviews').select('*').eq('vendor_slug', v.slug).eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (res.error) {
      box.innerHTML = '<p class="vpf-lead">Could not load reviews.</p>';
      return;
    }
    if (!res.data.length) {
      box.innerHTML = '<p class="vpf-lead">No reviews yet. Be the first to review ' + escapeHtml(v.name) + '.</p>';
      return;
    }
    box.innerHTML = res.data.map(function (r) {
      var n = Math.max(1, Math.min(5, Number(r.rating) || 5));
      var who = r.author_name || 'Guest';
      var reply = r.vendor_reply ? '<div class="vpf-reply"><strong>Reply from ' + escapeHtml(v.name) + '</strong><p>' + escapeHtml(r.vendor_reply) + '</p></div>' : '';
      return '<article class="vpf-review">' +
        '<p class="vpf-stars" aria-label="' + n + ' out of 5 stars">' + '\u2605'.repeat(n) + '\u2606'.repeat(5 - n) + '</p>' +
        '<blockquote>\u201C' + escapeHtml(r.body) + '\u201D</blockquote>' +
        '<cite>' + escapeHtml(who) + ' \u00B7 ' + escapeHtml(fmtReviewDate(r.created_at)) + '</cite>' +
        reply +
      '</article>';
    }).join('');
  }

  function initReviewForm(v) {
    var wrap = $('reviewFormWrap');
    var form = $('vendorReviewForm');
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
        msg.textContent = 'Could not post the review. Make sure you ran supabase/upgrade-4.sql.';
        msg.classList.add('error');
        return;
      }
      form.reset();
      msg.textContent = 'Thanks. Your review is waiting for approval.';
    });
  }

  /* ---------- Recently viewed and profile view count ---------- */

  function initTracking(v) {
    var sb = window.WD_SB;
    if (!sb) return;
    var key = 'wd_view_' + v.slug;
    var last = 0;
    try { last = Number(localStorage.getItem(key) || 0); } catch (e) { last = 0; }
    if (Date.now() - last > 3600000) {
      try { localStorage.setItem(key, String(Date.now())); } catch (e) { /* ignore */ }
      (sb.rpc('track_vendor_view', { p_slug: v.slug }) || Promise.resolve()).then(function (res) {
        if (res && res.error) sb.from('vendor_views').insert({ vendor_slug: v.slug }).then(function () {}, function () {});
      }, function () {
        sb.from('vendor_views').insert({ vendor_slug: v.slug }).then(function () {}, function () {});
      });
    }
    sb.auth.getSession().then(function (res) {
      var session = res && res.data && res.data.session;
      if (!session) return;
      sb.from('recently_viewed').upsert({
        user_id: session.user.id, vendor_slug: v.slug, viewed_at: new Date().toISOString()
      }, { onConflict: 'user_id,vendor_slug' }).then(function () {}, function () {});
    });
  }

  /* ---------- Quote form ---------- */

  var quoteForm = $('quoteForm');
  var quoteMsg = $('quoteMsg');

  /* A wedding date must be at least 5 days from today. */
  function isoLocal(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }
  var minDayDate = new Date();
  minDayDate.setHours(0, 0, 0, 0);
  minDayDate.setDate(minDayDate.getDate() + 5);
  if ($('qDate')) {
    $('qDate').min = isoLocal(minDayDate);
    $('qDate').addEventListener('change', function () {
      if (vendor && this.value && window.WD_IS_BUSY && window.WD_IS_BUSY(vendor.slug, this.value)) {
        quoteMsg.textContent = 'This date is already booked. Pick another date.';
        quoteMsg.classList.add('error');
      } else if (quoteMsg && quoteMsg.textContent.indexOf('already booked') !== -1) {
        quoteMsg.textContent = '';
        quoteMsg.classList.remove('error');
      }
    });
  }

  function quoteError(text) {
    quoteMsg.textContent = text;
    quoteMsg.classList.add('error');
  }

  if (quoteForm) {
    quoteForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!vendor) return;
      quoteMsg.classList.remove('error');
      var date = $('qDate').value;
      var guests = Number($('qGuests').value);
      var name = $('qName').value.trim();
      var phone = $('qPhone').value.replace(/\D/g, '');
      if (!date) return quoteError('Pick your wedding date.');
      if (!guests || guests < 10 || guests > 5000) return quoteError('Enter a guest count between 10 and 5000.');
      if (name.length < 2) return quoteError('Enter your full name.');
      if (!/^[6-9]\d{9}$/.test(phone)) return quoteError('Enter a valid 10 digit mobile number.');
      var minDay = new Date();
      minDay.setHours(0, 0, 0, 0);
      minDay.setDate(minDay.getDate() + 5);
      if (new Date(date + 'T00:00:00') < minDay) return quoteError('Pick a date at least 5 days from today.');
      if (window.WD_IS_BUSY && window.WD_IS_BUSY(vendor.slug, date)) return quoteError('Sorry, this date is already booked. Pick another date.');
      var sb = window.WD_SB;
      if (!sb) return quoteError('Enquiries are not set up yet. Try again later.');
      var btn = quoteForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      quoteMsg.textContent = 'Sending\u2026';
      var res = await sb.from('enquiries').insert({
        vendor_slug: vendor.slug,
        name: name,
        phone: phone,
        wedding_date: date,
        guests: Math.round(guests),
        message: 'Quote request from vendor profile page.'
      });
      btn.disabled = false;
      if (res.error) return quoteError('Could not send the request. Make sure you ran supabase/upgrade-4.sql.');
      quoteMsg.textContent = 'Request sent. ' + vendor.name + ' will get your details and reply with a price.';
      quoteForm.reset();
    });
  }

  /* ---------- Message box: guest talks to this business ---------- */

  function initMessages(v) {
    var box = $('messageBox');
    if (!box) return;
    var sb = window.WD_SB;
    $('msgVendorName').textContent = v.name;
    var lead = $('msgLead');
    var loginBtn = $('msgLoginBtn');
    var wrap = $('msgThreadWrap');
    var listEl = $('msgList');
    var form = $('msgForm');
    var input = $('msgInput');
    var status = $('msgStatus');
    var convId = null;

    function say(text, isError) {
      status.textContent = text;
      status.classList.toggle('error', !!isError);
    }
    function showLoggedOut() {
      convId = null;
      lead.hidden = false;
      loginBtn.hidden = false;
      wrap.hidden = true;
    }
    function showLoggedIn() {
      lead.hidden = true;
      loginBtn.hidden = true;
      wrap.hidden = false;
    }
    async function loadThread() {
      if (!convId) {
        listEl.innerHTML = '<p class="wd-msg-empty">No messages yet. Write your first message below.</p>';
        return;
      }
      var res = await sb.from('messages').select('id,sender,body,created_at').eq('conversation_id', convId).order('created_at');
      if (res.error) {
        listEl.innerHTML = '<p class="wd-msg-empty">Could not load messages.</p>';
        return;
      }
      if (!res.data.length) {
        listEl.innerHTML = '<p class="wd-msg-empty">No messages yet. Write your first message below.</p>';
        return;
      }
      listEl.innerHTML = res.data.map(function (m) {
        return '<div class="wd-bubble ' + (m.sender === 'business' ? 'business' : 'guest') + '">' +
          '<p>' + escapeHtml(m.body) + '</p>' +
          '<small>' + (m.sender === 'business' ? escapeHtml(v.name) : 'You') + '</small></div>';
      }).join('');
      listEl.scrollTop = listEl.scrollHeight;
    }
    async function start(session) {
      if (!sb || !session) return showLoggedOut();
      showLoggedIn();
      var res = await sb.from('conversations').select('id').eq('user_id', session.user.id).eq('vendor_slug', v.slug).maybeSingle();
      if (res.error) {
        listEl.innerHTML = '<p class="wd-msg-empty">Messages are not set up yet.</p>';
        return;
      }
      convId = res.data ? res.data.id : null;
      await loadThread();
    }

    loginBtn.addEventListener('click', function () {
      if (window.WD_LOGIN) window.WD_LOGIN.open();
    });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!sb) return;
      var text = input.value.trim();
      if (text.length < 1) return say('Write a message first.', true);
      if (text.length > 2000) return say('Keep the message under 2000 characters.', true);
      var s = (await sb.auth.getSession()).data.session;
      if (!s) return showLoggedOut();
      say('Sending\u2026');
      if (!convId) {
        var cr = await sb.from('conversations').insert({ user_id: s.user.id, vendor_slug: v.slug, vendor_name: v.name }).select('id').single();
        if (cr.error) return say('Could not start the chat. Try again.', true);
        convId = cr.data.id;
      }
      var mr = await sb.from('messages').insert({ conversation_id: convId, sender: 'guest', body: text });
      if (mr.error) return say('Could not send the message. Try again.', true);
      await sb.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', convId);
      input.value = '';
      say('');
      loadThread();
    });

    if (!sb) {
      lead.textContent = 'Messages are not set up yet.';
      loginBtn.hidden = true;
      return;
    }
    sb.auth.getSession().then(function (res) {
      start((res && res.data && res.data.session) || null);
    });
    sb.auth.onAuthStateChange(function (event, session) { start(session || null); });
  }

  /* ---------- Page start ---------- */

  if (vendor) {
    renderVendor(vendor);
    initMessages(vendor);
    initTracking(vendor);
  } else {
    root.hidden = true;
    missing.hidden = false;
    document.title = 'Vendor not found \u2014 WeddingDost';
    var metaEl = document.querySelector('meta[name="description"]');
    if (metaEl) metaEl.setAttribute('content', 'This vendor is not on our list. See all wedding vendors on WeddingDost.');
  }

  /* ---------- Header menu ---------- */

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
})();
