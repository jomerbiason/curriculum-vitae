/* pixel-upgrade.js — load in <head>, before your inline scripts. */

/* BUG FIX: page flashed day colors first, then switched to night. Set the theme before first paint. */
(function () {
  try {
    var t = localStorage.getItem('jomer-theme');
    if (!t) { var h = new Date().getHours(); t = (h >= 6 && h < 18) ? 'day' : 'night'; }
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
})();

document.addEventListener('DOMContentLoaded', function () {
  /* BUG FIX: nav highlight never fired for tall sections (Experience, Skills) on phones.
     Highlight whichever section is crossing the upper third of the screen instead. */
  var nav = document.getElementById('main-nav');
  var links = [].slice.call(document.querySelectorAll('#main-nav a'));
  var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });

  function mark() {
    var line = window.innerHeight * 0.35, cur = null;
    secs.forEach(function (s) { if (s && s.getBoundingClientRect().top <= line) cur = s; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = secs[secs.length - 1];
    links.forEach(function (a) {
      a.classList.toggle('active', !!cur && a.getAttribute('href') === '#' + cur.id);
    });
    var act = nav && nav.querySelector('a.active');
    if (act && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = act.offsetLeft - 40;
  }
  window.addEventListener('scroll', mark, { passive: true });
  window.addEventListener('resize', mark);
  mark();

  /* BUG FIX: skill bars printed empty if you hadn't scrolled to them */
  window.addEventListener('beforeprint', function () {
    document.querySelectorAll('.skill-bar-fill').forEach(function (f) {
      f.style.width = (f.getAttribute('data-pct') || 0) + '%';
    });
  });
});
