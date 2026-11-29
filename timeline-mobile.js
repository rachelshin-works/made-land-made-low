function fitMobileTimeline() {
  document.documentElement.style.setProperty('--mobile-scale', Math.min(1, innerWidth / 700));
  document.documentElement.style.setProperty('--mobile-unit', Math.max(0, (innerHeight - 124) / 827));
}
fitMobileTimeline();
window.addEventListener('resize', fitMobileTimeline);

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.band').forEach(band => {
    band.style.setProperty('--mobile-weight', parseFloat(band.style.getPropertyValue('--height')) || 1);
  });
});
