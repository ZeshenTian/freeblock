import { zoneBounds } from './world-zones.js';

const line = (ctx, x1, y1, x2, y2) => {
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
};

export function createRadarMinimap(canvas) {
  const ctx = canvas?.getContext?.('2d');
  let world = {}, time = 0, stats = { rendered: false }, disposed = false;
  const pulses = [];

  return {
    setWorld(next) {
      world = next;
      pulses.length = 0;
    },
    pulse(position, type = 'event') {
      if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z)) return;
      pulses.push({ position: { ...position }, type, born: time });
      if (pulses.length > 8) pulses.shift();
    },
    render(dt, { position, yaw = 0, traffic = [], npcs = [] } = {}) {
      if (!ctx || disposed || !Number.isFinite(position?.x) || !Number.isFinite(position?.z)) return;
      time += Math.max(0, dt || 0);
      const size = canvas.clientWidth || 168;
      const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
      const pixels = Math.round(size * ratio);
      if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const mid = size / 2;
      const radius = mid - 3;
      const { roadGraph = {}, roomSlots = [], zones = [], walkBounds = {} } = world;
      const side = Math.max(walkBounds.maxX - walkBounds.minX || 48, walkBounds.maxZ - walkBounds.minZ || 48);
      const scale = radius / Math.min(48, Math.max(19, side * .41));
      const project = p => ({ x: mid + (p.x - position.x) * scale, y: mid + (p.z - position.z) * scale });
      const nodes = new Map((roadGraph.nodes ?? []).map(node => [node.id, project(node)]));
      const vehicles = traffic.cars ?? traffic;
      const visible = p => Math.hypot(p.x - mid, p.y - mid) <= radius;
      function dot(p, r, color) {
        if (!visible(p)) return false;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        return true;
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(mid, mid, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#111d23';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = '#28414a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(mid, mid, radius * .54, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      for (const { from, to } of roadGraph.edges ?? []) {
        const a = nodes.get(from), b = nodes.get(to);
        if (a && b) line(ctx, a.x, a.y, b.x, b.y);
      }
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(4, scale * 8.4);
      ctx.strokeStyle = '#31464d';
      ctx.stroke();
      ctx.lineWidth = Math.max(1, scale * .65);
      ctx.strokeStyle = '#527076';
      ctx.stroke();

      ctx.setLineDash([3, 2]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#efa16e';
      ctx.fillStyle = 'rgba(232,120,63,0.18)';
      for (const zone of zones) {
        const bounds = zoneBounds(zone);
        const min = project({ x: bounds.minX, z: bounds.minZ });
        const max = project({ x: bounds.maxX, z: bounds.maxZ });
        ctx.fillRect(min.x, min.y, max.x - min.x, max.y - min.y);
        ctx.strokeRect(min.x, min.y, max.x - min.x, max.y - min.y);
      }
      ctx.setLineDash([]);

      const roomPoints = roomSlots.map(room => {
        const slot = room.slot ?? room;
        const p = project(room.entry?.position ?? slot.position ?? slot);
        const canSee = dot(p, 4.2, /bank/.test(slot.id) ? '#f0bd72' : '#78bcb6');
        if (canSee) dot(p, 1.5, '#14242a');
        return { id: slot.id, ...p, visible: canSee };
      });
      let trafficCount = 0;
      for (const car of vehicles) {
        if (dot(project(car.position ?? car), 2.25, car.jam ? '#ffa36e' : '#8da4a4')) trafficCount++;
      }
      const npcPoints = npcs.map(npc => {
        const p = project(npc.position ?? npc);
        const reacting = npc.state === 'react_to_horn_or_alarm';
        const canSee = dot(p, 3.2, reacting ? '#ff9d67' : npc.inShop ? '#e4bcfb' : '#bfe7a7');
        return { id: npc.id, state: npc.state, ...p, visible: canSee };
      });

      while (pulses.length && time - pulses[0].born > 1.25) pulses.shift();
      for (const event of pulses) {
        const p = project(event.position);
        const age = (time - event.born) / 1.25;
        ctx.globalAlpha = (1 - age) * .8;
        ctx.strokeStyle = /alarm/.test(event.type) ? '#ff875d' : '#9dd9d2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4 + age * 30, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      ctx.translate(mid, mid);
      ctx.rotate(-yaw);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius * .86, -Math.PI / 2 - .42, -Math.PI / 2 + .42);
      ctx.closePath();
      ctx.fillStyle = 'rgba(154,222,204,0.12)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(5.2, 6);
      ctx.lineTo(0, 3.6);
      ctx.lineTo(-5.2, 6);
      ctx.closePath();
      ctx.fillStyle = '#f8f6e8';
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#8db8b6';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(mid, mid, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#b5ccca';
      ctx.font = '600 10px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('N', mid, 16);

      stats = { rendered: true, width: pixels, height: pixels, roads: (roadGraph.edges ?? []).length,
        player: { x: position.x, z: position.z, yaw }, rooms: roomPoints, npcs: npcPoints,
        roomCount: roomPoints.length, npcCount: npcPoints.length, trafficCount, zoneCount: zones.length, pulseCount: pulses.length };
    },
    getStats: () => structuredClone(stats),
    dispose() {
      if (disposed) return;
      disposed = true;
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      pulses.length = 0;
    },
  };
}
