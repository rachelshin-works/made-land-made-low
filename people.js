// Illustrative population balance with a smaller early settlement group.
const groups = [
  { color: '#0ACA00', label: '-17C', count: 4 },
  { color: '#15FF09', label: '1820-1840', count: 14 },
  { color: '#A6FF96', label: '1850-1880', count: 30 },
  { color: '#FFF700', label: '1880-1910', count: 60 },
  { color: '#AFA900', label: '-1965', count: 43 },
  { color: '#6E6B00', label: '21C', count: 37 },
];

function inside(point, ring) {
  let contained = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x, y] = ring[i];
    const [previousX, previousY] = ring[j];
    if ((y > point[1]) !== (previousY > point[1])
      && point[0] < (previousX - x) * (point[1] - y) / (previousY - y) + x) contained = !contained;
  }
  return contained;
}

// Separate paper-cut pieces let the limbs swing without changing the figure's style.
const torso = new Path2D('M-4-9 Q0-11 5-8 L4 0 2 4-4 3-5-3Z');
const head = new Path2D('M-2-10 L-3-14 Q0-16 3-14 L4-11 1-9Z');
const arm = new Path2D('M-2-1 Q-4 4-3 9 L2 12 5 9 1 6 2 0Z');
const leg = new Path2D('M-3-1 L3 0 Q5 5 2 10 L5 12 3 15-3 13-3 9 0 5Z');

function drawWalker(context, stride, variation) {
  function limb(path, x, y, angle) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fill(path);
    context.restore();
  }
  // The back limbs move in the opposite phase to the front limbs.
  limb(arm, -4, -7, -.35 - stride * .7);
  limb(leg, -2, 1, .15 + stride * .65);
  context.fill(torso);
  context.fill(head);
  limb(leg, 2, 1, -.15 - stride * .65);
  limb(arm, 4, -7, .35 + stride * .7 + variation * .12);
}

export async function addPeople(map, fivePoints) {
  const response = await fetch('./data/chinatown.geojson');
  if (!response.ok) throw new Error('People placement boundary could not load.');
  const chinatown = await response.json();
  const pondResponse = await fetch('./data/collect_pond.wgs84.geojson');
  if (!pondResponse.ok) throw new Error('Collect Pond placement boundary could not load.');
  const pond = await pondResponse.json();
  const inspectionResponses = await Promise.all([
    fetch('./data/buildings_1857.geojson'),
    fetch('./data/buildings_1894.geojson'),
  ]);
  if (inspectionResponses.some(response => !response.ok)) {
    throw new Error('Fire inspection placement boundaries could not load.');
  }
  const inspections = await Promise.all(inspectionResponses.map(response => response.json()));
  const inspectionRings = inspections.flatMap(data =>
    data.features.flatMap(feature => feature.geometry.type === 'MultiPolygon'
      ? feature.geometry.coordinates.map(polygon => polygon[0])
      : [feature.geometry.coordinates[0]]));
  const pondRings = pond.features.flatMap(feature => feature.geometry.coordinates.map(polygon => polygon[0]));
  const pondCoordinates = pondRings.flat();
  const pondBounds = [
    Math.min(...pondCoordinates.map(point => point[0])) - .00035,
    Math.max(...pondCoordinates.map(point => point[0])) + .00035,
    Math.min(...pondCoordinates.map(point => point[1])) - .00027,
    Math.max(...pondCoordinates.map(point => point[1])) + .00027,
  ];
  const rings = [...(fivePoints?.features || []), ...chinatown.features]
    .flatMap(feature => feature.geometry.type === 'MultiPolygon'
      ? feature.geometry.coordinates.map(polygon => polygon[0])
      : [feature.geometry.coordinates[0]]);
  const fivePointsRings = (fivePoints?.features || []).flatMap(feature =>
    feature.geometry.type === 'MultiPolygon'
      ? feature.geometry.coordinates.map(polygon => polygon[0])
      : [feature.geometry.coordinates[0]]);
  const coordinates = rings.flat();
  const west = Math.min(...coordinates.map(point => point[0]));
  const east = Math.max(...coordinates.map(point => point[0]));
  const south = Math.min(...coordinates.map(point => point[1]));
  const north = Math.max(...coordinates.map(point => point[1]));

  const canvas = document.createElement('canvas');
  canvas.className = 'people-overlay';
  canvas.setAttribute('aria-hidden', 'true');
  map.getCanvasContainer().append(canvas);
  const context = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const people = [];
  let seed = 1800;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  // Cycle through occupied spatial cells instead of clustering in dense blocks.
  const inspectionCells = new Map();
  for (const ring of inspectionRings) {
    const center = ring.reduce((sum, point) => [sum[0] + point[0], sum[1] + point[1]], [0, 0])
      .map(value => value / ring.length);
    const key = `${Math.floor(center[0] / .0015)},${Math.floor(center[1] / .0012)}`;
    if (!inspectionCells.has(key)) inspectionCells.set(key, []);
    inspectionCells.get(key).push(ring);
  }
  const cells = [...inspectionCells.values()];
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  for (const group of groups) {
    group.visible = true;
    for (let i = 0; i < group.count; i++) {
      let location;
      if (group.label === '1850-1880' || group.label === '1880-1910') {
        // Visit each occupied cell before reusing a part of the survey.
        const cell = cells[i % cells.length];
        const ring = cell[Math.floor(random() * cell.length)];
        const xs = ring.map(point => point[0]);
        const ys = ring.map(point => point[1]);
        const left = Math.min(...xs);
        const bottom = Math.min(...ys);
        const width = Math.max(...xs) - left;
        const height = Math.max(...ys) - bottom;
        do {
          location = [left + random() * width, bottom + random() * height];
        } while (!inside(location, ring));
      } else do {
        const bounds = group.label === '-17C' ? pondBounds : [west, east, south, north];
        location = [bounds[0] + random() * (bounds[1] - bounds[0]), bounds[2] + random() * (bounds[3] - bounds[2])];
      } while (group.label === '-17C'
        ? pondRings.some(ring => inside(location, ring))
        : !(group.label === '1820-1840' ? fivePointsRings : rings).some(ring => inside(location, ring)));
      people.push({ location, group, pose: Math.floor(random() * 3), mirror: random() > .5 ? 1 : -1, phase: random() * Math.PI * 2, speed: .5 + random() * .6 });
    }
  }

  const tag = document.createElement('div');
  tag.className = 'layer-hover-tag people-tag';
  tag.setAttribute('role', 'tooltip');
  tag.hidden = true;
  document.body.append(tag);

  function showTag(group, x, y) {
    tag.textContent = group.label;
    tag.style.background = group.color;
    tag.style.color = '#000';
    tag.hidden = false;
    tag.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - tag.offsetWidth - 8))}px`;
    tag.style.top = `${Math.max(8, Math.min(y + 14, innerHeight - tag.offsetHeight - 8))}px`;
    document.body.classList.add('hovering-people');
  }
  function hideTag() {
    tag.hidden = true;
    document.body.classList.remove('hovering-people');
  }

  const legend = document.querySelector('.track.people');
  legend.removeAttribute('aria-hidden');
  groups.forEach((group, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'person-group';
    button.style.background = group.color;
    button.style.flex = [36, 109, 128, 101, 276, 16][i];
    button.setAttribute('aria-label', group.label);
    button.setAttribute('aria-pressed', 'true');
    button.addEventListener('click', () => {
      group.visible = !group.visible;
      button.setAttribute('aria-pressed', String(group.visible));
      resume();
    });
    button.addEventListener('pointermove', event => showTag(group, event.clientX, event.clientY));
    button.addEventListener('pointerleave', hideTag);
    button.addEventListener('focus', () => {
      const rect = button.getBoundingClientRect();
      showTag(group, rect.right, rect.top);
    });
    button.addEventListener('blur', hideTag);
    legend.append(button);
  });

  let positionsDirty = true;
  const sprites = new Map();
  function sprite(person, stride) {
    const step = Math.round((stride + 1) * 8);
    const key = `${person.group.color}-${person.pose}-${step}`;
    if (sprites.has(key)) return sprites.get(key);
    const image = document.createElement('canvas');
    image.width = 80;
    image.height = 88;
    const brush = image.getContext('2d');
    brush.scale(2, 2);
    brush.translate(20, 20);
    brush.fillStyle = person.group.color;
    brush.scale(.65, .65);
    brush.shadowColor = 'rgba(0,0,0,.18)';
    brush.shadowBlur = 1.5;
    brush.shadowOffsetX = 1;
    brush.shadowOffsetY = 1.5;
    drawWalker(brush, step / 8 - 1, person.pose);
    sprites.set(key, image);
    return image;
  }
  const shadow = document.createElement('canvas');
  shadow.width = 40;
  shadow.height = 24;
  const shadowBrush = shadow.getContext('2d');
  shadowBrush.fillStyle = 'rgba(0,0,0,.22)';
  shadowBrush.shadowColor = 'rgba(0,0,0,.28)';
  shadowBrush.shadowBlur = 4;
  shadowBrush.beginPath();
  shadowBrush.ellipse(20, 12, 6, 2.1, -.12, 0, Math.PI * 2);
  shadowBrush.fill();

  const speaker = people.find(person => person.group.label === '-17C');
  const storyTrigger = document.createElement('button');
  storyTrigger.type = 'button';
  storyTrigger.className = 'werpoes-story-trigger';
  storyTrigger.setAttribute('aria-label', 'Explore the story of Werpoes and the neighborhood');
  map.getCanvasContainer().append(storyTrigger);
  let storyActive = false;
  map.on('storychange', event => { storyActive = event.active; });
  storyTrigger.addEventListener('click', event => {
    event.stopPropagation();
    map.fire('startstory');
  });
  function drawSpeechBubble(x, y, time) {
    context.save();
    context.translate(x, y);
    context.scale(1.44, 1.44);
    context.fillStyle = '#0ACA00';
    context.strokeStyle = '#222';
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(-16, -39, 32, 20, 6);
    context.fill();
    context.stroke();
    context.beginPath();
    context.moveTo(-4, -19);
    context.lineTo(0, -14);
    context.lineTo(4, -19);
    context.fill();
    context.stroke();
    context.fillStyle = '#0ACA00';
    context.fillRect(-3, -20, 6, 2);
    for (let i = 0; i < 3; i++) {
      context.globalAlpha = reducedMotion.matches ? 1
        : .25 + .75 * Math.max(0, Math.sin(time * 4 - i * .8));
      context.fillStyle = '#222';
      context.beginPath();
      context.arc(-7 + i * 7, -29, 1.6, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function draw(now) {
    const width = map.getCanvas().clientWidth;
    const height = map.getCanvas().clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    if (positionsDirty) {
      for (const person of people) person.point = map.project(person.location);
      positionsDirty = false;
    }
    const time = reducedMotion.matches ? 0 : now / 1000;
    for (const person of people) {
      if (!person.group.visible) continue;
      const point = person.point;
      if (point.x < -20 || point.y < -20 || point.x > width + 20 || point.y > height + 20) continue;
      const phase = time * person.speed + person.phase;
      const stride = reducedMotion.matches ? .25 : Math.sin(phase * 4);
      const bob = reducedMotion.matches ? 0 : Math.abs(Math.cos(phase * 4)) * .8;
      const driftX = reducedMotion.matches || person.group.label === '1820-1840' ? 0 : Math.sin(phase * .35) * 6;
      const driftY = reducedMotion.matches || person.group.label === '1820-1840' ? 0 : Math.cos(phase * .3) * 3;
      context.save();
      context.translate(point.x + driftX, point.y + driftY);
      const figureScale = innerWidth <= 700 ? .84 : 1.05;
      context.scale(figureScale, figureScale);
      context.drawImage(shadow, -18.5, -1);
      context.translate(0, -bob);
      context.rotate(reducedMotion.matches ? 0 : stride * .035);
      context.scale(person.mirror, 1);
      context.drawImage(sprite(person, stride), -20, -20, 40, 44);
      context.restore();
    }
    storyTrigger.hidden = storyActive || !speaker?.group.visible || !speaker.point;
    if (speaker?.group.visible && speaker.point && !storyActive) {
      const phase = time * speaker.speed + speaker.phase;
      const driftX = reducedMotion.matches ? 0 : Math.sin(phase * .35) * 6;
      const driftY = reducedMotion.matches ? 0 : Math.cos(phase * .3) * 3;
      const x = speaker.point.x + driftX;
      const y = speaker.point.y + driftY;
      drawSpeechBubble(x, y, time);
      storyTrigger.style.transform = `translate(${x - 23}px, ${y - 57}px)`;
    }
  }

  map.on('mousemove', event => {
    const person = [...people].reverse().find(person => {
      if (!person.group.visible || !person.point) return false;
      const phase = performance.now() / 1000 * person.speed + person.phase;
      const driftX = reducedMotion.matches || person.group.label === '1820-1840' ? 0 : Math.sin(phase * .35) * 6;
      const driftY = reducedMotion.matches || person.group.label === '1820-1840' ? 0 : Math.cos(phase * .3) * 3;
      return Math.abs(person.point.x + driftX - event.point.x) < 11
        && Math.abs(person.point.y + driftY - event.point.y) < 15;
    });
    if (!person) { hideTag(); return; }
    const rect = map.getCanvas().getBoundingClientRect();
    showTag(person.group, rect.left + event.point.x, rect.top + event.point.y);
  });
  map.getCanvas().addEventListener('mouseleave', hideTag);

  let frame;
  let lastFrame = 0;
  function animate(time) {
    if (time - lastFrame >= 1000 / 30) {
      draw(time);
      lastFrame = time;
    }
    frame = requestAnimationFrame(animate);
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (!document.hidden && !reducedMotion.matches && groups.some(group => group.visible)) frame = requestAnimationFrame(animate);
    else draw(performance.now());
  }
  function invalidatePositions() {
    positionsDirty = true;
    if (reducedMotion.matches) draw(performance.now());
  }
  map.on('move', invalidatePositions);
  map.on('resize', invalidatePositions);
  document.addEventListener('visibilitychange', resume);
  reducedMotion.addEventListener('change', resume);
  map.on('remove', () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', resume);
    reducedMotion.removeEventListener('change', resume);
    hideTag();
    tag.remove();
    storyTrigger.remove();
    canvas.remove();
  });
  resume();
}
