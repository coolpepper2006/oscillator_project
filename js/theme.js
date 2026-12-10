(function () {
  function isDark() {
    return document.documentElement.classList.contains('dark');
  }

  function applyTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    if (document.body) document.body.classList.toggle('dark', dark);

    var icon = document.getElementById('themeIcon');
    var button = document.getElementById('themeToggle');
    if (icon) icon.textContent = dark ? '☀' : '☾';
    if (button) {
      button.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
      button.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }

    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', dark ? '#0d1311' : '#14201c');
  }

  var dark = false;
  try {
    dark = localStorage.getItem('physlab-theme') === 'dark';
  } catch (e) {}
  applyTheme(dark);

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(isDark());

    var button = document.getElementById('themeToggle');
    if (!button) return;

    button.addEventListener('click', function () {
      var nextDark = !isDark();
      applyTheme(nextDark);
      try {
        localStorage.setItem('physlab-theme', nextDark ? 'dark' : 'light');
      } catch (e) {}
      window.dispatchEvent(new CustomEvent('themechange', {
        detail: { dark: nextDark }
      }));
    });
  });
})();
