(function () {
  try {
    var s = JSON.parse(localStorage.getItem('met.settings') || '{}');
    if (s.theme === 'light' || s.theme === 'dark') document.documentElement.setAttribute('data-theme', s.theme);
  } catch (e) {}
})();
