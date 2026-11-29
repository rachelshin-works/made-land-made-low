import { numberFigures } from './timeline-figures.js';

const mappings = [
  { title: 'Collect Pond', detail: 'pond' },
  { title: 'Five Points', detail: 'five' },
  { title: 'Chinatown', detail: 'chinatown' },
  { title: 'The Old Brewery', selector: '[data-land="res1855"]' },
  { title: 'Old Law tenements', selector: '[data-land="res1897"]' },
  { title: '1880-1910', selector: '[data-land="people1880"]' },
  { title: 'New York City Halls', selector: '[data-land="prison1838"]' },
  { title: 'City Prison', selector: '[data-land="prison1902"]' },
  { title: 'Manhattan House', selector: '[data-land="prison1941"]' },
  { title: 'Manhattan Detention Complex North', selector: '[data-land="prison1983"]' },
  { title: 'New Chinatown Jail', selector: '[data-land="prisonNew"]' },
  { title: 'Werpoes', selector: '[data-land="people17"]' },
  { title: 'Sinking ground', selector: '[data-land="people1820"]' },
  { title: 'The Shift', selector: '[data-land="people1850"]' },
  { title: 'After 1965', selector: '[data-land="people1965"]' },
  { title: 'Today', selector: '[data-land="people21"]' },
];

let imageSources = {};
function sizeImagePair(figure) {
  if (!figure.clientWidth) return;
  const images = [...figure.querySelectorAll('img')];
  const paired = figure.classList.contains('image-pair');
  const widthLimit = paired && innerWidth > 700 ? figure.clientWidth / 4 - 4 : figure.clientWidth / 2;
  const dimensions = images.map(image => ({width: Number(image.getAttribute('width')), height: Number(image.getAttribute('height'))}));
  const landscapeHeight = 1.56 * Math.min(160, innerWidth * (innerWidth <= 700 ? .17 : .09));
  const hasLandscape = dimensions.some(image => image.width > image.height);
  const height = hasLandscape ? landscapeHeight : 1.3 * Math.min(innerHeight * .4, ...dimensions.map(image =>
    Math.min(image.height / 2, widthLimit * image.height / image.width)));
  for (const [index, image] of images.entries()) {
    image.classList.toggle('uniform-landscape', hasLandscape);
    image.style.width = `${height * dimensions[index].width / dimensions[index].height}px`;
    image.style.height = `${height}px`;
  }
}
const imagePairObserver = new ResizeObserver(entries => {
  for (const {target} of entries) sizeImagePair(target);
  numberFigures();
  document.dispatchEvent(new Event('timeline-images-layout'));
});
window.addEventListener('resize', () => {
  document.querySelectorAll('.document-images').forEach(sizeImagePair);
});

function fill(container, section) {
  const panel = container.closest('.land-detail');
  const aside = panel.querySelector('aside');
  aside.querySelectorAll('[data-image-source]').forEach(note => note.remove());
  const blocks = section.blocks || section.paragraphs.map(text => ({type: 'paragraph', text}));
  if (blocks.some(block => block.type === 'images')) {
    // Replace the old repeated map placeholder with credits for the actual images.
    for (const child of [...aside.childNodes]) {
      if (child.nodeType !== Node.ELEMENT_NODE || !child.hasAttribute('data-chart-source')) child.remove();
    }
    aside.classList.add('chart-sources');
  }
  container.querySelectorAll('.document-images').forEach(figure => imagePairObserver.unobserve(figure));
  let figureNumber = 0;
  container.replaceChildren(...blocks.map((block, index) => {
    if (block.type === 'paragraph') {
      const paragraph = document.createElement('p');
      paragraph.textContent = block.text;
      if (panel.dataset.detail.startsWith('people') && /^\s*\[.+\]\s*$/.test(block.text)) {
        paragraph.classList.add('people-section-heading');
      }
      return paragraph;
    }
    const figure = document.createElement('figure');
    figure.className = 'document-images';
    figure.dataset.imageGroup = `${panel.dataset.detail}-${index}`;
    figure.classList.toggle('image-pair', block.files.length > 1);
    for (const filename of block.files) {
      const source = imageSources[filename] || {};
      const image = document.createElement('img');
      image.src = source.path ? `./${source.path.split('/').map(encodeURIComponent).join('/')}` : `./img/${encodeURIComponent(filename)}`;
      image.alt = source.alt || filename;
      image.width = source.width || 1;
      if (source.width) image.style.width = `${source.width / 2}px`;
      image.height = source.height || 1;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.addEventListener('load', () => document.dispatchEvent(new Event('timeline-images-layout')));
      const item = document.createElement('figure');
      item.className = 'document-image-item';
      item.dataset.imageFile = filename;
      const caption = document.createElement('figcaption');
      caption.className = 'document-image-caption';
      caption.textContent = `fig ${++figureNumber}`;
      item.append(image, caption);
      figure.append(item);
      const note = document.createElement('p');
      note.dataset.imageSource = figure.dataset.imageGroup;
      note.dataset.imageFile = filename;
      const label = document.createElement('span');
      label.className = 'image-source-title';
      label.textContent = `fig ${figureNumber}. ${source.alt || filename}`;
      note.append(label, document.createElement('br'));
      if (source.url) {
        const link = document.createElement('a');
        link.href = source.url;
        link.textContent = source.credit;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        note.append(link);
      } else note.append(source.credit || 'Source not provided in the document.');
      aside.append(note);
    }
    imagePairObserver.observe(figure);
    return figure;
  }));
  numberFigures();
  document.dispatchEvent(new Event('timeline-images-layout'));
}

let content;
function applyContent() {
  if (!content) return;
  for (const mapping of mappings) {
    const section = content.sections.find(section =>
      section.title.toLowerCase().startsWith(mapping.title.toLowerCase()));
    if (!section?.paragraphs.length) continue;
    if (mapping.detail) {
      const detail = document.querySelector(`[data-detail="${mapping.detail}"] > div`);
      if (!detail || !detail.parentElement.hidden) continue;
      let managed = detail.querySelector('.synced-document-text');
      if (!managed) {
        // Preserve figures and charts already authored in the page.
        for (const child of [...detail.children]) {
          if (child.tagName === 'P') child.remove();
        }
        managed = document.createElement('div');
        managed.className = 'synced-document-text';
        detail.prepend(managed);
      }
      fill(managed, section);
    } else {
      const band = document.querySelector(mapping.selector);
      const detail = document.querySelector(`[data-detail="${band?.dataset.land}"] > div`);
      if (detail && detail.parentElement.hidden) {
        let managed = detail.querySelector('.synced-document-text');
        if (!managed) {
          for (const child of [...detail.children]) {
            if (child.tagName === 'P') child.remove();
          }
          managed = document.createElement('div');
          managed.className = 'synced-document-text';
          detail.append(managed);
        }
        fill(managed, section);
      }
    }
  }
}

async function refresh() {
  if (document.hidden || document.querySelector('main').dataset.expanded) return;
  try {
    let response = await fetch('./api/timeline-content', { cache: 'no-store' });
    if (!response.ok) response = await fetch('./data/timeline-content.json', { cache: 'no-store' });
    if (!response.ok) return;
    const next = JSON.parse((await response.text()).replace(/werposes?/gi, match => match[0] === 'W' ? 'Werpoes' : 'werpoes'));
    if (next.updatedAt === content?.updatedAt) return;
    imageSources = await fetch('./data/timeline-image-sources.json').then(response => response.json());
    content = next;
    applyContent();
  } catch (error) {
    console.warn('Keeping the existing timeline text.', error);
  }
}
refresh();
setInterval(refresh, 60000);
document.addEventListener('visibilitychange', refresh);
