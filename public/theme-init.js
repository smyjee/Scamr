// Applies a saved theme before first paint, to avoid a flash. Loaded as an
// external file because the CSP allows no inline scripts.
(function () {
  try {
    var t = localStorage.getItem('scamr-theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch {
    /* storage blocked: follow the system setting */
  }
})();
