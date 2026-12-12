// Preserve the street-space coordinates used by classic blueprints and bookmarks.
export function buildClassicStreet(output, add, theme, shelters, box) {
  function surface(material, x, width, top, kind) {
    const y = top - 0.12;
    add('box', material, x, y, -14, width, 0.24, 52);
    output.groundSurfaces.push(box(x, y, -14, width, 0.24, 52, { surface: kind }));
  }
  function pillar(x, z, height, width) {
    add('box', 'fixture', x, height / 2, z, width, height, width);
    output.buildingColliders.push(box(x, height / 2, z, width, height, width));
  }
  function building(x, z, width, depth, floors, floor = 0) {
    const height = floors * 2.8;
    add('box', 'facade', x, floor + height / 2, z, width, height, depth, 0, theme.masonry[floors % theme.masonry.length]);
    add('box', 'cornice', x, floor + height, z, width + 0.25, 0.2, depth + 0.25);
    output.buildingColliders.push(box(x, floor + height / 2, z, width, height, depth));
    const front = x - Math.sign(x) * (width / 2 + 0.01);
    for (let story = 0; story < floors; story++) {
      for (let bay = 1; bay <= 3; bay++) {
        add('plane', 'window' + ((story + bay) % theme.windows.length), front,
          floor + story * 2.8 + 1.55, z + (bay - 2) * depth / 4, 1.1, 1.45, 1, -Math.sign(x) * Math.PI / 2);
      }
    }
  }
  add('box', 'distantGround', 0, -0.5, -14, 360, 0.5, 360, 0, theme.sidewalk);
  surface('asphalt', 0, 10.4, -0.16, 'road');
  for (const side of [-1, 1]) {
    surface('pavement', side * 7, 3.6, 0, 'sidewalk');
    add('box', 'centerline', side * 0.14, -0.15, -14, 0.1, 0.012, 52);
    building(side * 12.8, -25, 8, 14, side < 0 ? 4 : 3);
    for (let block = 0; block < 8; block++) {
      building(side * (23 + block % 2 * 3), -50 + block * 11, 7, 10, 3 + block % 4);
    }
  }
  for (const slot of output.roomSlots) {
    const b = slot.bounds;
    building((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2,
      b.maxX - b.minX - 0.1, b.maxZ - b.minZ - 0.1, 2, b.maxY);
  }
  for (const shelter of shelters) {
    const { minX, maxX, minZ, maxZ } = shelter;
    const bridge = shelter.id.includes('overpass');
    const y = bridge ? 6 : 3.5;
    add('box', 'trim', (minX + maxX) / 2, y, (minZ + maxZ) / 2, maxX - minX, bridge ? 0.7 : 0.18, maxZ - minZ);
    const columns = bridge ? [-6.6, 6.6] : [Math.abs(minX) < Math.abs(maxX) ? minX + 0.15 : maxX - 0.15];
    for (const x of columns) {
      for (const z of [minZ + 0.22, maxZ - 0.22]) pillar(x, z, y, bridge ? 0.42 : 0.1);
    }
  }
}
