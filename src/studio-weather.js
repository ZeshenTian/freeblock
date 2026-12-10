import { BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';

// A single camera-local particle field keeps precipitation independent of map size.
export function createWeatherField(scene) {
  const count = 1100,
    extent = 58;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < positions.length; i++) positions[i] = Math.random() * extent - extent / 2;
  const geometry = new BufferGeometry();
  const attribute = new BufferAttribute(positions, 3);
  geometry.setAttribute('position', attribute);
  const material = new PointsMaterial({ size: 0.07, transparent: true, opacity: 0.66, depthWrite: false });
  const field = new Points(geometry, material);
  field.frustumCulled = false;
  scene.add(field);
  let snow = false;
  return {
    set(preset) {
      snow = /snow|blizzard/.test(preset);
      field.visible = snow || preset === 'night_rain' || preset === 'dusk_wet';
      material.color.set(snow ? 0xf7fcff : 0xbacbdd);
      material.size = snow ? 0.12 : 0.048;
    },
    step(dt, camera) {
      if (!field.visible) return;
      field.position.copy(camera.position);
      for (let i = 0; i < count; i++) {
        const offset = i * 3;
        positions[offset + 1] -= dt * (snow ? 2.4 : 14);
        positions[offset] += dt * (snow ? 1.8 : 0.7);
        if (positions[offset + 1] < -extent / 2) positions[offset + 1] += extent;
        if (positions[offset] > extent / 2) positions[offset] -= extent;
      }
      attribute.needsUpdate = true;
    },
    dispose() {
      field.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
