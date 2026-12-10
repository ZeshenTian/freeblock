import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { generateTown } from '../client/world/town-generator.js';
import { createRoomSlotAdapter } from '../client/world/room-slot-adapter.js';
import { createRoadTrafficGraph } from '../client/world/road-traffic-graph.js';
import { mercerVehicle } from '../client/world/mercer-vehicle.js';
import { createWalking } from '../client/world/mercer/walking.js';
import { createWalkGrid } from '../client/world/walk-grid.js';
import { colliderProxy } from '../client/world/collider-bvh.js';
import { disposeModelAssets } from '../client/world/dispose-assets.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export async function compileTown(blueprint, warn, { requiredSlot, language } = {}) {
  const town = generateTown(blueprint, { language });
  const { root, walkBounds: bounds } = town;
  let native, walking, grid, traffic, vehicle;
  const collision = new Group();
  const material = new MeshBasicMaterial();
  const boxes = [];
  function box(x, y, z, w, h, d) {
    const mesh = new Mesh(new BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    collision.add(mesh);
    boxes.push(mesh);
    return mesh;
  }
  const floor = box(
    (bounds.minX + bounds.maxX) / 2,
    -0.12,
    (bounds.minZ + bounds.maxZ) / 2,
    bounds.maxX - bounds.minX,
    0.24,
    bounds.maxZ - bounds.minZ,
  );
  floor.position.y -= 0.16;
  for (const surface of town.groundSurfaces ?? []) {
    if (surface.maxY <= -0.16) continue;
    const mesh = box(
      (surface.minX + surface.maxX) / 2,
      surface.maxY - 0.08,
      (surface.minZ + surface.maxZ) / 2,
      surface.maxX - surface.minX,
      0.16,
      surface.maxZ - surface.minZ,
    );
    mesh.userData.ciwStreetGround = true;
  }
  floor.userData.ciwStreetGround = true;
  const rooms = createRoomSlotAdapter({ root, roomSlots: town.roomSlots, loader });
  function dispose() {
    walking?.dispose();
    traffic?.dispose();
    vehicle?.dispose();
    rooms.dispose();
    if (native) {
      native.removeFromParent();
      disposeModelAssets(native);
    }
    boxes.forEach((mesh) => mesh.geometry.dispose());
    material.dispose();
    town.dispose();
    root.removeFromParent();
  }
  try {
    if (blueprint.baseLayout === 'mercer_flagship') {
      native = (await loader.loadAsync('./worlds/assets/mercer/mod_base_street.glb')).scene;
      native.traverse((m) => {
        if (/^proxy_/.test(m.name)) m.visible = false;
      });
      root.add(native);
    }
    for (const slot of town.roomSlots.filter((s) => s.url)) {
      try {
        await rooms.attach(slot.id, slot.url, slot.profile);
      } catch (error) {
        if (requiredSlot === slot.id) throw error;
        warn(error.message);
      }
    }
    for (const b of town.buildingColliders) {
      if (b.slotId && rooms.get(b.slotId)) continue;
      box(
        (b.minX + b.maxX) / 2,
        (b.minY + b.maxY) / 2,
        (b.minZ + b.maxZ) / 2,
        b.maxX - b.minX,
        b.maxY - b.minY,
        b.maxZ - b.minZ,
      );
    }
    root.updateMatrixWorld(true);
    collision.updateMatrixWorld(true);
    const modules = [{ id: 'generated', root: collision }];
    if (native) modules.push({ id: 'mod_base_street', root: native });
    for (const room of rooms.values()) {
      modules.push({ id: 'room', root: room.root });
    }
    walking = await createWalking({ root, modules });
    const pickMeshes = [...boxes, ...rooms.values().flatMap(room => room.collisionMeshes)];
    native?.traverseVisible(mesh => {
      if (mesh.isMesh && !mesh.isSkinnedMesh && mesh.geometry.getAttribute('position')) pickMeshes.push(mesh);
    });
    const proxies = pickMeshes.map((mesh) => {
      const proxy = colliderProxy(mesh);
      proxy.matrixWorld.copy(mesh.matrixWorld);
      return proxy;
    });
    grid = createWalkGrid(
      [floor],
      {
        raycastGround: (x, z, y, far) => walking.floorAt(x, z, y, far),
        hasBodyClearance: (point, r, h) => !walking.blocks(point, r, h),
      },
      { gridCellSize: 0.6 },
    );
    traffic = createRoadTrafficGraph(town.roadGraph, {
      street: native,
      count: blueprint.spawns.trafficCount,
    });
    vehicle = mercerVehicle(native);
    root.add(traffic.root, vehicle.group);
    return { ...town, blueprint, loader, rooms, walking, grid, proxies, traffic, vehicle, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
