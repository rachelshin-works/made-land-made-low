const motion = matchMedia('(prefers-reduced-motion: reduce)');
const direction = document.documentElement.dataset.page === 'map' ? 'forward' : 'back';
const transitionKey = 'made-land-page-transition';

try {
  const destination = sessionStorage.getItem(transitionKey);
  sessionStorage.removeItem(transitionKey);
  if (!motion.matches && destination === location.pathname) {
    document.documentElement.dataset.entering = direction;
  }
} catch {
  // Navigation also works when browser storage is unavailable.
}

let leaving = false;
window.addEventListener('pageshow', () => {
  leaving = false;
  delete document.documentElement.dataset.leaving;
});

document.addEventListener('click', async event => {
  const link = event.target.closest('a[data-page-link]');
  if (!link || event.defaultPrevented || motion.matches || event.button !== 0
    || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  if (leaving) return;
  leaving = true;

  try {
    sessionStorage.setItem(transitionKey, new URL(link.href).pathname);
  } catch {
    // The outgoing animation can still run.
  }

  document.documentElement.dataset.leaving = direction;
  await Promise.allSettled(document.body.getAnimations().map(animation => animation.finished));
  location.assign(link.href);
});
