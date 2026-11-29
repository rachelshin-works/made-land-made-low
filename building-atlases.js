import { atlases, patterns, createHatch } from './building-patterns.js';

export function addBuildingAtlases(map) {
  const firstLabel = map.getStyle().layers.find(layer => layer.type === 'symbol')?.id;

  for (const { year, color, categories } of atlases) {
    const source = `buildings_${year}`;
    map.addSource(source, { type: 'geojson', data: `./data/${source}.geojson` });
    for (const category of categories) {
      const id = `${source}-${category}`;
      map.addImage(id, createHatch(color, patterns[category]), { pixelRatio: 2 });
      map.addLayer({
        id,
        source,
        type: 'fill',
        filter: ['==', ['get', 'color'], category],
        paint: { 'fill-pattern': id },
      }, firstLabel);
    }
  }
}
