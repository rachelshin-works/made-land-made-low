import { numberFigures } from './timeline-figures.js';

const chartGroups = {
  res1855: ['10_building_treemap_1857'],
  res1897: ['11_building_treemap_1894'],
  people1850: ['02_birthplace_ward6_vs_manhattan'],
  people1880: ['03_chinese_by_ward_1880', '04a_foreign_born_share_manhattan'],
  people21: ['09_population_comparison'],
};
const chartSources = {
  '10_building_treemap_1857': 'Mapped buildings_1857.geojson. Categories and labels from the atlas data. Rectangle areas represent summed building footprint area (m²), including footprints with no color recorded. Hatches match the main map.',
  '11_building_treemap_1894': 'Mapped buildings_1894.geojson. Categories and labels from the atlas data. Rectangle areas represent summed building footprint area (m²), including footprints with no color recorded. Hatches match the main map.',
  '09_population_comparison': 'Former Sixth Ward: 1855 New York State census; 1880 and 1910 IPUMS full count; 2020 census tracts area-weighted to the 1853–1895 ward boundary. Manhattan: supplied population series (1855, 1880, 1910, 2020). 1880 and 1910 exclude Bronx areas then in New York County. Index = population / 1855 population × 100, calculated separately for each series on a shared scale. Percent changes remain between consecutive observation years. 1855 Manhattan population: 629,904.',
  '01_density_by_ward': '1855 New York State census and 1880 IPUMS full count. Population density derived from wards_1855_statecensus.gpkg and wards_1880_ipums.gpkg.',
  '02_birthplace_ward6_vs_manhattan': 'Ward 6, 1850s: 1855 New York State census. Manhattan, 1850s: 1850 IPUMS. 1880 birthplace shares from the supplied chart data.',
  '03_chinese_by_ward_1880': 'IPUMS 1880 full-count census, RACE = 4, Manhattan wards 1–22.',
  '05_chinese_by_area_1910': 'study_area_1910.csv, chinese_race. Study area: 2,247 (Ward 6 portions: 2,232; Ward 14 portions: 15). New York County (Manhattan + Bronx): 3,549. Study area share: 63.3%; remainder: 36.7%.',
  '04a_foreign_born_share_manhattan': 'manhattan_baseline_by_year.csv. Ireland-, Germany- and Italy-born shares, 1850, 1880, 1910 and 1950.',
  '07_ward6_population_change': '1855 New York State census. 1880 and 1910 IPUMS full count. 2020 census tracts area-weighted to the 1853–1895 Sixth Ward boundary.',
  '08_manhattan_population_change': 'Supplied Manhattan population series, 1850–2020. 1855: New York State census. 1880 and 1910 exclude Bronx areas then in New York County. The source file does not specify citations for the other years.',
};

function fitBoxedLegend(svg, textSelector, boxSelector, right, top, scale) {
  const labels = [...svg.querySelectorAll(textSelector)];
  const boxes = [...svg.querySelectorAll(boxSelector)];
  const padding = 5 / scale, gap = 10 / scale;
  const widths = labels.map(label => label.getBBox().width + padding * 2);
  let x = right - widths.reduce((sum, width) => sum + width, 0) - gap * (labels.length - 1);
  labels.forEach((label, i) => {
    const height = label.getBBox().height + 4 / scale;
    boxes[i].setAttribute('x', x); boxes[i].setAttribute('y', top);
    boxes[i].setAttribute('width', widths[i]); boxes[i].setAttribute('height', height);
    label.setAttribute('x', x + widths[i] / 2); label.setAttribute('y', top + height / 2);
    x += widths[i] + gap;
  });
}

function alignSources(detail) {
  if (!detail || detail.hidden) return;
  let previousBottom = 0;
  const top = detail.getBoundingClientRect().top;
  const entries = [];
  for (const root of detail.querySelectorAll('.timeline-chart, .document-images')) {
    const notes = root.dataset.chart
      ? [detail.querySelector(`[data-chart-source="${root.dataset.chart}"]`)]
      : [...detail.querySelectorAll(`[data-image-source="${root.dataset.imageGroup}"]`)];
    for (const note of notes) if (note) entries.push({root, note});
  }
  entries.sort((a, b) => a.root.getBoundingClientRect().top - b.root.getBoundingClientRect().top);
  for (const {root, note} of entries) {
    const position = Math.max(root.getBoundingClientRect().top - top + detail.scrollTop, previousBottom);
    note.style.top = position + 'px';
    previousBottom = position + note.offsetHeight + 12;
  }
}
document.addEventListener('timeline-images-layout', () => requestAnimationFrame(() => {
  for (const detail of document.querySelectorAll('.land-detail:not([hidden])')) alignSources(detail);
}));
function normalizeChartType(root) {
  const svg = root.querySelector('svg');
  if (!svg || !svg.viewBox.baseVal.width) return;
  const scale = svg.getScreenCTM()?.a || svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
  if (!scale) return;
  const figureLabel = root.querySelector('.document-image-caption');
  const pixels = figureLabel ? parseFloat(getComputedStyle(figureLabel).fontSize) : (innerWidth <= 700 ? 10 : 16);
  const caption = root.querySelector('.chart-title');
  if (caption) caption.style.fontSize = `${pixels}px`;
  for (const text of svg.querySelectorAll('text')) {
    text.style.fontFamily = 'Arial, sans-serif';
    text.style.fontWeight = '700';
    text.style.letterSpacing = '-.03em';
    text.style.fontSize = `${pixels / scale}px`;
  }
  for (const label of root.querySelectorAll('.treemap-cell-label')) label.style.fontSize = `${pixels / scale}px`;
  const smallCategories = root.querySelector('.treemap-small-categories');
  if (smallCategories) smallCategories.style.fontSize = `${pixels}px`;
  for (const pattern of svg.querySelectorAll('.atlas-hatch-pattern')) {
    const size = 8 / scale;
    pattern.setAttribute('width', size); pattern.setAttribute('height', size);
    const image = pattern.querySelector('image');
    image.setAttribute('width', size); image.setAttribute('height', size);
  }
  if (root.dataset.chart === '09_population_comparison') {
    const labels = [...svg.querySelectorAll('.population-legend')];
    const boxes = [...svg.querySelectorAll('.population-legend-box')];
    const padding = 5 / scale, gap = 10 / scale;
    const widths = labels.map(label => label.getBBox().width + padding * 2);
    let x = 960 - widths.reduce((sum, width) => sum + width, 0) - gap;
    labels.forEach((label, i) => {
      const height = label.getBBox().height + 4 / scale;
      boxes[i].setAttribute('x', x); boxes[i].setAttribute('width', widths[i]);
      boxes[i].setAttribute('height', height);
      label.setAttribute('x', x + widths[i] / 2); label.setAttribute('y', height / 2);
      x += widths[i] + gap;
    });
    // Clear only population value labels from the rules; change-rate labels keep their positions.
    let mask = svg.querySelector('#population-value-clearance');
    if (!mask) {
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      mask = document.createElementNS('http://www.w3.org/2000/svg', 'mask');
      mask.id = 'population-value-clearance';
      mask.setAttribute('maskUnits', 'userSpaceOnUse');
      mask.setAttribute('x', 0); mask.setAttribute('y', 0);
      mask.setAttribute('width', 1000); mask.setAttribute('height', svg.viewBox.baseVal.height);
      defs.append(mask); svg.prepend(defs);
    }
    mask.replaceChildren();
    const background = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    background.setAttribute('width', 1000); background.setAttribute('height', svg.viewBox.baseVal.height);
    background.setAttribute('fill', '#fff'); mask.append(background);
    for (const label of svg.querySelectorAll('text.label')) {
      const bounds = label.getBBox(), clearance = 4 / scale;
      const cutout = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      cutout.setAttribute('x', bounds.x - clearance); cutout.setAttribute('y', bounds.y - clearance);
      cutout.setAttribute('width', bounds.width + clearance * 2);
      cutout.setAttribute('height', bounds.height + clearance * 2);
      cutout.setAttribute('fill', '#000'); mask.append(cutout);
    }
    for (const rule of svg.querySelectorAll('.population-rule')) rule.setAttribute('mask', 'url(#population-value-clearance)');
  }
  if (root.dataset.chart === '02_birthplace_ward6_vs_manhattan') {
    fitBoxedLegend(svg, '.legend-name', '.birthplace-legend-box', 660, 0, scale);
  }
  if (root.dataset.chart === '03_chinese_by_ward_1880' && innerWidth <= 700) {
    svg.setAttribute('viewBox', '0 80 660 270');
  }
  if (root.dataset.chart === '04a_foreign_born_share_manhattan') {
    const desktop = innerWidth > 700;
    const unit = 884 / svg.clientWidth;
    const viewHeight = desktop ? svg.clientHeight * unit : 316;
    svg.setAttribute('viewBox', `61 0 884 ${viewHeight}`);
    const baseline = desktop ? viewHeight - 45 * 884 / 660 : 270.5;
    const plotHeight = desktop ? Math.max(40, baseline - 65 * unit) : 188.943;
    const factor = Math.min(1, plotHeight / 188.943);
    for (const image of svg.querySelectorAll('.population-figure')) {
      image.dataset.originalHeight ||= image.getAttribute('height');
      image.dataset.originalWidth ||= image.getAttribute('width');
      image.dataset.originalCenter ||= String(+image.getAttribute('x') + +image.getAttribute('width') / 2);
      const height = +image.dataset.originalHeight * factor;
      // Preserve horizontal spacing and proportions while filling the available plot height.
      const width = +image.dataset.originalWidth * Math.min(factor, 1);
      image.setAttribute('height', height);
      image.setAttribute('width', width);
      image.setAttribute('y', baseline - height);
      image.setAttribute('x', +image.dataset.originalCenter - width / 2);
      image.setAttribute('preserveAspectRatio', 'xMidYMax meet');
    }
    const images = [...svg.querySelectorAll('.population-figure')];
    [...svg.querySelectorAll('text.label')].forEach((label, i) => label.setAttribute('y', +images[i].getAttribute('y') - 12));
    for (const line of svg.querySelectorAll('line')) {
      if (line.getAttribute('x1') === line.getAttribute('x2')) {
        line.setAttribute('y1', 42 * unit);
        line.setAttribute('y2', desktop ? viewHeight - 4 : 312);
      } else { line.setAttribute('y1', baseline); line.setAttribute('y2', baseline); }
    }
    for (const label of svg.querySelectorAll('.year-name')) label.setAttribute('y', desktop ? baseline + 26 * 884 / 660 : 302);
    const legendHeight = Math.max(...[...svg.querySelectorAll('.origin-name')].map(label => label.getBBox().height)) + 4 / scale;
    const tallest = Math.max(...images.map(image => +image.getAttribute('height')));
    fitBoxedLegend(svg, '.origin-name', '.legend-swatch', 945, Math.max(0, baseline - tallest - 30 * unit - legendHeight), scale);
  }
}
function fitWardComparison() {
  const panel = document.querySelector('[data-detail="people1880"]');
  if (panel.hidden) return;
  const chart = panel.querySelector('[data-chart="03_chinese_by_ward_1880"]');
  const paragraph = panel.querySelector('.synced-document-text > p, :scope > div > p');
  if (!chart || !paragraph) return;
  const svg = chart.querySelector('svg');
  if (innerWidth <= 700) {
    chart.style.removeProperty('height');
    if (svg) {
      svg.setAttribute('viewBox', '0 80 660 270');
      for (const mark of svg.querySelectorAll('[data-original-x]')) mark.setAttribute(mark.tagName === 'circle' ? 'cx' : 'x', mark.dataset.originalX);
      for (const circle of svg.querySelectorAll('circle[data-diameter]')) {
        const diameter = +circle.dataset.diameter;
        // Restore the original marks as well as the viewBox after leaving desktop layout.
        window.d3.select(circle).interrupt();
        circle.setAttribute('r', diameter / 2);
        circle.setAttribute('cy', 286 - diameter / 2);
      }
      for (const label of svg.querySelectorAll('[data-ward-value]')) {
        const circle = [...svg.querySelectorAll('circle')].find(mark => mark.__data__?.ward === +label.dataset.wardValue);
        label.setAttribute('y', circle ? +circle.getAttribute('cy') + 7 : 276);
      }
      for (const label of svg.querySelectorAll('.ward-name')) label.setAttribute('y', 323);
      [...svg.querySelectorAll('.ward-ellipsis')].forEach((label, i) => label.setAttribute('y', 250 + i * 13));
    }
    return;
  }
  chart.style.removeProperty('height');
  if (!svg) return;
  // Match the available height by relaying out the marks, keeping the full horizontal range.
  const caption = chart.querySelector('.chart-title');
  const available = Math.max(70, svg.clientHeight);
  const viewHeight = available * 660 / chart.clientWidth;
  const baseline = viewHeight - 45;
  const diameterScale = Math.min(1, Math.max(10, baseline - 10) / 176);
  svg.setAttribute('viewBox', `0 0 660 ${viewHeight}`);
  for (const circle of svg.querySelectorAll('circle[data-diameter]')) {
    const diameter = +circle.dataset.diameter * diameterScale;
    circle.setAttribute('r', diameter / 2);
    circle.setAttribute('cy', baseline - diameter / 2);
  }
  for (const label of svg.querySelectorAll('[data-ward-value]')) {
    const circle = [...svg.querySelectorAll('circle')].find(mark => mark.__data__?.ward === +label.dataset.wardValue);
    label.setAttribute('y', circle ? +circle.getAttribute('cy') + 7 : baseline - 10);
  }
  const valueLabels = [...svg.querySelectorAll('[data-ward-value]')];
  const circles = [...svg.querySelectorAll('circle')];
  const unit = 660 / chart.clientWidth;
  const slots = valueLabels.map(label => {
    const circle = circles.find(mark => mark.__data__?.ward === +label.dataset.wardValue);
    return {label, circle, width: Math.max(circle ? +circle.getAttribute('r') * 2 : 0, 34 * unit)};
  });
  const gaps = slots.slice(1).map((_, i) => (i >= 2 ? 22 : 10) * unit);
  const slotWidth = slots.reduce((sum, slot) => sum + slot.width, 0);
  const gapWidth = gaps.reduce((a,b)=>a+b,0);
  if (slotWidth + gapWidth > 660) {
    const fit = Math.max(0, (660 - slotWidth) / gapWidth);
    gaps.forEach((gap, i) => { gaps[i] = gap * fit; });
  }
  const totalWidth = slotWidth + gaps.reduce((a,b)=>a+b,0);
  let cursor = (660 - totalWidth) / 2;
  slots.forEach((slot, i) => {
    slot.center = cursor + slot.width / 2;
    slot.label.setAttribute('x', slot.center);
    if (slot.circle) slot.circle.setAttribute('cx', slot.center);
    const name = svg.querySelectorAll('.ward-name')[i];
    name.setAttribute('x', slot.center); name.setAttribute('y', baseline + 26);
    cursor += slot.width + (gaps[i] || 0);
  });
  [...svg.querySelectorAll('.ward-ellipsis')].forEach((label, i) => {
    label.setAttribute('x', (slots[i+2].center + slots[i+3].center) / 2);
    label.setAttribute('y', baseline - 17);
  });
}
function fitBirthplaceComparison() {
  const panel = document.querySelector('[data-detail="people1850"]');
  if (panel.hidden) return;
  const chart = panel.querySelector('[data-chart="02_birthplace_ward6_vs_manhattan"]');
  const paragraph = panel.querySelector('.synced-document-text > p, :scope > div > p');
  if (!chart || !paragraph) return;
  const svg = chart.querySelector('svg');
  const mobile = innerWidth <= 700;
  if (mobile) chart.style.removeProperty('height');
  else chart.style.height = paragraph.getBoundingClientRect().height + 'px';
  if (!svg || !chart.clientWidth) return;
  const captionHeight = chart.querySelector('.chart-title')?.offsetHeight || 23;
  const viewHeight = mobile ? 300 : Math.max(100, paragraph.getBoundingClientRect().height - captionHeight - 8) * 660 / chart.clientWidth;
  const baseline = viewHeight - 32;
  const top = 4;
  const y = value => baseline - value / 45 * (baseline - top);
  svg.setAttribute('viewBox', `0 0 660 ${viewHeight}`);
  for (const bar of svg.querySelectorAll('rect')) {
    if (bar.__data__?.v === undefined) continue;
    window.d3.select(bar).interrupt();
    bar.setAttribute('y', y(bar.__data__.v));
    bar.setAttribute('height', baseline - y(bar.__data__.v));
  }
  for (const label of svg.querySelectorAll('text.label')) {
    const value = label.__data__.v;
    label.setAttribute('y', value >= 10 ? (y(value) + baseline) / 2 : y(value) - 13);
  }
  for (const label of svg.querySelectorAll('.birthplace-name')) label.setAttribute('y', baseline + 23);
}
const birthplaceLayoutObserver = new ResizeObserver(fitBirthplaceComparison);
birthplaceLayoutObserver.observe(document.querySelector('[data-detail="people1850"] > div'));
window.addEventListener('resize', fitBirthplaceComparison);
const wardLayoutObserver = new ResizeObserver(fitWardComparison);
wardLayoutObserver.observe(document.querySelector('[data-detail="people1880"] > div'));
window.addEventListener('resize', fitWardComparison);
const sourceObserver = new ResizeObserver(entries => {
  for (const entry of entries) normalizeChartType(entry.target);
  const details = new Set(entries.map(entry => entry.target.closest('.land-detail')));
  for (const detail of details) if (!detail.hidden) alignSources(detail);
});
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const tooltip = document.createElement('div');
tooltip.className = 'chart-tooltip';
tooltip.hidden = true;
document.body.append(tooltip);

function animateChart(root, name) {
  const d3 = window.d3;
  const svg = d3.select(root).select('svg');
  const marks = svg.selectAll('rect').filter(function () { return this.__data__ !== undefined; });
  if (!reducedMotion.matches) {
    marks.each(function (_, index) {
      const mark = d3.select(this);
      if (name.startsWith('05_')) {
        const width = +mark.attr('width');
        mark.attr('width', 0).transition().delay(index * 18).duration(600).ease(d3.easeCubicOut).attr('width', width);
      } else {
        const y = +mark.attr('y');
        const height = +mark.attr('height');
        mark.attr('y', y + height).attr('height', 0).transition().delay(index * 12)
          .duration(600).ease(d3.easeCubicOut).attr('y', y).attr('height', height);
      }
    });
    svg.selectAll('circle.chart-bubble').each(function (_, index) {
      const mark = d3.select(this), radius = +mark.attr('r');
      mark.attr('r', 0).transition().delay(index * 70).duration(650).ease(d3.easeCubicOut).attr('r', radius);
    });
    svg.selectAll('image.population-figure').style('opacity', 0).attr('transform', 'translate(0,8)')
      .transition().delay((_, i) => i * 35).duration(600).ease(d3.easeCubicOut)
      .style('opacity', 1).attr('transform', 'translate(0,0)');
    svg.selectAll('text.label').style('opacity', 0).transition().delay(250).duration(500).style('opacity', 1)
      .tween('text', function () {
        const target = this.textContent;
        if (!/^[\d,.]+%?$/.test(target)) return () => {};
        const number = Number(target.replaceAll(',', '').replace('%', ''));
        const decimals = target.includes('.') ? target.replace('%', '').split('.')[1].length : 0;
        const format = d3.format(decimals ? `.${decimals}f` : ',.0f');
        const interpolate = d3.interpolateNumber(0, number);
        return time => { this.textContent = format(interpolate(time)) + (target.endsWith('%') ? '%' : ''); };
      });
    svg.selectAll('path').filter(function () {
      return this.__data__ !== undefined && this.getAttribute('fill') === 'none';
    }).each(function () {
      const length = this.getTotalLength();
      d3.select(this).attr('stroke-dasharray', length).attr('stroke-dashoffset', length)
        .transition().duration(850).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0)
        .on('end', function () { d3.select(this).attr('stroke-dasharray', null); });
    });
  }
  const interactive = svg.selectAll('rect,circle,image.population-figure').filter(function () { return this.__data__ !== undefined; });
  interactive.attr('tabindex', 0).attr('role', 'img').each(function (datum) {
    const title = this.querySelector('title')?.textContent;
    const value = typeof datum === 'number' ? datum : datum.value ?? datum.v ?? datum.pop;
    const label = title || [datum.ward ? 'Ward ' + datum.ward : datum.year ?? datum.k ?? '', value].filter(x => x !== undefined).join(' · ');
    this.setAttribute('aria-label', label);
    this.dataset.tooltip = label;
    this.querySelector('title')?.remove();
  });
  function show(event) {
    const rect = this.getBoundingClientRect();
    tooltip.textContent = this.dataset.tooltip;
    tooltip.hidden = false;
    const x = event.clientX || rect.left + rect.width / 2;
    const y = event.clientY || rect.top;
    tooltip.style.left = Math.max(8, Math.min(x + 12, innerWidth - tooltip.offsetWidth - 8)) + 'px';
    tooltip.style.top = Math.max(8, y - tooltip.offsetHeight - 10) + 'px';
    d3.select(this).style('filter', 'brightness(.65)').style('stroke', '#000').style('stroke-width', '1px');
  }
  function hide() {
    tooltip.hidden = true;
    d3.select(this).style('filter', null).style('stroke', null).style('stroke-width', null);
  }
  interactive.on('pointerenter', show).on('pointermove', show).on('focus', show)
    .on('pointerleave', hide).on('blur', hide);
}

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting || entry.target.dataset.loaded) continue;
    const root = entry.target;
    root.dataset.loaded = 'true';
    const generation = root.dataset.generation;
    import('./charts/' + root.dataset.chart + '.js?v=compact-ward').then(async module => {
      if (generation !== root.dataset.generation) return;
      await module.render(root, window.d3);
      if (generation !== root.dataset.generation) return;
      const svgTitle = root.querySelector('svg text.title');
      if (svgTitle) {
        const caption = document.createElement('figcaption');
        caption.className = 'chart-title';
        caption.textContent = svgTitle.textContent;
        svgTitle.remove();
        root.append(caption);
      }
      const chartCaption = root.querySelector('.chart-title') || root.appendChild(document.createElement('figcaption'));
      chartCaption.classList.add('chart-title');
      const figureLabel = document.createElement('span');
      figureLabel.className = 'document-image-caption';
      chartCaption.append(figureLabel);
      numberFigures();
      fitWardComparison();
      fitBirthplaceComparison();
      normalizeChartType(root);
      animateChart(root, root.dataset.chart);
      alignSources(root.closest('.land-detail'));
    }).catch(error => {
      root.dataset.loaded = '';
      root.textContent = 'Chart could not load.';
      console.error(error);
    });
  }
}, { threshold: .1 });

for (const [key, names] of Object.entries(chartGroups)) {
  const detail = document.querySelector(`[data-detail="${key}"] > div`);
  const detailPanel = detail.closest('.land-detail');
  const aside = detailPanel.querySelector('aside');
  aside.replaceChildren();
  aside.classList.add('chart-sources');
  const group = document.createElement('div');
  group.className = 'timeline-charts';
  group.dataset.tab = key;
  for (const name of names) {
    const root = document.createElement('figure');
    root.className = 'timeline-chart';
    root.dataset.chart = name;
    const source = document.createElement('p');
    source.dataset.chartSource = name;
    source.textContent = chartSources[name];
    aside.append(source);
    sourceObserver.observe(root);
    root.setAttribute('aria-label', name.replace(/^\d+[a-z]?_/, '').replaceAll('_', ' '));
    group.append(root);
    observer.observe(root);
  }
  detail.prepend(group);
}
new MutationObserver(() => {
  tooltip.hidden = true;
  const selected = document.querySelector('main').dataset.expanded;
  requestAnimationFrame(() => {
    const detail = document.querySelector(`[data-detail="${selected}"]`);
    if (detail?.querySelector('.chart-sources')) alignSources(detail);
  });
  for (const root of document.querySelectorAll('.timeline-chart')) {
    observer.unobserve(root);
    root.dataset.generation = String(Number(root.dataset.generation || 0) + 1);
    root.dataset.loaded = '';
    window.d3.select(root).selectAll('*').interrupt();
    root.replaceChildren();
    if (root.closest('.timeline-charts').dataset.tab === selected) observer.observe(root);
  }
}).observe(document.querySelector('main'), {
  attributes: true, attributeFilter: ['data-expanded'],
});
