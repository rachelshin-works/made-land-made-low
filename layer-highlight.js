export function addLayerHighlights(map) {
  const colors = {
    collect_pond: '#FF7700', fivepoints: '#FFAE67', chinatown: '#FFE6D0',
    buildings_1857: '#9000FF', buildings_1894: '#D9A8FF', 'tomb-model': '#5EEFE1',
  };
  const titles = {
    collect_pond: 'Collect pond', fivepoints: 'Five Points', chinatown: 'Chinatown',
    buildings_1857: '1855 Residential', buildings_1894: '1897 Residential', 'tomb-model': 'Prisons',
  };
  const tag = document.createElement('div');
  tag.className = 'layer-hover-tag';
  tag.setAttribute('role', 'tooltip');
  tag.hidden = true;
  document.body.append(tag);
  let pointer = { x: 0, y: 0 };

  function positionTag(x, y) {
    pointer = { x, y };
    tag.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - tag.offsetWidth - 8))}px`;
    tag.style.top = `${Math.max(8, Math.min(y + 14, innerHeight - tag.offsetHeight - 8))}px`;
  }

  const buttons = [...document.querySelectorAll('[data-layer]')];
  let hovered = null;
  let selected = null;
  let tomb;
  const hitLayers = [];
  const glowLayers = new Map();
  const activeStates = new Map();

  for (const button of buttons) {
    const key = button.dataset.layer;
    button.style.setProperty('--glow-color', colors[key]);
    if (key !== 'tomb-model' && map.getSource(key)) {
      const fills = map.getStyle().layers.filter(layer => layer.source === key && layer.type === 'fill');
      hitLayers.push(...fills.map(layer => layer.id));
      const ids = [];
      for (const [suffix, width, blur, opacity] of [['halo', 6, 3, .45], ['edge', 1, 0, .65]]) {
        const id = `highlight-${key}-${suffix}`;
        map.addLayer({
          id, type: 'line', source: key,
          paint: {
            'line-color': colors[key], 'line-width': width, 'line-blur': blur,
            'line-opacity': 0, 'line-opacity-transition': { duration: 160 },
          },
        });
        ids.push({ id, opacity });
      }
      glowLayers.set(key, ids);
    }
    button.addEventListener('pointerenter', event => {
      pointer = { x: event.clientX, y: event.clientY };
      hovered = key;
      update();
    });
    button.addEventListener('pointermove', event => positionTag(event.clientX, event.clientY));
    button.addEventListener('pointerleave', () => { hovered = null; update(); });
    button.addEventListener('focus', () => {
      const rect = button.getBoundingClientRect();
      pointer = { x: rect.right, y: rect.top };
      hovered = key;
      update();
    });
    button.addEventListener('blur', () => { hovered = null; update(); });
    button.addEventListener('click', () => {
      selected = button.getAttribute('aria-pressed') === 'true' ? key : null;
      update();
    });
    new MutationObserver(update).observe(button, { attributes: true, attributeFilter: ['aria-pressed'] });
  }

  function update() {
    const hoveredButton = buttons.find(button => button.dataset.layer === hovered);
    tag.hidden = !hoveredButton || hoveredButton.getAttribute('aria-pressed') !== 'true';
    if (!tag.hidden) {
      tag.textContent = titles[hovered];
      tag.style.background = hovered === 'tomb-model'
        ? 'linear-gradient(to bottom, #D5FFFB 0%, #5EEFE1 25%, #00CFBA 50%, #008679 75%, #004C48 100%)'
        : colors[hovered];
      tag.style.color = ['collect_pond', 'buildings_1857'].includes(hovered) ? '#fff' : '#000';
      tag.classList.toggle('prisons-tag', hovered === 'tomb-model');
      positionTag(pointer.x, pointer.y);
    }
    for (const button of buttons) {
      const key = button.dataset.layer;
      const enabled = button.getAttribute('aria-pressed') === 'true';
      const active = enabled && (hovered === key || selected === key);
      if (activeStates.get(key) === active) continue;
      activeStates.set(key, active);
      button.classList.toggle('layer-highlight', active);
      for (const { id, opacity } of glowLayers.get(key) || []) {
        map.setPaintProperty(id, 'line-opacity', active ? opacity : 0);
      }
      if (key === 'tomb-model') tomb?.setHighlight(active);
    }
  }

  function hit(point) {
    if (tomb?.hitTest(point)) return 'tomb-model';
    const feature = map.queryRenderedFeatures(point, { layers: hitLayers })[0];
    return feature?.source || null;
  }
  map.on('mousemove', event => {
    const rect = map.getCanvas().getBoundingClientRect();
    pointer = { x: rect.left + event.point.x, y: rect.top + event.point.y };
    hovered = hit(event.point);
    map.getCanvas().style.cursor = hovered ? 'pointer' : '';
    update();
  });
  map.getCanvas().addEventListener('mouseleave', () => { hovered = null; update(); });
  map.on('click', event => {
    const key = hit(event.point);
    selected = selected === key ? null : key;
    update();
  });
  return model => { tomb = model; activeStates.delete('tomb-model'); update(); };
}
