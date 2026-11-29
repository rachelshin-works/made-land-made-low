import { addMapStory } from './map-story.js?v=mobile-story';
import { addPeople } from './people.js?v=story-trigger';
import { addLayerHighlights } from './layer-highlight.js?v=optimized';
import { addBuildingAtlases } from './building-atlases.js?v=shared-patterns';
import { addTomb } from './tomb.js?v=optimized';

const status = document.querySelector('#map-status');

const landOverlays = [
  { id: 'chinatown', color: '#FFE6D0', backgroundOpacity: 0.34, spacing: 16, radius: 2, outline: '#987155', dash: [1, 2] },
  { id: 'fivepoints', color: '#FFAE67', backgroundOpacity: 0.18, spacing: 8, radius: 1.5, outline: '#aa541b', dash: [4, 2] },
  { id: 'collect_pond', color: '#FF7700', spacing: 4, radius: 1.1, outline: '#a13d00' },
];

function addLandOverlay(map, { id, color, backgroundOpacity, spacing, radius, outline, dash }, data) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = spacing * 2;
  const context = canvas.getContext('2d');
  context.fillStyle = color;
  context.beginPath();
  context.arc(spacing, spacing, radius * 2, 0, 2 * Math.PI);
  context.fill();

  map.addImage(id, context.getImageData(0, 0, canvas.width, canvas.height), { pixelRatio: 2 });
  map.addSource(id, { type: 'geojson', data });
  const firstLabel = map.getStyle().layers.find(layer => layer.type === 'symbol');
  if (backgroundOpacity) {
    map.addLayer({
      id: `${id}-background`,
      type: 'fill',
      source: id,
      paint: { 'fill-color': color, 'fill-opacity': backgroundOpacity },
    }, firstLabel?.id);
  }
  map.addLayer({
    id,
    type: 'fill',
    source: id,
    paint: { 'fill-pattern': id },
  }, firstLabel?.id);
  map.addLayer({
    id: `${id}-boundary`,
    type: 'line',
    source: id,
    paint: {
      'line-color': outline,
      'line-width': dash ? 1.5 : 2,
      ...(dash && { 'line-dasharray': dash }),
    },
  }, firstLabel?.id);
}

async function loadFivePoints() {
  const response = await fetch('./data/fivepoints.geojson');
  if (!response.ok) throw new Error('Five Points boundary could not load.');

  const boundary = await response.json();
  for (const feature of boundary.features) {
    const geometry = feature.geometry;
    if (geometry.type !== 'LineString') continue;

    const ring = geometry.coordinates;
    const first = ring[0];
    const last = ring.at(-1);
    if (first[0] !== last[0] || first[1] !== last[1]) ring.push(first);
    feature.geometry = { type: 'Polygon', coordinates: [ring] };
  }
  return boundary;
}

function bindLegendButton(button, setVisibility) {
  button.disabled = false;
  button.addEventListener('click', () => {
    const visible = button.getAttribute('aria-pressed') !== 'true';
    setVisibility(visible);
    button.setAttribute('aria-pressed', String(visible));
  });
}

function bindLegend(map, buttons) {
  const layerIds = map.getStyle().layers.map(layer => layer.id);
  for (const button of buttons) {
    const key = button.dataset.layer;
    const layers = layerIds.filter(id => id === key || id.startsWith(`${key}-`));
    if (!layers.length) continue;

    bindLegendButton(button, visible => {
      for (const id of layers) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
    });
  }
}

function addMapControls(map, NavigationControl) {
  let buttons;
  map.addControl({
    onAdd() {
      const group = document.createElement('div');
      group.className = 'maplibregl-ctrl maplibregl-ctrl-group map-view-control';
      buttons = [0, 42].map(pitch => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = pitch ? '3D' : '2D';
        button.addEventListener('click', () => map.easeTo({ pitch }));
        group.append(button);
        return button;
      });
      map.on('pitch', updateView);
      updateView();
      return group;
    },
    onRemove() {
      map.off('pitch', updateView);
      buttons[0].parentElement.remove();
    },
  }, 'bottom-right');

  function updateView() {
    const flat = map.getPitch() < 1;
    buttons[0].setAttribute('aria-pressed', String(flat));
    buttons[1].setAttribute('aria-pressed', String(!flat));
  }

  map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');
}

try {
  const { Map, MercatorCoordinate, NavigationControl, AttributionControl } = await import('https://unpkg.com/maplibre-gl@6.18.0/dist/maplibre-gl.mjs');
  const container = document.querySelector('#map');
  // Match the reference framing while keeping the same area visible on smaller screens.
  const viewportScale = Math.min(1, container.clientWidth / 1480, container.clientHeight / 1030);
  const map = new Map({
    container,
    style: './style.json',
    center: [-74.0002, 40.71535],
    zoom: 15.35 + Math.log2(viewportScale) + (innerWidth <= 700 ? .6 : 0),
    pitch: 0,
    attributionControl: false,
    canvasContextAttributes: { antialias: true },
  });

  map.addControl(new AttributionControl(), 'bottom-right');
  addMapControls(map, NavigationControl);
  addMapStory(map);

  map.once('style.load', async () => {
    const fivePoints = await loadFivePoints().catch(() => {
      status.textContent = 'The Five Points boundary could not load.';
      status.hidden = false;
      return null;
    });

    for (const overlay of landOverlays) {
      // Collect Pond's original survey coordinates use EPSG:2263.
      const file = overlay.id === 'collect_pond' ? 'collect_pond.wgs84' : overlay.id;
      const data = overlay.id === 'fivepoints' ? fivePoints : `./data/${file}.geojson`;
      if (data) addLandOverlay(map, overlay, data);
    }

    addPeople(map, fivePoints).catch(error => {
      console.error(error);
      status.textContent = 'The animated people could not load.';
      status.hidden = false;
    });
    addBuildingAtlases(map);
    bindLegend(map, document.querySelectorAll('.timeline button:not([data-layer="tomb-model"])'));

    const connectModelHighlight = addLayerHighlights(map);
    addTomb(map, MercatorCoordinate).then(setVisibility => {
      connectModelHighlight(setVisibility);
      bindLegendButton(document.querySelector('[data-layer="tomb-model"]'), setVisibility);
      map.fire('storymodelready');
    }).catch(error => {
      console.error(error);
      status.textContent = 'The Tombs 3D model could not load.';
      status.hidden = false;
    });
  });

  map.on('error', () => {
    status.textContent = 'Some map resources could not load.';
    status.hidden = false;
  });
} catch {
  status.textContent = 'The map could not start. Check your connection and WebGL support.';
  status.hidden = false;
}
