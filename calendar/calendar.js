/* Full booking calendar page. Reads and writes the site's Supabase tables:
   vendor_resources, bookings and vendor_busy_dates (blocked dates). */
(function () {
  'use strict';

  var sb = window.WD_SB;
  var $ = function (s) { return document.querySelector('#wdc ' + s); };
  var byId = function (id) { return document.getElementById(id); };
  var DAY = 864e5;
  var STATUS = ['confirmed', 'pending', 'tentative', 'blocked', 'completed', 'cancelled'];
  var ICON = { confirmed: '\u2713', pending: '\u25f7', tentative: '?', blocked: '\u2298', completed: '\u2714', cancelled: '\u00d7' };
  var MONEY = function (n) { return '\u20b9' + Number(n || 0).toLocaleString('en-IN'); };
  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
  };
  var num = function (s) { return Date.parse(s + 'T00:00:00Z') / DAY; };
  var iso = function (n) { return new Date(n * DAY).toISOString().slice(0, 10); };
  var fmt = function (n, o) {
    var opts = { timeZone: 'UTC' };
    if (o) Object.keys(o).forEach(function (k) { opts[k] = o[k]; });
    return new Date(n * DAY).toLocaleDateString('en-GB', opts);
  };

  var now = new Date();
  var today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY;
  var view = 'month';
  var anchor = today;
  var vendor = null;
  var user = null;
  var RES = [];      /* vendor_resources rows */
  var BK = [];       /* bookings rows, mapped */
  var BUSY = {};     /* busy_date -> { source, reason } from vendor_busy_dates */
  var range = [today, 1];
  var ready = false;

  function gate(text, linkText, href) {
    byId('calGate').hidden = false;
    byId('calApp').hidden = true;
    byId('calGateText').textContent = text;
    var a = byId('calGateLink');
    if (linkText && href) { a.textContent = linkText; a.href = href; a.hidden = false; }
    else { a.hidden = true; }
  }

  /* ---------- Calendar data helpers ---------- */

  function span() {
    var d = new Date(anchor * DAY);
    if (view === 'day') return [anchor, 1];
    if (view === 'week') return [anchor - (d.getUTCDay() + 6) % 7, 7];
    var y = d.getUTCFullYear(), m = d.getUTCMonth();
    return [Date.UTC(y, m, 1) / DAY, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()];
  }

  function mapBooking(b) {
    return {
      id: b.id,
      resource_id: b.resource_id || (RES[0] ? RES[0].id : null),
      customer_name: b.customer_name || 'Booking',
      phone: b.phone || '',
      email: b.email || '',
      event: b.event_type || '',
      service: b.service || '',
      location: b.location || '',
      enquiry: b.enquiry || '',
      amount: Number(b.amount) || 0,
      paid: Number(b.paid) || 0,
      status: b.status || 'pending',
      start_date: b.event_date,
      end_date: b.end_date || b.event_date
    };
  }

  /* Vendor-wide blocked dates, grouped into runs of free manual dates. */
  function blockRuns() {
    var dates = Object.keys(BUSY).filter(function (d) {
      if (BUSY[d].source !== 'manual') return false;
      return !BK.some(function (b) { return b.status !== 'cancelled' && b.start_date <= d && b.end_date >= d; });
    }).sort();
    var runs = [];
    dates.forEach(function (d) {
      var last = runs[runs.length - 1];
      if (last && num(last.end_date) + 1 === num(d)) last.end_date = d;
      else runs.push({ id: 'blk-' + d, start_date: d, end_date: d, reason: BUSY[d].reason || '', status: 'blocked' });
    });
    return runs;
  }

  function targetOf(x) {
    if (x.resource_id != null) return x.resource_id;
    return RES[0] ? RES[0].id : null;
  }

  function clashes(resId, a, b, skipId) {
    var booked = BK.some(function (x) {
      return x.id !== skipId && x.status !== 'cancelled' && String(targetOf(x)) === String(resId) && x.start_date <= b && x.end_date >= a;
    });
    if (booked) return true;
    return Object.keys(BUSY).some(function (d) { return BUSY[d].source === 'manual' && d >= a && d <= b; });
  }

  function datesBetween(a, b) {
    var out = [];
    for (var n = num(a); n <= num(b); n++) out.push(iso(n));
    return out;
  }

  /* ---------- Supabase: read ---------- */

  async function load(doRender) {
    if (!vendor) return;
    var res = await Promise.all([
      sb.from('vendor_resources').select('*').eq('vendor_slug', vendor.slug).order('id'),
      sb.from('bookings').select('*').eq('vendor_slug', vendor.slug).order('event_date'),
      sb.from('vendor_busy_dates').select('busy_date,source,reason').eq('vendor_slug', vendor.slug)
    ]);
    var bad = res.find(function (r) { return r.error; });
    if (bad) {
      $('.stats').textContent = 'Could not load the calendar: ' + bad.error.message + '. Run supabase/upgrade-8.sql in Supabase first.';
      return;
    }
    RES = res[0].data || [];
    if (!RES.length && !sessionStorage.getItem('wd_cal_seed')) {
      /* First visit: make one resource from the business profile so the calendar works. */
      sessionStorage.setItem('wd_cal_seed', '1');
      var detail = [vendor.category, vendor.city].filter(Boolean).join(' \u00b7 ');
      var ins = await sb.from('vendor_resources').insert({ vendor_slug: vendor.slug, name: vendor.name || 'My business', detail: detail });
      if (!ins.error) { await load(doRender); return; }
    }
    BK = (res[1].data || []).map(mapBooking);
    BUSY = {};
    (res[2].data || []).forEach(function (r) { BUSY[r.busy_date] = { source: r.source || 'manual', reason: r.reason || '' }; });
    if (doRender !== false) render();
  }

  /* ---------- Supabase: busy date sync (public availability) ---------- */

  async function syncDates(dates) {
    var err = null;
    for (var i = 0; i < dates.length; i++) {
      var d = dates[i];
      var hasBooking = BK.some(function (x) { return x.status !== 'cancelled' && x.start_date <= d && x.end_date >= d; });
      var cur = BUSY[d] ? BUSY[d].source : '';
      if (hasBooking) {
        if (cur !== 'manual') {
          var up = await sb.from('vendor_busy_dates').upsert({ vendor_slug: vendor.slug, busy_date: d, source: 'booking' }, { onConflict: 'vendor_slug,busy_date' });
          if (up.error) err = up.error;
          else BUSY[d] = { source: 'booking', reason: '' };
        }
      } else if (cur === 'booking') {
        var del = await sb.from('vendor_busy_dates').delete().eq('vendor_slug', vendor.slug).eq('busy_date', d).eq('source', 'booking');
        if (del.error) err = del.error;
        else delete BUSY[d];
      }
    }
    return err;
  }

  /* ---------- Render ---------- */

  function render() {
    var grid = $('#grid');
    if (!grid) return;
    range = span();
    var from = range[0], n = range[1], end = from + n - 1;
    var q = $('#q').value.trim().toLowerCase();
    var f = $('#filter').value;
    var blocks = blockRuns();
    var items = BK.concat(blocks).filter(function (x) { return num(x.start_date) <= end && num(x.end_date) >= from; });
    var shown = items.filter(function (x) {
      if (f && x.status !== f) return false;
      if (!q) return true;
      var hay = x.status === 'blocked'
        ? ('blocked ' + (x.reason || ''))
        : ((x.customer_name || '') + ' ' + (x.event || '') + ' ' + (x.phone || ''));
      return hay.toLowerCase().indexOf(q) !== -1;
    });
    var cells = [];
    var head = [];
    for (var i = 0; i < n; i++) {
      var isToday = from + i === today;
      cells.push('<div class="cell' + (isToday ? ' today' : '') + '" style="grid-column:' + (i + 1) + '"></div>');
      head.push('<div class="head' + (isToday ? ' today' : '') + '" style="grid-column:' + (i + 1) + '">' +
        fmt(from + i, { weekday: 'short' }) + '<b>' + fmt(from + i, { day: 'numeric' }) + '</b></div>');
    }
    var rows = RES.map(function (r) {
      var bars = shown.filter(function (x) { return x.status === 'blocked' || String(targetOf(x)) === String(r.id); })
        .sort(function (a, b) { return num(a.start_date) - num(b.start_date); })
        .map(function (x) {
          var s = Math.max(num(x.start_date), from) - from + 1;
          var e = Math.min(num(x.end_date), end) - from + 2;
          var blocked = x.status === 'blocked';
          var title = blocked ? 'Blocked' : x.customer_name;
          var sub = blocked ? x.reason : [x.event, fmt(num(x.start_date), { day: 'numeric', month: 'short' }) + ' \u2013 ' + fmt(num(x.end_date), { day: 'numeric', month: 'short' })].filter(Boolean).join(' \u00b7 ');
          var locked = blocked || x.status === 'cancelled' || x.status === 'completed';
          return '<button type="button" class="bar wd-' + esc(x.status) + (locked ? ' locked' : '') + '" style="grid-column:' + s + '/' + e + '"' +
            ' data-id="' + esc(x.id) + '" data-kind="' + (blocked ? 'blocks' : 'bookings') + '" title="' + esc(title + ' - ' + sub) + '">' +
            '<span>' + (ICON[x.status] || '') + ' ' + esc(title) + '</span>' +
            '<span><small>' + esc(sub) + '</small></span>' +
            (!locked && num(x.end_date) <= end ? '<span class="grip"></span>' : '') +
          '</button>';
        }).join('');
      return '<div class="line"><div class="res"><b>' + esc(r.name) + '</b><small>' + esc(r.detail) + '</small></div>' +
        '<div class="days" data-res="' + esc(r.id) + '">' + cells.join('') + bars + '</div></div>';
    }).join('');
    grid.style.cssText = '--n:' + n + ';min-width:' + (200 + n * (view === 'day' ? 300 : 68)) + 'px';
    grid.innerHTML = '<div class="line"><div class="res"><b>Resource</b></div><div class="days">' + head.join('') + '</div></div>' +
      (rows || '<p class="empty">No resources yet. Use "Add resource" below to add your first hall, lawn or team.</p>');

    $('#range').textContent = n === 1
      ? fmt(from, { day: 'numeric', month: 'long', year: 'numeric' })
      : fmt(from, { day: 'numeric', month: 'short' }) + ' \u2013 ' + fmt(end, { day: 'numeric', month: 'long', year: 'numeric' });

    /* Counts are in resource-days. */
    var occ = new Set(), blk = new Set();
    items.forEach(function (x) {
      if (x.status === 'cancelled') return;
      for (var d = Math.max(num(x.start_date), from); d <= Math.min(num(x.end_date), end); d++) {
        if (x.status === 'blocked') blk.add(d); else occ.add(targetOf(x) + ':' + d);
      }
    });
    var free = Math.max(0, RES.length * n - occ.size - blk.size);
    $('#stats').textContent = 'Available slots this period: ' + free + ' \u00b7 Occupied: ' + occ.size + ' \u00b7 Blocked: ' + blk.size;
    document.querySelectorAll('#wdc [data-view]').forEach(function (b) { b.classList.toggle('pri', b.dataset.view === view); });
  }

  /* ---------- Dialog ---------- */

  function openDialog(html, cls) {
    var d = $('#dlg');
    d.className = cls;
    d.innerHTML = '<button type="button" class="close" data-act="close" aria-label="Close">\u00d7</button>' + html;
    if (!d.open) d.showModal();
  }
  function closeDialog() { var d = $('#dlg'); if (d.open) d.close(); }

  function detailList(pairs) {
    return '<dl>' + pairs.map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + esc(p[1] || '\u2014') + '</dd></div>'; }).join('') + '</dl>';
  }

  function showDetails(kind, id) {
    if (kind === 'blocks') {
      var run = blockRuns().filter(function (b) { return String(b.id) === String(id); })[0];
      if (!run) return;
      var bdates = fmt(num(run.start_date), { day: 'numeric', month: 'short' }) + ' \u2013 ' + fmt(num(run.end_date), { day: 'numeric', month: 'short', year: 'numeric' }) +
        ' \u00b7 ' + (num(run.end_date) - num(run.start_date) + 1) + ' days';
      openDialog('<h3>Blocked dates</h3>' + detailList([['Resource', 'All resources'], ['Dates', bdates], ['Reason', run.reason]]) +
        '<button type="button" class="alt wide" data-act="unblock" data-a="' + esc(run.start_date) + '" data-b="' + esc(run.end_date) + '">Free these dates</button>', 'side');
      return;
    }
    var x = BK.filter(function (v) { return String(v.id) === String(id); })[0];
    if (!x) return;
    var r = RES.filter(function (v) { return String(v.id) === String(targetOf(x)); })[0] || {};
    var dates = fmt(num(x.start_date), { day: 'numeric', month: 'short' }) + ' \u2013 ' + fmt(num(x.end_date), { day: 'numeric', month: 'short', year: 'numeric' }) +
      ' \u00b7 ' + (num(x.end_date) - num(x.start_date) + 1) + ' day' + (num(x.end_date) === num(x.start_date) ? '' : 's');
    var due = x.amount - x.paid;
    var payLabel = !x.paid ? 'Unpaid' : (due > 0 ? 'Part paid' : 'Paid');
    var status = x.status === 'pending' ? 'pending' : x.status;
    var html = '<h3>Booking details</h3>' +
      '<h3 style="margin-top:16px">' + esc(x.customer_name) + '</h3>' +
      '<p style="font-size:13px;color:#776d70">' + esc(x.phone) + (x.email ? '<br>' + esc(x.email) : '') + '</p>' +
      '<div class="row"><span class="chip wd-' + esc(status) + '">' + esc(status) + '</span><span class="chip wd-' + (due > 0 ? 'pending' : 'completed') + '">' + payLabel + '</span></div>' +
      detailList([
        ['Event', x.event],
        ['Dates', dates],
        ['Service', x.service],
        ['Resource', r.name],
        ['Location', x.location],
        ['Booking amount', MONEY(x.amount)],
        ['Payment', MONEY(x.paid) + ' received \u00b7 ' + MONEY(due) + ' due']
      ]) +
      (x.enquiry ? '<b>Notes</b><p class="msg">' + esc(x.enquiry) + '</p>' : '') +
      '<a class="pri wide" href="../vendors/dashboard/#messages">Open messages</a>' +
      '<div class="row">' +
        '<button type="button" class="alt" data-act="set-status" data-status="completed" data-id="' + esc(x.id) + '">Mark completed</button>' +
        '<button type="button" data-act="set-status" data-status="cancelled" data-id="' + esc(x.id) + '">Cancel booking</button>' +
      '</div>' +
      '<button type="button" class="alt wide" data-act="block" data-a="' + esc(x.start_date) + '" data-b="' + esc(x.end_date) + '">Block these dates</button>';
    openDialog(html, 'side');
  }

  function field(label, name, type, value, required) {
    return '<label>' + label + '<input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(value || '') + '"' + (required === false ? '' : ' required') + '></label>';
  }
  function resourceOptions(selected) {
    return RES.map(function (r) {
      return '<option value="' + esc(r.id) + '"' + (String(r.id) === String(selected) ? ' selected' : '') + '>' + esc(r.name) + '</option>';
    }).join('');
  }

  function showForm(isBlock, p) {
    p = p || {};
    if (!RES.length) { alert('Add a resource first. Use the "Add resource" button.'); return; }
    var html = '<h3>' + (isBlock ? 'Block dates' : 'Add booking') + '</h3>' +
      '<form data-form="' + (isBlock ? 'block' : 'booking') + '">' +
      '<label>Resource<select name="resource_id">' + resourceOptions(p.res) + '</select></label>' +
      field('From', 'start_date', 'date', p.a) +
      field('To', 'end_date', 'date', p.b) +
      (isBlock
        ? field('Reason', 'reason', 'text', '', false)
        : field('Couple name', 'customer_name') +
          field('Event', 'event', 'text', '', false) +
          field('Phone', 'phone', 'tel', '', false) +
          field('Email', 'email', 'email', '', false) +
          field('Service', 'service', 'text', '', false) +
          field('Location', 'location', 'text', '', false) +
          field('Amount (\u20b9)', 'amount', 'number', '0', false) +
          field('Received (\u20b9)', 'paid', 'number', '0', false) +
          '<label>Status<select name="status"><option value="pending">pending</option><option value="tentative">tentative</option><option value="confirmed">confirmed</option></select></label>' +
          '<label>Notes<textarea name="enquiry" rows="3" maxlength="500" style="width:100%;background:#faf4f0;border:0;border-radius:8px;padding:10px;font:inherit;font-size:14px;margin:4px 0 10px"></textarea></label>') +
      '<button class="pri wide" type="submit">' + (isBlock ? 'Block dates' : 'Add booking') + '</button>' +
      '</form>';
    openDialog(html, 'mid');
    var form = $('#dlg form');
    if (form && p.a && p.b) form.elements.end_date.value = p.b;
  }

  function showResourceForm() {
    openDialog('<h3>Add resource</h3><p style="font-size:13px;color:#776d70">A resource is a hall, lawn or team you take bookings for. Each one gets its own row.</p>' +
      '<form data-form="resource">' +
      field('Name', 'name') +
      field('Details (optional)', 'detail', 'text', '', false) +
      '<button class="pri wide" type="submit">Add resource</button></form>', 'mid');
  }

  /* ---------- Writes ---------- */

  async function saveStatus(id, status) {
    if (status === 'cancelled' && !confirm('Cancel this booking?')) return;
    var res = await sb.from('bookings').update({ status: status }).eq('id', id);
    if (res.error) { alert('Not saved: ' + res.error.message); return; }
    closeDialog();
    await load(false);
    var row = BK.filter(function (x) { return String(x.id) === String(id); })[0];
    if (row) await syncDates(datesBetween(row.start_date, row.end_date));
    render();
  }

  async function submitForm(form) {
    var kind = form.getAttribute('data-form');
    var row = Object.fromEntries(new FormData(form));

    if (kind === 'resource') {
      if (!row.name || row.name.trim().length < 2) { alert('Enter a resource name.'); return; }
      var ir = await sb.from('vendor_resources').insert({ vendor_slug: vendor.slug, name: row.name.trim(), detail: (row.detail || '').trim() });
      if (ir.error) { alert('Not saved: ' + ir.error.message); return; }
      closeDialog();
      await load();
      return;
    }

    if (!row.start_date) { alert('Pick the start date.'); return; }
    if (!row.end_date) row.end_date = row.start_date;
    if (row.end_date < row.start_date) { alert('"To" date must be on or after "From" date.'); return; }
    var resId = Number(row.resource_id);

    if (kind === 'block') {
      var over = BK.some(function (x) { return x.status !== 'cancelled' && String(targetOf(x)) === String(resId) && x.start_date <= row.end_date && x.end_date >= row.start_date; });
      if (over) { alert('There is a booking on those dates. Change or cancel the booking first.'); return; }
      var rows = datesBetween(row.start_date, row.end_date).map(function (d) {
        return { vendor_slug: vendor.slug, busy_date: d, source: 'manual', reason: (row.reason || '').trim() };
      });
      var br = await sb.from('vendor_busy_dates').upsert(rows, { onConflict: 'vendor_slug,busy_date' });
      if (br.error) { alert('Not saved: ' + br.error.message); return; }
      closeDialog();
      await load();
      return;
    }

    if (!row.customer_name || row.customer_name.trim().length < 2) { alert('Enter the couple name.'); return; }
    if (clashes(resId, row.start_date, row.end_date)) { alert('This resource is already booked or blocked on those dates.'); return; }
    var payload = {
      vendor_slug: vendor.slug,
      resource_id: resId,
      customer_name: row.customer_name.trim(),
      phone: (row.phone || '').replace(/\D/g, ''),
      email: (row.email || '').trim(),
      event_type: (row.event || 'Booking').trim() || 'Booking',
      event_date: row.start_date,
      end_date: row.end_date,
      service: (row.service || '').trim(),
      location: (row.location || '').trim(),
      enquiry: (row.enquiry || '').trim(),
      amount: Math.max(0, Math.round(Number(row.amount) || 0)),
      paid: Math.max(0, Math.round(Number(row.paid) || 0)),
      status: row.status || 'pending'
    };
    var ins = await sb.from('bookings').insert(payload);
    if (ins.error) { alert('Not saved: ' + ins.error.message); return; }
    closeDialog();
    await load(false);
    await syncDates(datesBetween(payload.event_date, payload.end_date));
    render();
  }

  function shiftBooking(id, patch, oldStart, oldEnd) {
    if (!confirm('Move this booking to ' + patch.start_date + ' to ' + patch.end_date + '?')) return;
    sb.from('bookings').update(patch).eq('id', id).then(async function (r) {
      if (r.error) { alert('Not saved: ' + r.error.message); return; }
      await load();
      var dates = Array.from(new Set(datesBetween(oldStart, oldEnd).concat(datesBetween(patch.start_date, patch.end_date))));
      await syncDates(dates);
      render();
    });
  }

  /* ---------- Events ---------- */

  function bind() {
    var root = byId('wdc');

    root.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('button') : null;
      if (!t) return;
      var d = t.dataset;
      if (d.view) { view = d.view; render(); return; }
      if (d.act === 'today') { anchor = today; render(); return; }
      if (d.act === 'prev' || d.act === 'next') {
        var dir = d.act === 'next' ? 1 : -1;
        var from = span()[0], n = span()[1];
        anchor = view === 'month' ? (dir > 0 ? from + n : from - 1) : anchor + dir * n;
        render();
        return;
      }
      if (d.act === 'add') { showForm(false); return; }
      if (d.act === 'block') { showForm(true, { a: d.a, b: d.b }); return; }
      if (d.act === 'resource') { showResourceForm(); return; }
      if (d.act === 'close') { closeDialog(); return; }
      if (d.act === 'set-status') { saveStatus(d.id, d.status); return; }
      if (d.act === 'unblock') {
        if (!confirm('Free these dates?')) return;
        var dates = datesBetween(d.a, d.b);
        sb.from('vendor_busy_dates').delete().eq('vendor_slug', vendor.slug).eq('source', 'manual').in('busy_date', dates).then(async function (r) {
          if (r.error) { alert('Could not free the dates: ' + r.error.message); return; }
          closeDialog();
          await load();
        });
        return;
      }
    });

    root.addEventListener('submit', function (e) {
      e.preventDefault();
      submitForm(e.target);
    });

    root.addEventListener('change', function (e) {
      if (e.target === $('#filter')) render();
    });
    $('#q').addEventListener('input', render);

    /* Drag a free range to book it, drag a booking to move it, drag its right edge to extend it. */
    var dayAt = function (row, cx) {
      var r = row.getBoundingClientRect(), rng = span();
      return rng[0] + Math.max(0, Math.min(rng[1] - 1, Math.floor((cx - r.left) / r.width * rng[1])));
    };

    root.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      if (e.target.closest && e.target.closest('dialog')) return;
      var row = e.target.closest ? e.target.closest('.days[data-res]') : null;
      if (!row) return;
      var bar = e.target.closest('.bar');
      var grip = e.target.closest('.grip');
      var kind = bar ? bar.dataset.kind : '';
      var item = kind === 'bookings' ? BK.filter(function (v) { return String(v.id) === bar.dataset.id; })[0] : null;
      if (bar && !item) {
        /* Blocked bar: open details on click only. */
        e.preventDefault();
        showDetails('blocks', bar.dataset.id);
        return;
      }
      var locked = item && ['cancelled', 'completed'].includes(item.status);
      var first = dayAt(row, e.clientX);
      var ghost = document.createElement('div');
      ghost.className = 'ghost';
      var moved = false, next = null;

      var move = function (ev) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6 && !moved) return;
        moved = true;
        if (locked || (!bar && e.pointerType === 'touch')) return;
        var over = document.elementFromPoint(ev.clientX, ev.clientY);
        over = over && over.closest ? over.closest('#wdc .days[data-res]') : null;
        var target = item && !grip ? over : row;
        if (!target) return;
        var day = dayAt(target, ev.clientX), rng = span(), from = rng[0], n = rng[1];
        var a, b;
        if (!item) { a = Math.min(first, day); b = Math.max(first, day); }
        else if (grip) { a = num(item.start_date); b = Math.max(a, day); }
        else { a = num(item.start_date) + day - first; b = num(item.end_date) + day - first; }
        next = { resource_id: Number(target.dataset.res), start_date: iso(a), end_date: iso(b) };
        var s = Math.max(a, from), w = Math.min(b, from + n - 1) - s + 1;
        ghost.style.left = (s - from) / n * 100 + '%';
        ghost.style.width = (w / n) * 100 + '%';
        target.append(ghost);
      };
      var stop = function () {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', stop);
        ghost.remove();
      };
      var up = function () {
        stop();
        if (!moved) {
          if (item) showDetails('bookings', item.id);
          else showForm(false, { res: row.dataset.res, a: iso(first), b: iso(first) });
          return;
        }
        if (!next) return;
        if (!item) {
          if (clashes(next.resource_id, next.start_date, next.end_date)) { alert('Those dates are already taken.'); return; }
          showForm(false, { res: next.resource_id, a: next.start_date, b: next.end_date });
          return;
        }
        if (next.resource_id === Number(targetOf(item)) && next.start_date === item.start_date && next.end_date === item.end_date) return;
        if (clashes(next.resource_id, next.start_date, next.end_date, item.id)) { alert('Cannot move: those dates are already taken.'); return; }
        shiftBooking(item.id, { resource_id: next.resource_id, event_date: next.start_date, end_date: next.end_date }, item.start_date, item.end_date);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      addEventListener('pointercancel', stop);
    });

    $('#legend').innerHTML = STATUS.map(function (s) {
      return '<span class="key wd-' + s + '"><i></i>' + s.charAt(0).toUpperCase() + s.slice(1) + '</span>';
    }).join('');
    $('#filter').innerHTML = '<option value="">Filter: all</option>' + STATUS.map(function (s) {
      return '<option value="' + s + '">' + s + '</option>';
    }).join('');

    render();
    ready = true;
  }

  /* ---------- Start ---------- */

  async function boot(u) {
    user = u;
    var pr = await sb.from('profiles').select('role').eq('id', u.id).maybeSingle();
    if (pr.error) { gate('Could not read your profile. Run supabase/upgrade-2.sql and upgrade-3.sql in Supabase.', 'Vendor login', '../login/?mode=vendor-login&next=/calendar/'); return; }
    var role = pr.data && pr.data.role;
    if (role !== 'vendor' && role !== 'admin') {
      gate('This is a guest account. Log in with a vendor account to open the booking calendar.', 'Vendor login', '../login/?mode=vendor-login&next=/calendar/');
      return;
    }
    var vr = await sb.from('vendors').select('slug,name,category,city').eq('owner_id', u.id).limit(1);
    if (vr.error || !vr.data || !vr.data.length) {
      gate('No business profile is linked to this account yet. Log in with Vendor Login to finish the setup.', 'Vendor login', '../login/?mode=vendor-login&next=/calendar/');
      return;
    }
    vendor = vr.data[0];
    byId('calGate').hidden = true;
    byId('calApp').hidden = false;
    bind();
    await load();

    var menuBtn = byId('menuBtn'), mainNav = byId('mainNav');
    if (menuBtn && mainNav) menuBtn.addEventListener('click', function () {
      var open = mainNav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  if (!sb) {
    gate('Login is not set up. Check js/supabase-config.js.');
    return;
  }

  sb.auth.getSession().then(function (res) {
    var u = res && res.data && res.data.session && res.data.session.user;
    if (!u) { gate('Log in with your vendor account to open your booking calendar.', 'Vendor login', '../login/?mode=vendor-login&next=/calendar/'); return; }
    boot(u);
  });
})();
