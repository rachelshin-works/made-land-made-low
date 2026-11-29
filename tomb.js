// Rhino exported New York Long Island survey feet as X east, Y up, Z south.
// These three WGS84 control points are EPSG:2263 (984100, 200300) and
// the points 100 survey feet east and north of it, respectively.
const origin = [-74.0005411013487, 40.716453924950976];
const east = [-74.00018036711624, 40.71645392608131];
const north = [-74.00054110357702, 40.71672840098794];

export async function addTomb(map, MercatorCoordinate) {
  const firstLabel = map.getStyle().layers.find(layer => layer.type === 'symbol')?.id;

  const [THREE, { OBJLoader }, { MTLLoader }] = await Promise.all([
    import('https://esm.sh/three@0.179.1'),
    import('https://esm.sh/three@0.179.1/addons/loaders/OBJLoader.js'),
    import('https://esm.sh/three@0.179.1/addons/loaders/MTLLoader.js'),
  ]);
  const materials = await new MTLLoader().loadAsync('./data/the_tomb.mtl');
  materials.preload();
  const response = await fetch('./data/the_tomb.obj');
  if (!response.ok) throw new Error(`The Tombs OBJ returned HTTP ${response.status}.`);

  // Rhino's spline records can be misread as point geometry by OBJLoader.
  // Keep the mesh records and all vertices so face indices stay intact.
  const mesh = (await response.text()).split(/\r?\n/)
    .filter(line => /^(?:v|vn|vt|f|o|g|s|mtllib|usemtl)\s/.test(line))
    .join('\n');
  const model = new OBJLoader().setMaterials(materials).parse(mesh);

  // Keep vertex coordinates local and set the lowest vertex at street level.
  const bounds = new THREE.Box3().setFromObject(model);
  const ground = bounds.min.y;
  const height = bounds.max.y - ground;
  const palette = ['#004C48', '#008679', '#00CFBA', '#5EEFE1', '#D5FFFB']
    .map(color => new THREE.Color(color));

  for (const material of Object.values(materials.materials)) {
    material.color.set(0xffffff);
    material.onBeforeCompile = shader => {
      shader.uniforms.tombHeight = { value: height };
      shader.uniforms.tombPalette = { value: palette };
      shader.vertexShader = 'varying float vTombHeight;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvTombHeight = position.y;',
      );
      shader.fragmentShader = `
        varying float vTombHeight;
        uniform float tombHeight;
        uniform vec3 tombPalette[5];
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float level = clamp(vTombHeight / tombHeight, 0.0, 1.0) * 4.0;
        vec3 tint = mix(tombPalette[0], tombPalette[1], clamp(level, 0.0, 1.0));
        tint = mix(tint, tombPalette[2], clamp(level - 1.0, 0.0, 1.0));
        tint = mix(tint, tombPalette[3], clamp(level - 2.0, 0.0, 1.0));
        diffuseColor.rgb *= mix(tint, tombPalette[4], clamp(level - 3.0, 0.0, 1.0));
      `);
    };
  }
  model.traverse(object => {
    if (!object.isMesh) return;
    object.geometry.translate(-984100, -ground, 200300);
    for (const material of [object.material].flat()) material.side = THREE.DoubleSide;
  });

  const center = MercatorCoordinate.fromLngLat(origin);
  const e = MercatorCoordinate.fromLngLat(east);
  const n = MercatorCoordinate.fromLngLat(north);
  const verticalScale = center.meterInMercatorCoordinateUnits() * (1200 / 3937);
  const modelToMap = new THREE.Matrix4().set(
    (e.x - center.x) / 100, 0, (center.x - n.x) / 100, center.x,
    (e.y - center.y) / 100, 0, (center.y - n.y) / 100, center.y,
    0, verticalScale, 0, center.z,
    0, 0, 0, 1,
  );

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const sunlight = new THREE.DirectionalLight(0xffffff, 2);
  sunlight.position.set(-1, 2, 1);
  scene.add(model, new THREE.HemisphereLight(0xffffff, 0x777777, 1.5), sunlight);

  const edges = new THREE.Group();
  model.traverse(object => {
    if (!object.isMesh) return;
    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(object.geometry, 25),
      new THREE.LineBasicMaterial({ color: '#bffff7', transparent: true, opacity: 0.35, depthTest: true }),
    );
    edges.add(outline);
  });
  edges.visible = false;
  scene.add(edges);
  const raycaster = new THREE.Raycaster();
  let renderer;
  let visible = true;
  map.addLayer({
    id: 'tomb-model',
    type: 'custom',
    renderingMode: '3d',
    onAdd(map, gl) {
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl });
      renderer.autoClear = false;
    },
    render(gl, { defaultProjectionData }) {
      if (!visible) return;
      camera.projectionMatrix.fromArray(defaultProjectionData.mainMatrix).multiply(modelToMap);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.resetState();
      renderer.render(scene, camera);
    },
    onRemove() {
      model.traverse(object => {
        if (object.isMesh) object.geometry.dispose();
      });
      for (const material of Object.values(materials.materials)) material.dispose();
      edges.children.forEach(edge => {
        edge.geometry.dispose();
        edge.material.dispose();
      });
      renderer.dispose();
    },
  }, firstLabel);

  const setVisibility = show => {
    visible = show;
    map.triggerRepaint();
  };
  setVisibility.setHighlight = active => {
    if (edges.visible === active) return;
    edges.visible = active;
    map.triggerRepaint();
  };
  setVisibility.hitTest = point => {
    if (!visible) return false;
    const canvas = map.getCanvas();
    const near = new THREE.Vector3(point.x / canvas.clientWidth * 2 - 1, 1 - point.y / canvas.clientHeight * 2, -1).unproject(camera);
    const far = new THREE.Vector3(point.x / canvas.clientWidth * 2 - 1, 1 - point.y / canvas.clientHeight * 2, 1).unproject(camera);
    raycaster.set(near, far.sub(near).normalize());
    return raycaster.intersectObject(model, true).length > 0;
  };
  return setVisibility;
}
