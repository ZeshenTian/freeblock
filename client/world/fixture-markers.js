import { Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';

export function createFixtureMarkers(manifest) {
  const group = new Group();
  group.visible = false;
  const ring = new RingGeometry(0.23, 0.26, 40);
  const targets = new Set(manifest.interactions.map(item => item.target));
  for (const landmark of manifest.landmarks.filter(item => targets.has(item.node))) {
    for (const point of landmark.approachPoints) {
      const mesh = new Mesh(ring, new MeshBasicMaterial({
        color: 0x90e5c0, transparent: true, opacity: 0.45, depthWrite: false,
      }));
      mesh.name = landmark.node;
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(point.x, point.y + 0.04, point.z);
      group.add(mesh);
    }
  }
  return {
    group,
    update(active, nearest, time) {
      group.visible = active;
      if (!active) return;
      for (const mesh of group.children) {
        mesh.material.opacity = mesh.name === nearest ? 0.75 + Math.sin(time * 5) * 0.2 : 0.45;
      }
    },
    dispose() {
      group.removeFromParent();
      for (const mesh of group.children) mesh.material.dispose();
      ring.dispose();
    },
  };
}
