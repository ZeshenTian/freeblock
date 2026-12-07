// Distances are measured along Mercer Street, with one lane in each direction.
import { Group } from 'three';
import { mercerVehicle } from './mercer-vehicle.js';

const start = -70, end = 11, length = end - start;
const ahead = (z, otherZ, sign) => ((otherZ - z) * sign + length) % length;

export function createStreetTraffic(street) {
  const root = new Group();
  root.name = 'Mercer traffic';
  const cars = Array.from({ length: 6 }, (_, i) => {
    const sign = i % 2 ? 1 : -1;
    const model = mercerVehicle(street, ['veh_nyc_yellow_taxi','veh_sedan_dark_west','veh_coupe_crimson_east'][i % 3], 3.7, 1.65);
    root.add(model.group);
    model.group.position.set(-sign * 1.7, -0.16, -48 + Math.floor(i / 2) * 24 + (i % 2) * 4);
    model.group.rotation.y = sign > 0 ? 0 : Math.PI;
    return { model, sign, pos: model.group.position, speed: 3, jam: false };
  });
  const lamps = new Set();
  street.traverse(node => {
    for (const material of [].concat(node.material || [])) {
      if (/^emissive_traffic_(red|green)$/.test(material.name)) lamps.add(material);
    }
  });
  let clock = 0;
  function step(dt, player, pedestrians = []) {
    clock += dt;
    const red = clock % 18 > 13;
    for (const lamp of lamps) {
      lamp.emissiveIntensity = (lamp.name === 'emissive_traffic_red') === red ? 2.4 : 0;
    }
    for (const car of cars) {
      const {pos, sign} = car;
      let gap = Infinity;
      let cause = false;
      function obstacle(distance, fromPlayer = false) {
        if (distance < gap) { gap = distance; cause = fromPlayer; }
      }
      if (player) {
        const angle = player.yaw || 0;
        const lateral = Math.abs(Math.sin(angle)) * 1.9 + Math.abs(Math.cos(angle)) * .85;
        const extent = Math.abs(Math.cos(angle)) * 1.9 + Math.abs(Math.sin(angle)) * .85;
        const d = (player.position.z - pos.z) * sign;
        if (Math.abs(player.position.x - pos.x) < .86 + lateral && d >= -extent) obstacle(d - extent - 1.9, true);
      }
      for (const p of pedestrians) {
        const d = (p.z - pos.z) * sign;
        if (Math.abs(p.x - pos.x) < 1.18 && d >= 0) obstacle(d - 2.2);
      }
      for (const other of cars) {
        if (other !== car && other.sign === sign) obstacle(ahead(pos.z, other.pos.z, sign) - 3.8, other.jam);
      }
      if (red) {
        for (const center of [-21, 5]) {
          const crossing = (center - 1.4 * sign - pos.z) * sign;
          if (crossing > 0) obstacle(crossing - 2);
        }
      }
      const target = Math.max(0, Math.min(4.2, (gap - 1) * 1.8));
      const braking = target < car.speed || target < .2;
      car.speed += Math.sign(target - car.speed) * Math.min(Math.abs(target - car.speed), dt * (braking ? 8 : 2.5));
      car.jam = cause && car.speed < .22;
      const distance = Math.min(car.speed * dt, Math.max(0, gap - .8));
      pos.z = start + ((pos.z - start + distance * sign + length) % length);
      car.model.tailMat.emissiveIntensity = braking ? 3 : .28;
    }
  }
  return {
    root, step,
    isBlocked(x, z, radius = .35) {
      return cars.some(({pos}) => Math.abs(pos.x - x) < .83 + radius && Math.abs(pos.z - z) < 1.85 + radius);
    },
    stats() {
      return { blocked: cars.filter(c => c.jam).length, cars: cars.map(c => ({x:c.pos.x,z:c.pos.z,speed:c.speed,direction:c.sign})) };
    },
    dispose() { for (const car of cars) car.model.dispose(); root.removeFromParent(); },
  };
}
