/* Individual profile dashboard: profile, recently viewed, reviews, inbox and account settings. All data is in Supabase. */
(function () {
  'use strict';

  var sb = window.WD_SB;
  var $ = function (id) { return document.getElementById(id); };
  var gate = $('accLoginGate');
  var content = $('accContent');
  var user = null;
  var profile = null;
  var profileRow = false;
  var vendors = {};
  var CAT = {};
  (window.WD_VENDOR_CATEGORIES || []).forEach(function (c) { CAT[c.slug] = c; });
  var IMG = '../assets/img/';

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

  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'WD';
    return (parts[0].charAt(0) + (parts[1] ? parts[1].charAt(0) : '')).toUpperCase();
  }

  function avatarHtml(url, name) {
    if (url) return '<img src="' + escapeHtml(url) + '" alt="Profile photo" />';
    return escapeHtml(initials(name));
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function ago(iso) {
    if (!iso) return '';
    var s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return 'Just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' hr ago';
    if (s < 172800) return 'Yesterday';
    return fmtDate(iso);
  }

  function stars(r) {
    var n = Math.max(1, Math.min(5, Number(r) || 5));
    return '\u2605'.repeat(n) + '\u2606'.repeat(5 - n);
  }

  function vendorImage(v) {
    if (!v) return IMG + 'cat-venues.jpg';
    if (v.cover_url) return v.cover_url;
    if (Array.isArray(v.gallery) && v.gallery.length) return v.gallery[0];
    var c = CAT[v.category] || { img: 'cat-venues.jpg' };
    return window.WD_IMG ? window.WD_IMG(IMG, v.img || c.img) : IMG + (v.img || c.img);
  }

  async function fillVendors(slugs) {
    var need = slugs.filter(function (s) { return s && !vendors[s]; });
    if (!need.length) return;
    var res = await sb.from('vendors').select('*').in('slug', need);
    (res.data || []).forEach(function (v) { vendors[v.slug] = v; });
  }

  function membershipText(createdAt) {
    var start = new Date(createdAt || Date.now());
    if (isNaN(start)) start = new Date();
    var now = new Date();
    var months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    if (now.getDate() < start.getDate()) months -= 1;
    if (months < 0) months = 0;
    if (months === 0) return 'Less than a month';
    var y = Math.floor(months / 12);
    var m = months % 12;
    var out = [];
    if (y) out.push(y + ' Year' + (y > 1 ? 's' : ''));
    if (m) out.push(m + ' Month' + (m > 1 ? 's' : ''));
    return out.join(', ');
  }

  function show(loggedIn) {
    gate.hidden = loggedIn;
    content.hidden = !loggedIn;
  }

  /* ---------- Profile ---------- */

  function renderHeader() {
    var meta = (user && user.user_metadata) || {};
    var name = (profile && profile.full_name) || meta.full_name || meta.name || (user.email || '').split('@')[0];
    var email = (profile && profile.email) || user.email || '';
    var phone = (profile && profile.phone) || '';
    var city = (profile && profile.city) || '';
    var url = profile && profile.avatar_url || '';
    $('pfName').textContent = name || 'My profile';
    $('pfEmail').textContent = email;
    $('pfPhone').textContent = phone ? '+91 ' + phone : '';
    $('pfPhone').hidden = !phone;
    $('pfCity').textContent = city;
    $('pfCity').hidden = !city;
    $('pfAvatar').innerHTML = avatarHtml(url, name);
    $('setAvatar').innerHTML = avatarHtml(url, name);
    $('pfMemberText').textContent = membershipText(profile && profile.created_at);
  }

  async function loadProfile() {
    $('dEmail').value = user.email || '';
    var res = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (res.error) {
      say($('detailsMsg'), 'Could not load your profile. Run supabase/upgrade-4.sql in Supabase.', true);
      renderHeader();
      return;
    }
    profile = res.data || null;
    profileRow = !!profile;
    if (profile && (profile.role === 'vendor')) {
      location.replace('../vendors/dashboard/');
      return;
    }
    if (profile) {
      $('dName').value = profile.full_name || '';
      $('dPartner').value = profile.partner_name || '';
      $('dPhone').value = profile.phone || '';
      $('dCity').value = profile.city || '';
      $('dDate').value = profile.wedding_date || '';
      var prefs = profile.notif_prefs || {};
      $('notifReplies').checked = prefs.replies !== false;
      $('notifVendors').checked = prefs.new_vendors !== false;
      $('notifReminders').checked = prefs.reminders !== false;
    } else {
      $('dName').value = (user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name)) || '';
      $('dPhone').value = cleanPhone((user.user_metadata && user.user_metadata.phone) || '');
      $('notifReplies').checked = true;
      $('notifVendors').checked = true;
      $('notifReminders').checked = true;
      say($('detailsMsg'), 'Fill your details to finish your profile.');
    }
    renderHeader();
  }

  async function saveProfileFields(fields, msgEl) {
    var payload = Object.assign({ updated_at: new Date().toISOString() }, fields);
    var res;
    if (profileRow) {
      res = await sb.from('profiles').update(payload).eq('id', user.id);
    } else {
      payload.id = user.id;
      payload.email = user.email || '';
      payload.role = 'guest';
      res = await sb.from('profiles').insert(payload);
    }
    if (res.error) {
      say(msgEl, 'Could not save. Make sure you ran supabase/upgrade-2.sql and upgrade-4.sql.', true);
      return false;
    }
    var fresh = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (!fresh.error && fresh.data) { profile = fresh.data; profileRow = true; }
    renderHeader();
    return true;
  }

  function showPanel(id) {
    var target = $(id);
    if (!target) return;
    document.querySelectorAll('.pf-panel').forEach(function (p) { p.hidden = p !== target; });
    document.querySelectorAll('.pf-side-link').forEach(function (x) {
      x.classList.toggle('is-active', x.getAttribute('data-sec') === id);
    });
  }

  $('editProfileBtn').addEventListener('click', function () {
    showPanel('sec-settings');
    $('dName').focus();
  });

  $('detailsForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = $('detailsMsg');
    var name = $('dName').value.trim();
    var partner = $('dPartner').value.trim();
    var phone = cleanPhone($('dPhone').value);
    var city = $('dCity').value.trim();
    var date = $('dDate').value;
    if (name.length < 2) return say(msg, 'Enter your full name.', true);
    if (!/^[6-9]\d{9}$/.test(phone)) return say(msg, 'Enter a valid 10 digit mobile number.', true);
    if (city.length < 2) return say(msg, 'Enter your city.', true);
    if (date) {
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      if (new Date(date + 'T00:00:00') < today) return say(msg, 'Pick a wedding date from today or later.', true);
    }
    var btn = $('detailsSave');
    btn.disabled = true;
    say(msg, 'Saving\u2026');
    var ok = await saveProfileFields({
      full_name: name, partner_name: partner, phone: phone, city: city, wedding_date: date || null
    }, msg);
    btn.disabled = false;
    if (ok) say(msg, 'Details saved.');
  });

  /* ---------- Profile picture ---------- */

  $('avatarBtn').addEventListener('click', function () { $('avatarInput').click(); });

  $('avatarInput').addEventListener('change', async function () {
    var file = this.files && this.files[0];
    var msg = $('avatarMsg');
    this.value = '';
    if (!file) return;
    if (['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) === -1) return say(msg, 'Use a JPG, PNG or WebP photo.', true);
    if (file.size > 5 * 1024 * 1024) return say(msg, 'Photo must be under 5 MB.', true);
    say(msg, 'Uploading\u2026');
    var ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    var path = 'avatars/' + user.id + '/avatar-' + Date.now() + '.' + ext;
    var up = await sb.storage.from('wd-media').upload(path, file, { upsert: true });
    if (up.error) return say(msg, 'Could not upload. Make sure you ran supabase/upgrade-4.sql (storage rules).', true);
    var pub = sb.storage.from('wd-media').getPublicUrl(path);
    var url = pub && pub.data && pub.data.publicUrl;
    if (!url) return say(msg, 'Could not get the photo link. Try again.', true);
    var ok = await saveProfileFields({ avatar_url: url }, msg);
    if (ok) say(msg, 'Photo updated.');
  });

  /* ---------- Change password ---------- */

  $('passForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var msg = $('passMsg');
    var oldP = $('oldPass').value;
    var p1 = $('newPass').value;
    var p2 = $('newPass2').value;
    if (!oldP) return say(msg, 'Enter your current password.', true);
    if (p1.length < 6) return say(msg, 'New password must be at least 6 characters.', true);
    if (p1 !== p2) return say(msg, 'Passwords do not match.', true);
    if (p1 === oldP) return say(msg, 'New password must be different from the current password.', true);
    var btn = $('passSave');
    btn.disabled = true;
    say(msg, 'Checking current password\u2026');
    var check = await sb.auth.signInWithPassword({ email: user.email, password: oldP });
    if (check.error) {
      btn.disabled = false;
      return say(msg, 'Current password is wrong. Use Forgot password if you do not remember it.', true);
    }
    say(msg, 'Updating\u2026');
    var res = await sb.auth.updateUser({ password: p1 });
    btn.disabled = false;
    if (res.error) return say(msg, res.error.message || 'Could not change the password. Try again.', true);
    $('passForm').reset();
    say(msg, 'Password changed.');
  });

  $('forgotPassBtn').addEventListener('click', async function () {
    var msg = $('passMsg');
    var email = (user && user.email) || '';
    if (!email) return say(msg, 'No email found on your account.', true);
    var btn = $('forgotPassBtn');
    btn.disabled = true;
    say(msg, 'Sending reset link\u2026');
    var res = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: new URL('../login/?mode=reset&next=/account/', location.href).href
    });
    btn.disabled = false;
    if (res.error) return say(msg, res.error.message || 'Could not send the reset link. Try again.', true);
    say(msg, 'Check your email for the password reset link.');
  });

  /* ---------- Notification preferences ---------- */

  async function savePrefs() {
    var msg = $('notifMsg');
    if (!profileRow) return say(msg, 'Save your personal details first.', true);
    say(msg, 'Saving\u2026');
    var ok = await saveProfileFields({
      notif_prefs: {
        replies: $('notifReplies').checked,
        new_vendors: $('notifVendors').checked,
        reminders: $('notifReminders').checked
      }
    }, msg);
    if (ok) say(msg, 'Preferences saved.');
  }
  ['notifReplies', 'notifVendors', 'notifReminders'].forEach(function (id) {
    $(id).addEventListener('change', savePrefs);
  });

  /* ---------- Recently viewed ---------- */

  async function loadRecent() {
    var box = $('recentGrid');
    var res = await sb.from('recently_viewed').select('vendor_slug, viewed_at').eq('user_id', user.id)
      .order('viewed_at', { ascending: false }).limit(9);
    if (res.error) {
      box.innerHTML = '<p class="pf-muted">Could not load recently viewed vendors.</p>';
      return;
    }
    if (!res.data.length) {
      box.innerHTML = '<p class="pf-muted">No vendors yet. Open a vendor profile and it will show here.</p>';
      return;
    }
    await fillVendors(res.data.map(function (r) { return r.vendor_slug; }));
    var rows = res.data.filter(function (r) { return vendors[r.vendor_slug]; });
    if (!rows.length) {
      box.innerHTML = '<p class="pf-muted">No vendors yet. Open a vendor profile and it will show here.</p>';
      return;
    }
    box.innerHTML = rows.map(function (r) {
      var v = vendors[r.vendor_slug];
      var c = CAT[v.category] || { label: v.category };
      var url = '../vendors/profile/?vendor=' + encodeURIComponent(v.slug);
      return '<article class="pf-rcard">' +
        '<div class="pf-rcard-img">' +
          '<a href="' + url + '"><img src="' + escapeHtml(vendorImage(v)) + '" alt="' + escapeHtml(v.name) + '" loading="lazy" /></a>' +
          '<button class="pf-rcard-remove" type="button" data-remove-recent="' + escapeHtml(v.slug) + '" aria-label="Remove ' + escapeHtml(v.name) + ' from recently viewed">&times;</button>' +
        '</div>' +
        '<div class="pf-rcard-body">' +
          '<p class="pf-rcard-cat">' + escapeHtml(c.label || v.category) + '</p>' +
          '<h3>' + escapeHtml(v.name) + '</h3>' +
          '<p class="pf-rcard-loc">' + escapeHtml(v.loc || v.city) + '</p>' +
          '<span class="pf-rcard-rate"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>' + Number(v.rating || 0).toFixed(1) + ' rating</span><br>' +
          '<a class="pf-rcard-link" href="' + url + '">View Profile &rarr;</a>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  $('recentGrid').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('[data-remove-recent]') : null;
    if (!btn) return;
    var slug = btn.getAttribute('data-remove-recent');
    var res = await sb.from('recently_viewed').delete().eq('user_id', user.id).eq('vendor_slug', slug);
    if (res.error) return;
    loadRecent();
  });

  /* ---------- My reviews ---------- */

  var editingReviewId = null;

  async function loadReviews() {
    var box = $('reviewList');
    var res = await sb.from('reviews').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (res.error) {
      box.innerHTML = '<p class="pf-muted">Could not load your reviews.</p>';
      return;
    }
    if (!res.data.length) {
      box.innerHTML = '<p class="pf-muted">No reviews yet. Open a vendor profile and write your first review.</p>';
      return;
    }
    await fillVendors(res.data.map(function (r) { return r.vendor_slug; }));
    box.innerHTML = res.data.map(function (r) {
      var v = vendors[r.vendor_slug] || null;
      var name = r.vendor_name || (v && v.name) || 'WeddingDost';
      var img = v ? vendorImage(v) : IMG + 'cat-venues.jpg';
      var link = r.vendor_slug ? '../vendors/profile/?vendor=' + encodeURIComponent(r.vendor_slug) : '';
      var editing = editingReviewId === r.id;
      var actions = editing
        ? '<form class="pf-edit-form" data-save-review="' + escapeHtml(r.id) + '">' +
            '<div><label>RATING</label><select name="rating">' +
              [5, 4, 3, 2, 1].map(function (n) {
                return '<option value="' + n + '"' + (Number(r.rating || 5) === n ? ' selected' : '') + '>' + n + ' star' + (n > 1 ? 's' : '') + '</option>';
              }).join('') +
            '</select></div>' +
            '<div><label>YOUR REVIEW</label><textarea name="body" required>' + escapeHtml(r.body) + '</textarea></div>' +
            '<div class="pf-review-actions">' +
              '<button class="pf-mini-btn" type="submit">Save review</button>' +
              '<button class="pf-mini-btn" type="button" data-cancel-review="' + escapeHtml(r.id) + '">Cancel</button>' +
            '</div>' +
          '</form>'
        : '<div class="pf-review-actions">' +
            '<button class="pf-mini-btn" type="button" data-edit-review="' + escapeHtml(r.id) + '">Edit</button>' +
            '<button class="pf-mini-btn danger" type="button" data-delete-review="' + escapeHtml(r.id) + '">Delete</button>' +
          '</div>';
      return '<article class="pf-review">' +
        '<img class="pf-review-img" src="' + escapeHtml(img) + '" alt="' + escapeHtml(name) + '" loading="lazy" />' +
        '<div class="pf-review-body">' +
          '<div class="pf-review-head">' +
            '<h3>' + (link ? '<a href="' + link + '" style="color:inherit;text-decoration:none">' + escapeHtml(name) + '</a>' : escapeHtml(name)) +
              (r.status && r.status !== 'approved' ? '<span class="pf-tag">' + escapeHtml(r.status) + '</span>' : '') + '</h3>' +
            '<span class="pf-review-date">' + escapeHtml(fmtDate(r.created_at)) + '</span>' +
          '</div>' +
          (r.rating ? '<p class="pf-stars" aria-label="' + escapeHtml(r.rating) + ' out of 5 stars">' + stars(r.rating) + '</p>' : '') +
          '<p>' + escapeHtml(r.body) + '</p>' +
          actions +
        '</div>' +
      '</article>';
    }).join('');
  }

  $('reviewList').addEventListener('click', async function (e) {
    var btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    var id;
    if ((id = btn.getAttribute('data-edit-review'))) {
      editingReviewId = Number(id);
      loadReviews();
    } else if ((id = btn.getAttribute('data-cancel-review'))) {
      editingReviewId = null;
      loadReviews();
    } else if ((id = btn.getAttribute('data-delete-review'))) {
      if (!confirm('Delete this review?')) return;
      var res = await sb.from('reviews').delete().eq('id', id).eq('user_id', user.id);
      if (res.error) return alert('Could not delete the review. Try again.');
      loadReviews();
    }
  });

  $('reviewList').addEventListener('submit', async function (e) {
    var form = e.target.closest ? e.target.closest('[data-save-review]') : null;
    if (!form) return;
    e.preventDefault();
    var id = form.getAttribute('data-save-review');
    var body = form.querySelector('textarea[name="body"]').value.trim();
    var rating = Number(form.querySelector('select[name="rating"]').value);
    if (body.length < 20) return alert('Write at least 20 characters.');
    var res = await sb.from('reviews').update({
      body: body, rating: rating, status: 'pending', updated_at: new Date().toISOString()
    }).eq('id', id).eq('user_id', user.id);
    if (res.error) return alert('Could not save the review. Try again.');
    editingReviewId = null;
    loadReviews();
  });

  /* ---------- Inbox ---------- */

  var convs = [];
  var msgsByConv = {};
  var activeConv = null;

  async function loadInbox(keepActive) {
    var list = $('convList');
    var res = await sb.from('conversations').select('*').eq('user_id', user.id).order('updated_at', { ascending: false });
    if (res.error) {
      list.innerHTML = '<p class="pf-muted">Could not load your messages.</p>';
      return;
    }
    convs = res.data || [];
    if (!convs.length) {
      list.innerHTML = '<p class="pf-muted">No conversations yet. Open a vendor profile and send a message.</p>';
      $('convPane').innerHTML = '<p class="pf-muted">Your messages will show here.</p>';
      activeConv = null;
      return;
    }
    var ids = convs.map(function (c) { return c.id; });
    var mres = await sb.from('messages').select('id, conversation_id, sender, body, created_at')
      .in('conversation_id', ids).order('created_at');
    msgsByConv = {};
    (mres.data || []).forEach(function (m) {
      (msgsByConv[m.conversation_id] = msgsByConv[m.conversation_id] || []).push(m);
    });
    convs.sort(function (a, b) {
      var am = msgsByConv[a.id] || [], bm = msgsByConv[b.id] || [];
      var at = am.length ? am[am.length - 1].created_at : a.updated_at;
      var bt = bm.length ? bm[bm.length - 1].created_at : b.updated_at;
      return new Date(bt || 0) - new Date(at || 0);
    });
    var want = keepActive && activeConv ? activeConv.id : convs[0].id;
    activeConv = convs.filter(function (c) { return c.id === want; })[0] || convs[0];

    list.innerHTML = convs.map(function (c) {
      var ms = msgsByConv[c.id] || [];
      var last = ms.length ? ms[ms.length - 1] : null;
      return '<button type="button" class="pf-conv' + (c.id === activeConv.id ? ' is-active' : '') + '" data-conv="' + escapeHtml(c.id) + '">' +
        '<span class="pf-conv-dot">' + escapeHtml(initials(c.vendor_name || c.vendor_slug)) + '</span>' +
        '<span class="pf-conv-text"><strong>' + escapeHtml(c.vendor_name || c.vendor_slug) + '</strong>' +
        '<span>' + escapeHtml(last ? (last.sender === 'guest' ? 'You: ' : '') + last.body : 'No messages yet') + '</span></span>' +
      '</button>';
    }).join('');
    renderThread();
  }

  function renderThread() {
    var pane = $('convPane');
    if (!activeConv) return;
    var ms = msgsByConv[activeConv.id] || [];
    var url = '../vendors/profile/?vendor=' + encodeURIComponent(activeConv.vendor_slug) + '#messageBox';
    var log = ms.length
      ? ms.map(function (m) {
          return '<div class="pf-bubble ' + (m.sender === 'business' ? 'business' : 'guest') + '">' +
            '<p>' + escapeHtml(m.body) + '</p>' +
            '<small>' + (m.sender === 'business' ? escapeHtml(activeConv.vendor_name || 'Business') : 'You') + ' &middot; ' + escapeHtml(ago(m.created_at)) + '</small>' +
          '</div>';
        }).join('')
      : '<p class="pf-muted">No messages yet. Write your first message below.</p>';
    pane.innerHTML =
      '<div class="pf-thread-head"><strong>' + escapeHtml(activeConv.vendor_name || activeConv.vendor_slug) + '</strong>' +
        '<a href="' + url + '">Open vendor page &rarr;</a></div>' +
      '<div class="pf-thread-log" id="threadLog">' + log + '</div>' +
      '<form id="threadForm" novalidate>' +
        '<label class="sr-only" for="threadInput">Your message</label>' +
        '<textarea id="threadInput" rows="2" maxlength="2000" placeholder="Type a message..."></textarea>' +
        '<button class="btn btn-maroon" type="submit" id="threadSend">Send</button>' +
      '</form>' +
      '<p class="pf-msg" id="threadMsg" role="status"></p>';
    var l = $('threadLog');
    if (l) l.scrollTop = l.scrollHeight;
    $('threadForm').addEventListener('submit', sendThreadMessage);
  }

  async function sendThreadMessage(e) {
    e.preventDefault();
    if (!activeConv) return;
    var input = $('threadInput');
    var msg = $('threadMsg');
    var text = input.value.trim();
    if (!text) return say(msg, 'Write a message first.', true);
    if (text.length > 2000) return say(msg, 'Keep the message under 2000 characters.', true);
    var btn = $('threadSend');
    btn.disabled = true;
    say(msg, 'Sending\u2026');
    var ins = await sb.from('messages').insert({ conversation_id: activeConv.id, sender: 'guest', body: text });
    if (ins.error) {
      btn.disabled = false;
      return say(msg, 'Could not send the message. Try again.', true);
    }
    await sb.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', activeConv.id);
    input.value = '';
    await loadInbox(true);
  }

  if ($('convList')) $('convList').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-conv]') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-conv');
    activeConv = convs.filter(function (c) { return c.id === id; })[0] || activeConv;
    document.querySelectorAll('.pf-conv').forEach(function (b) {
      b.classList.toggle('is-active', b === btn);
    });
    renderThread();
  });

  /* ---------- Logout and delete ---------- */

  async function doLogout() {
    if (sb) await sb.auth.signOut();
    location.href = '../login/';
  }
  $('sideLogoutBtn').addEventListener('click', doLogout);
  $('logoutCardBtn').addEventListener('click', doLogout);

  $('deleteBtn').addEventListener('click', function () {
    $('deleteConfirm').hidden = false;
    say($('deleteMsg'), '');
  });
  $('deleteCancel').addEventListener('click', function () {
    $('deleteConfirm').hidden = true;
  });
  $('deleteConfirmBtn').addEventListener('click', async function () {
    var btn = $('deleteConfirmBtn');
    btn.disabled = true;
    say($('deleteMsg'), 'Deleting\u2026');
    var res = await sb.rpc('delete_my_account');
    btn.disabled = false;
    if (res.error) {
      return say($('deleteMsg'), 'Could not delete the account. Make sure you ran supabase/upgrade-4.sql.', true);
    }
    await sb.auth.signOut();
    location.href = '../';
  });

  /* ---------- Sidebar navigation ---------- */

  document.querySelectorAll('.pf-side-link').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var sec = a.getAttribute('data-sec');
      showPanel(sec);
      if (history.replaceState) history.replaceState(null, '', '#' + sec);
    });
  });
  window.addEventListener('hashchange', function () {
    var h = location.hash.slice(1);
    if (h && $(h) && $(h).classList.contains('pf-panel')) showPanel(h);
  });

  var menuBtn = $('menuBtn');
  var mainNav = $('mainNav');
  if (menuBtn && mainNav) menuBtn.addEventListener('click', function () {
    var open = mainNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  /* ---------- Start ---------- */

  function start() {
    show(true);
    loadProfile();
    loadRecent();
    loadReviews();
    var h = location.hash.slice(1);
    if (h && $(h) && $(h).classList.contains('pf-panel') && h !== 'sec-inbox') showPanel(h);
  }

  if (!sb) {
    gate.hidden = false;
    gate.querySelector('p').textContent = 'Login is not set up yet.';
    return;
  }

  sb.auth.getSession().then(function (res) {
    user = (res && res.data && res.data.session && res.data.session.user) || null;
    if (!user) { show(false); return; }
    start();
  });

  sb.auth.onAuthStateChange(function (event, session) {
    var next = (session && session.user) || null;
    if (!next) {
      user = null; profile = null; profileRow = false;
      show(false);
      return;
    }
    if (user && user.id === next.id) return;
    user = next;
    start();
  });
})();
