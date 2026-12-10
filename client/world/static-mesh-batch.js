import { BufferGeometry, Float32BufferAttribute } from 'three';

// Transforming packed GLB coordinates in place would clamp meter-space positions
// back into the normalized integer range. Decode before applying a world matrix.
export function bakeStaticGeometry(mesh, matrix) {
  const source = mesh.geometry;
  const geometry = new BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const values = new Float32Array(attribute.count * attribute.itemSize);
    for (let i = 0; i < attribute.count; i++) {
      for (let channel = 0; channel < attribute.itemSize; channel++) {
        values[i * attribute.itemSize + channel] = attribute.getComponent(i, channel);
      }
    }
    geometry.setAttribute(name, new Float32BufferAttribute(values, attribute.itemSize));
  }
  if (source.index) geometry.setIndex(source.index.clone());
  geometry.applyMatrix4(matrix);
  return geometry;
}
