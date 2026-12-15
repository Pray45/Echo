/**
 * Normalize layout so it appears similar across Windows display scaling (e.g. 125%, 150%).
 * Adjusts the root rem size inversely to devicePixelRatio.
 */
function applyDprNormalization() {
  if (document.documentElement.hasAttribute('data-fixed-scale-off')) return;
  const dpr = window.devicePixelRatio || 1;
  if (dpr > 1.02) {
    const base = 16 / dpr;
    document.documentElement.style.fontSize = `${base}px`;
    document.documentElement.dataset.dprNormalized = 'true';
  } else {
    document.documentElement.style.fontSize = '';
    delete document.documentElement.dataset.dprNormalized;
  }
}

window.addEventListener('resize', applyDprNormalization);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', applyDprNormalization);
}
applyDprNormalization();
