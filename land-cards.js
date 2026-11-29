const timeline = document.querySelector('main');
const bands = [...timeline.querySelectorAll('[data-land]')];
const details = [...timeline.querySelectorAll('[data-detail]')];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
// Label coordinates and selected-band ranges from the corresponding Figma frames.
const yearLayouts = {
  pond: {top:157, height:778, labels:[['18C',157],['1811',924]]},
  five: {top:183, height:778, labels:[['1811',175],['1857',926]]},
  chinatown: {top:206, height:778, labels:[['1857',175],['2026',962]]},
  res1855: {top:326, height:634, labels:[['1838',319],['1855',947]]},
  res1897: {top:350, height:634, labels:[['1855',344],['1897',968]]},
  prison1838: {top:326, height:562, labels:[['1838',319],['1902',873]]},
  prison1902: {top:350, height:562, labels:[['1902',347],['1941',898]]},
  prison1941: {top:374, height:562, labels:[['1941',374],['2023',927]]},
  prison1983: {top:398, height:562, labels:[['1990',399],['2023',947]]},
  prisonNew: {top:422, height:562, labels:[['2024-',433]]},
  people17: {top:157, height:706, labels:[['-17C',157]]},
  people1820: {top:182, height:705, labels:[['1820',182],['1840',878]]},
  people1850: {top:205, height:708, labels:[['1855',209],['1880',899]]},
  people1880: {top:229, height:705, labels:[['1880',228],['1910',919]]},
  people1965: {top:253, height:731, labels:[['1965-',263]]},
  people21: {top:277, height:707, labels:[]},
};
const years = timeline.querySelector('.years');
const overviewYears = years.innerHTML;
function updateYears() {
  const key = timeline.dataset.expanded;
  if (years.dataset.tab === (key || '')) return;
  years.dataset.tab = key || '';
  years.classList.toggle('selected-years', !!key);
  if (!key) { years.innerHTML = overviewYears; return; }
  years.replaceChildren(...(yearLayouts[key]?.labels || []).map(([label]) => {
    const item = document.createElement('li');
    item.textContent = label;
    return item;
  }));
}
function positionYears() {
  updateYears();
  const key = timeline.dataset.expanded;
  const layout = yearLayouts[key];
  if (!layout) return;
  const rect = bands.find(band => band.dataset.land === key).getBoundingClientRect();
  const frame = timeline.getBoundingClientRect();
  const scale = frame.height / timeline.offsetHeight;
  [...years.children].forEach((item, index) => {
    const fraction = (layout.labels[index][1] - layout.top) / layout.height;
    const top = innerWidth > 700
      ? (layout.labels[index][1] - 102) * timeline.offsetHeight / 882
      : (rect.top - frame.top + rect.height * fraction) / scale;
    item.style.top = `${innerWidth > 700 ? top : Math.max(0, Math.min(timeline.offsetHeight - item.offsetHeight, top))}px`;
  });
}
const closeButtons = new Map();
for (const band of bands) {
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'timeline-tab-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Close tab');
  close.hidden = true;
  close.addEventListener('click', () => {
    selectLand('');
    band.focus({preventScroll: true});
  });
  document.body.append(close);
  closeButtons.set(band.dataset.land, close);
}
function positionCloseButton() {
  for (const [key, close] of closeButtons) {
    close.hidden = key !== timeline.dataset.expanded;
    if (close.hidden) continue;
    const band = bands.find(button => button.dataset.land === key);
    const rect = band.getBoundingClientRect();
    close.style.top = `${rect.top + 3}px`;
    close.style.left = `${rect.right - (innerWidth <= 700 ? 29 : 35)}px`;
    close.style.color = getComputedStyle(band).color;
  }
}
window.addEventListener('scroll', positionCloseButton, {passive: true});
window.addEventListener('resize', positionCloseButton);

function selectLand(key) {
  const scrollPosition = {left: window.scrollX, top: window.scrollY};
  const keepPagePosition = () => window.scrollTo({...scrollPosition, behavior: 'instant'});
  const update = () => {
    timeline.dataset.expanded = key;
    timeline.dataset.column = bands.find(button => button.dataset.land === key)?.dataset.column || '';
    for (const button of bands) {
      button.setAttribute('aria-expanded', String(button.dataset.land === key));
      if (button.dataset.title !== undefined) {
        button.textContent = button.dataset.land === key
          ? button.dataset.title : button.dataset.collapsedLabel;
      }
      button.style.viewTransitionName = `tab-${button.dataset.land}`;
    }
    for (const detail of details) {
      detail.hidden = detail.dataset.detail !== key;
      if (!detail.hidden) detail.scrollTop = 0;
    }
    sizeActiveText();
    positionCloseButton();
    keepPagePosition();
    requestAnimationFrame(() => { sizeActiveText(); keepPagePosition(); });
  };

  if (document.startViewTransition && !reduceMotion.matches) {
    document.startViewTransition(update);
  } else {
    update();
  }
}

for (const button of bands) {
  button.addEventListener('click', () => {
    selectLand(timeline.dataset.expanded === button.dataset.land ? '' : button.dataset.land);
  });
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && timeline.dataset.expanded) selectLand('');
});

import './timeline-content.js?v=nov24';
import './timeline-charts.js?v=compact-ward';

function sizeActiveText() {
  positionCloseButton();
  positionYears();
  const button = bands.find(button => button.getAttribute('aria-expanded') === 'true');
  if (!button) return;
  const detail = details.find(detail => detail.dataset.detail === button.dataset.land);
  if (!detail) return;
  const containerRect = detail.offsetParent.getBoundingClientRect();
  const buttonRect = button.getBoundingClientRect();
  const titleRange = document.createRange();
  titleRange.selectNodeContents(button);
  const titleRect = titleRange.getBoundingClientRect();
  const scale = innerWidth <= 700 ? timeline.getBoundingClientRect().width / timeline.offsetWidth : 1;
  const top = (titleRect.bottom - containerRect.top) / scale + 10;
  const height = Math.max(0, (buttonRect.bottom - containerRect.top) / scale - top - 16);
  detail.style.top = `${top}px`;
  detail.style.height = `${height}px`;
}
new ResizeObserver(sizeActiveText).observe(timeline);
window.addEventListener('resize', sizeActiveText);
document.fonts.ready.then(sizeActiveText);
