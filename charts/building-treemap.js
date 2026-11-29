import {atlases, patterns, createHatch} from '../building-patterns.js';
const datasets = new Map();
const radians = Math.PI / 180, earthRadius = 6371008.8;
function ringArea(ring) {
  if (ring.length < 3) return 0;
  const latitude = ring.reduce((sum, point) => sum + point[1], 0) / ring.length * radians;
  const origin = ring[0];
  const points = ring.map(point => [(point[0]-origin[0])*radians*earthRadius*Math.cos(latitude),(point[1]-origin[1])*radians*earthRadius]);
  return Math.abs(points.reduce((sum, point, i) => {
    const next = points[(i+1)%points.length];
    return sum + point[0]*next[1] - next[0]*point[1];
  },0))/2;
}
function footprintArea(geometry) {
  const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : geometry.type === 'Polygon' ? [geometry.coordinates] : [];
  return polygons.reduce((sum, polygon) => sum + Math.max(0,ringArea(polygon[0])-polygon.slice(1).reduce((holes, ring)=>holes+ringArea(ring),0)),0);
}
export async function renderBuildingTreemap(root,d3,year) {
  const generation = root.dataset.generation;
  if (!datasets.has(year)) datasets.set(year,fetch(`./data/buildings_${year}.geojson`).then(response=>{
    if (!response.ok) throw new Error('Building atlas could not load');
    return response.json();
  }).catch(error=>{datasets.delete(year);throw error;}));
  const data = await datasets.get(year);
  if (generation !== root.dataset.generation) return;
  const atlas = atlases.find(item=>item.year===year);
  const groups = new Map();
  for (const feature of data.features) {
    const category = feature.properties.color;
    if (!atlas.categories.includes(category)) continue;
    if (!groups.has(category)) groups.set(category,{name:feature.properties.label,category,value:0,count:0});
    const group = groups.get(category);
    group.value += footprintArea(feature.geometry);
    group.count++;
  }
  const categories = [...groups.values()];
  const total = d3.sum(categories,item=>item.value);
  categories.forEach(item=>item.share=item.value/total*100);
  const W=900,H=340;
  const hierarchy=d3.hierarchy({children:categories}).sum(item=>item.value||0).sort((a,b)=>b.value-a.value);
  d3.treemap().tile(d3.treemapSquarify).size([W,H]).paddingInner(3).round(false)(hierarchy);
  const svg=d3.select(root).append('svg').attr('viewBox',[0,0,W,H]).attr('class','building-treemap');
  const defs=svg.append('defs');
  const textures=new Map();
  for (const category of atlas.categories) {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
    canvas.getContext('2d').putImageData(createHatch(atlas.color,patterns[category]),0,0);
    const texture=canvas.toDataURL();textures.set(category,texture);
    defs.append('pattern').attr('id',`atlas-${year}-${category}`).attr('class','atlas-hatch-pattern')
      .attr('patternUnits','userSpaceOnUse').attr('width',8).attr('height',8)
      .append('image').attr('href',texture).attr('width',8).attr('height',8);
  }
  for (const node of hierarchy.leaves()) {
    const {name,category,count,value,share}=node.data;
    const width=node.x1-node.x0,height=node.y1-node.y0;
    const group=svg.append('g').attr('transform',`translate(${node.x0},${node.y0})`);
    group.append('rect').attr('width',width).attr('height',height).attr('fill','#fff');
    group.append('rect').datum({name,value,count,share}).attr('width',width).attr('height',height)
      .attr('x',0).attr('y',0).attr('fill',`url(#atlas-${year}-${category})`)
      .append('title').text(`${name}: ${share.toFixed(1)}% of mapped footprint area · ${d3.format(',')(Math.round(value))} m² · ${d3.format(',')(count)} footprints`);
    if (share>=3) {
      const content=group.append('foreignObject').attr('width',width).attr('height',height).attr('pointer-events','none')
        .append('xhtml:div').attr('class','treemap-cell-label');
      content.append('xhtml:span').text(name);
      content.append('xhtml:span').attr('class','treemap-share').text(`${share.toFixed(1)}%`);
    }
  }
  const small = categories.filter(item=>item.share<3);
  if (small.length) {
    const notes=document.createElement('div');notes.className='treemap-small-categories';
    for (const item of small) {
      const entry=document.createElement('span');
      const swatch=document.createElement('i');swatch.style.backgroundImage=`url(${textures.get(item.category)})`;
      entry.append(swatch,document.createTextNode(`${item.name}: ${item.share.toFixed(1)}%`));notes.append(entry);
    }
    root.append(notes);
  }
  svg.append('text').attr('class','title').text(`${year} building classification — share of mapped footprint area`);
}
