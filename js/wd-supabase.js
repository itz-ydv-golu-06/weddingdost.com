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

  async function loadData() {
    if (!sb) return;
    var jobs = [];
    if (window.WD_VENDORS) jobs.push(sb.from('vendors').select('*').eq('is_active', true).order('sort').then(function (r) {
      if (!r.error && r.data.length) window.WD_VENDORS = r.data;
    }));
    if (window.WD_VENUES) jobs.push(sb.from('venues').select('data').eq('is_active', true).order('sort').then(function (r) {
      if (!r.error && r.data.length) window.WD_VENUES = r.data.map(function (row) { return row.data; });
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
