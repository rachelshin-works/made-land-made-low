const sidebar = document.querySelector('#sidebar');
const chart = sidebar.querySelector('.timeline');
function fitSidebar() {
  sidebar.style.setProperty('--mobile-title-scale', Math.min(1, (sidebar.clientWidth - 20) / 443.554));
  const available = sidebar.clientHeight - (chart.getBoundingClientRect().top - sidebar.getBoundingClientRect().top) - (innerWidth <= 700 ? 18 : 20);
  chart.style.setProperty('--timeline-scale', Math.max(0, available / 755));
}
new ResizeObserver(fitSidebar).observe(sidebar);
new ResizeObserver(fitSidebar).observe(sidebar.querySelector('p'));
document.fonts.ready.then(fitSidebar);
fitSidebar();
