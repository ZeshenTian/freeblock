import { Vector3 } from 'three';

export function keepApronCuffSkin(entry) {
  const { assembler } = entry;
  const top = assembler.parts.get('top');
  if (top?.item.id !== 'shop-apron' || top.variant === entry.apronVariant) return;
  if (!entry.apronVariant) {
    const skeleton = assembler.skeleton;
    const bindPosition = name => {
      const index = skeleton.bones.findIndex(bone => bone.name === name);
      return new Vector3().setFromMatrixPosition(skeleton.boneInverses[index].clone().invert());
    };
    const arms = ['left', 'right'].map(side => {
      const start = bindPosition(side + 'UpperArm');
      const axis = bindPosition(side + 'LowerArm').sub(start);
      return { start, projection: axis.divideScalar(axis.lengthSq()) };
    });
    const keep = new Set(), position = new Vector3();
    for (const mesh of assembler.body) {
      const attrs = mesh.geometry.attributes;
      if (!attrs._bodyindex) continue;
      for (let vertex = 0; vertex < attrs.position.count; vertex++) {
        const region = assembler.catalog.regions[Math.round(attrs._bodyregion.getX(vertex))];
        if (region !== 'upperArms' && region !== 'forearms') continue;
        position.fromBufferAttribute(attrs.position, vertex);
        const { start, projection } = arms[position.x >= 0 ? 0 : 1];
        // The shortened sleeve ends above the elbow in bind pose.
        if (position.sub(start).dot(projection) > .58) keep.add(Math.round(attrs._bodyindex.getX(vertex)));
      }
    }
    const hideVertexRanges = [];
    for (const [first, last] of top.variant.hideVertexRanges) {
      for (let id = first; id <= last; id++) {
        if (keep.has(id)) continue;
        const previous = hideVertexRanges.at(-1);
        if (previous?.[1] === id - 1) previous[1] = id;
        else hideVertexRanges.push([id, id]);
      }
    }
    entry.apronVariant = { ...top.variant, hideVertexRanges };
  }
  top.variant = entry.apronVariant;
  assembler.refresh();
}
