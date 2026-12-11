// Applique theme.js au site : textes [data-theme="clé"] et couleurs.
(function () {
  const T = window.THEME;
  const root = document.documentElement.style;
  root.setProperty('--accent', T.colors.secondary);
  root.setProperty('--primary', T.colors.primary);
  root.setProperty('--bg', T.colors.dark);
  document.querySelectorAll('[data-theme]').forEach((el) => { el.textContent = T[el.dataset.theme] || ''; });
  document.title = `${T.contestName} · ${T.company}`;
})();
