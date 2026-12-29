/* Coming Soon page: menu toggle, notify form validation and the footer app link form. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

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

  /* ---------- Notify form (demo only, no email is sent) ---------- */
  var notifyForm = $('notifyForm');
  var notifyMsg = $('notifyMsg');

  notifyForm.addEventListener('submit', function (e) {
    e.preventDefault();
    notifyMsg.classList.remove('error');
    var name = $('csName').value.trim();
    var email = $('csEmail').value.trim();
    var category = $('csCategory').value;

    if (name.length < 2) {
      notifyMsg.textContent = 'Please enter your full name.';
      notifyMsg.classList.add('error');
      $('csName').focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      notifyMsg.textContent = 'Please enter a valid email address.';
      notifyMsg.classList.add('error');
      $('csEmail').focus();
      return;
    }
    if (!category) {
      notifyMsg.textContent = 'Please select a category of interest.';
      notifyMsg.classList.add('error');
      $('csCategory').focus();
      return;
    }

    notifyMsg.textContent = 'Thank you, ' + name + '. We will email you when ' + category + ' opens.';
    notifyForm.reset();
  });

  /* ---------- Footer app link form (demo only, no SMS is sent) ---------- */
  var appForm = $('appForm');
  var appMsg = $('appMsg');

  appForm.addEventListener('submit', function (e) {
    e.preventDefault();
    appMsg.classList.remove('error');
    var phone = $('phone').value.trim();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      appMsg.textContent = 'Enter a 10 digit mobile number that starts with 6 to 9.';
      appMsg.classList.add('error');
      $('phone').focus();
      return;
    }
    appMsg.textContent = 'Demo only: no app link SMS was sent.';
    appForm.reset();
  });
})();
