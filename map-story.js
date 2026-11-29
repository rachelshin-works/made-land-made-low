const cameras = [
  [-74.0013, 40.7175, 16.4, 45],
  [-74.0017, 40.7157, 15.8, 0],
  [-74.0007, 40.7153, 16.1, 30],
  [-74.0013, 40.7148, 16.0, 0],
  [-74.0002, 40.71535, 15.35, 0],
  [-74.0002, 40.71535, 15.35, 0],
  [-73.999, 40.716, 15.8, 25],
  [-74.0005, 40.7164, 16.9, 0],
  [-73.9975, 40.7165, 15.8, 0],
  [-74.0002, 40.71535, 15.35, 0],
  [-74.0005, 40.7164, 17.2, 45],
  [-73.997, 40.7164, 15.7, 0],
  [-74.0005, 40.7164, 17.1, 0],
  [-73.9995, 40.7157, 14.8, 0],
];

export function addMapStory(map) {
  const region = document.createElement('section');
  region.className = 'map-story';
  region.hidden = true;
  region.setAttribute('aria-label', 'Neighborhood story');
  const content = document.createElement('div');
  content.className = 'map-story-content';
  content.setAttribute('aria-live', 'polite');
  const navigation = document.createElement('div');
  navigation.className = 'map-story-navigation';
  const back = document.createElement('button');
  back.type = 'button';
  back.textContent = '<';
  back.setAttribute('aria-label', 'Previous scene');
  const next = document.createElement('button');
  next.type = 'button';
  next.textContent = '>';
  next.setAttribute('aria-label', 'Next scene');
  const learn = document.createElement('a');
  learn.href = './timeline.html';
  learn.dataset.pageLink = '';
  learn.textContent = 'Learn more';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'map-story-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Close story');
  navigation.append(back, next, learn);
  region.append(content, navigation, close);
  map.getContainer().append(region);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let steps;
  let index = -1;
  let saved;
  let loading = false;

  function controls() {
    return [...document.querySelectorAll('.timeline button[data-layer], .person-group')];
  }
  function key(button) {
    return button.dataset.layer || button.getAttribute('aria-label');
  }
  function showScene(position) {
    index = position;
    const step = steps[index];
    for (const button of controls()) {
      const visible = key(button) === step.key;
      if ((button.getAttribute('aria-pressed') === 'true') !== visible && !button.disabled) button.click();
    }
    const oldHeight = region.offsetHeight;
    region.dataset.frame = String(step.frame);
    navigation.remove();
    content.replaceChildren(...step.sections.map((section, i) => {
      const block = document.createElement('div');
      block.className = 'map-story-section';
      if (section.color) block.style.background = section.color;
      else if (i > 0) block.style.background = '#004c48';
      if (section.ink) block.style.color = section.ink;
      const heading = document.createElement('h2');
      heading.textContent = section.title;
      const paragraph = document.createElement('p');
      paragraph.textContent = section.text;
      if (i === 0) {
        const progress = document.createElement('div');
        progress.className = 'map-story-step';
        progress.textContent = `Step ${index + 1} / ${steps.length}`;
        block.append(progress);
      }
      block.append(heading, paragraph);
      return block;
    }));
    if (step.frame === 17) content.lastElementChild.append(navigation);
    else region.insertBefore(navigation, close);
    region.style.setProperty('--story-color', step.color);
    region.style.color = step.light ? '#fff' : '#000';
    region.style.setProperty('--story-ink', step.light ? '#fff' : '#000');
    region.style.setProperty('--card-x', String(Math.max(0, (step.card[0] - 300) / 1114)));
    region.style.setProperty('--card-y', String(step.card[1] / 770));
    back.hidden = index === 0;
    next.hidden = index === steps.length - 1;
    learn.hidden = index !== steps.length - 1;
    region.hidden = false;
    if (!reducedMotion.matches) {
      content.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
        { duration: 380, easing: 'ease-out' });
      if (oldHeight) region.animate([{ opacity: .75 }, { opacity: 1 }], { duration: 280 });
    }
    document.body.classList.add('map-story-active');
    map.resize();
    const [lng, lat, zoom, pitch] = cameras[index];
    const widthScale = Math.min(1, map.getContainer().clientWidth / 1114);
    map.flyTo({
      center: [lng, lat],
      zoom: zoom + Math.log2(widthScale),
      pitch,
      offset: [9, 10].includes(step.frame) ? [map.getContainer().clientWidth * .16, 0]
        : [12, 15, 17].includes(step.frame) ? [-map.getContainer().clientWidth * .04, 0]
        : [0, 0],
      bearing: 0,
      duration: reducedMotion.matches ? 0 : 1900,
      curve: 1.25,
      essential: false,
    });
    map.fire('storychange', { active: true, frame: step.frame });
  }
  async function start() {
    if (loading || index >= 0) return;
    loading = true;
    try {
      if (!steps) {
        const response = await fetch('./data/map-story.json');
        if (!response.ok) throw new Error('Story content could not load.');
        steps = await response.json();
      }
      saved = {
        center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(),
        controls: controls().map(button => [button, button.getAttribute('aria-pressed') === 'true']),
      };
      showScene(0);
      next.focus({ preventScroll: true });
    } catch (error) {
      console.error(error);
      const status = document.querySelector('#map-status');
      status.textContent = 'The story could not load. Please try again.';
      status.hidden = false;
    } finally {
      loading = false;
    }
  }
  function finish() {
    if (index < 0) return;
    index = -1;
    region.hidden = true;
    document.body.classList.remove('map-story-active');
    map.resize();
    for (const [button, visible] of saved.controls) {
      if ((button.getAttribute('aria-pressed') === 'true') !== visible && !button.disabled) button.click();
    }
    const { center, zoom, pitch, bearing } = saved;
    map.flyTo({ center, zoom, pitch, bearing, duration: reducedMotion.matches ? 0 : 1300 });
    map.fire('storychange', { active: false });
    document.querySelector('.werpoes-story-trigger')?.focus({ preventScroll: true });
  }
  next.addEventListener('click', () => showScene(Math.min(index + 1, steps.length - 1)));
  back.addEventListener('click', () => showScene(Math.max(index - 1, 0)));
  close.addEventListener('click', finish);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') finish();
  });
  map.on('startstory', start);
  map.on('storymodelready', () => {
    if (index < 0) return;
    const button = controls().find(button => key(button) === 'tomb-model');
    const visible = steps[index].key === 'tomb-model';
    if (button && (button.getAttribute('aria-pressed') === 'true') !== visible) button.click();
  });
}
