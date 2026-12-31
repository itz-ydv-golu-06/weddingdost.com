/* Empty-state block with a custom message field that sends directly to the WeddingDost admin. */
(function () {
  'use strict';

  var ROOT = '../';
  try {
    var src = (document.currentScript && document.currentScript.src) || '';
    if (src) ROOT = new URL('../', src).href;
  } catch (e) { /* keep relative */ }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function loginUrl() {
    return ROOT + 'login/?next=' + encodeURIComponent(location.pathname + location.search);
  }

  function render(box, opts) {
    opts = opts || {};
    var title = opts.title || "Sorry, currently we don't have any of this type of vendor.";
    var line = opts.line || 'Do you know someone? Tell them to join us :)';
    box.innerHTML =
      '<div class="wd-empty-card">' +
        '<h3>' + escapeHtml(title) + '</h3>' +
        '<p>' + escapeHtml(line) + '</p>' +
        '<p class="wd-empty-join"><a href="' + ROOT + 'login/?mode=vendor-signup">Tell a vendor to join us</a></p>' +
        '<form class="wd-admin-msg-form" novalidate>' +
          '<label for="' + (opts.id || 'wdAdminMsgInput') + '">Or send your requirement to our team</label>' +
          '<textarea id="' + (opts.id || 'wdAdminMsgInput') + '" rows="3" maxlength="2000" placeholder="Tell us what you need, your city, guest count and date."></textarea>' +
          '<button class="btn btn-maroon" type="submit">Message admin</button>' +
          '<p class="form-msg" role="status"></p>' +
        '</form>' +
      '</div>';
    box.hidden = false;
    var form = box.querySelector('form');
    var input = box.querySelector('textarea');
    var btn = box.querySelector('button[type="submit"]');
    var msg = box.querySelector('.form-msg');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      msg.classList.remove('error');
      var text = input.value.trim();
      if (text.length < 2) { msg.textContent = 'Write a short message first.'; msg.classList.add('error'); return; }
      var sb = window.WD_SB;
      if (!sb) { msg.textContent = 'Messages are not set up yet.'; msg.classList.add('error'); return; }
      var session = (await sb.auth.getSession()).data.session;
      if (!session) {
        msg.innerHTML = 'Please <a href="' + loginUrl() + '">log in</a> to message our team.';
        return;
      }
      btn.disabled = true;
      msg.textContent = 'Sending\u2026';
      var full = text;
      if (opts.context) full = '[' + opts.context + '] ' + text;
      var res = await sb.from('conversations').select('id').eq('user_id', session.user.id).eq('vendor_slug', 'admin').maybeSingle();
      if (res.error) { btn.disabled = false; msg.textContent = 'Could not send. Try again.'; msg.classList.add('error'); return; }
      var convId = res.data ? res.data.id : null;
      if (!convId) {
        var cr = await sb.from('conversations').insert({ user_id: session.user.id, vendor_slug: 'admin', vendor_name: 'WeddingDost Team' }).select('id').single();
        if (cr.error) { btn.disabled = false; msg.textContent = 'Could not send. Try again.'; msg.classList.add('error'); return; }
        convId = cr.data.id;
      }
      var mr = await sb.from('messages').insert({ conversation_id: convId, sender: 'guest', body: full });
      btn.disabled = false;
      if (mr.error) { msg.textContent = 'Could not send. Try again.'; msg.classList.add('error'); return; }
      await sb.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', convId);
      input.value = '';
      msg.innerHTML = 'Sent. Our team will reply in your <a href="' + ROOT + 'chat/">chat</a>.';
    });
  }

  window.WD_ADMIN_MSG = { render: render, hide: function (box) { if (box) { box.hidden = true; box.innerHTML = ''; } } };
})();
