import * as T from 'three';

// Rounded, articulated figures for the portable street diagram.
const colors = {
  Marta: ['#fff6dc', '#a96135', '#673325', '#d59750'],
  Gino: ['#9da6a7', '#465367', '#dde3db', '#f4cf79'],
  Leo: ['#dda160', '#384457', '#522720', '#447064'],
  Gabriella: ['#b84331', '#eae4c6', '#823d23', '#d88446'],
  Arturo: ['#2c7976', '#2d4d61', '#624238', '#386a68'],
  Bianca: ['#efe6c8', '#41648d', '#29212b', '#ad5148'],
};
const sphere = new T.SphereGeometry(1, 20, 16);
const mats = new Map();
function group(parent, x, y, z) {
  const part = new T.Group();
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}
function oval(parent, color, x, y, z, w, h = w, d = w) {
  if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.76 }));
  const m = new T.Mesh(sphere, mats.get(color));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function figure(scene, id) {
  const [coat, legs, hair, hat] = colors[id],
    skin = '#efad7c',
    boots = '#553b36',
    black = '#291e26';
  const marta = id === 'Marta',
    leo = id === 'Leo',
    gino = id === 'Gino',
    editor = id === 'Bianca',
    post = id === 'Arturo';
  const root = group(scene, 0, 0, 0),
    body = group(root, 0, 0.57, 0);
  const left = [],
    right = [];
  oval(body, coat, 0, 0.155, 0, 0.252, 0.35, 0.193);
  oval(body, '#fff3ca', 0, 0.406, 0.015, 0.204, 0.062, 0.177);
  const head = group(body, 0, 0.78, 0);
  oval(head, skin, 0, 0, 0, 0.367, 0.366, 0.35);
  oval(head, hair, 0, 0.074, -0.056, 0.405, 0.392, 0.366);
  oval(head, hair, -0.116, 0.23, 0.21, 0.26, 0.119, 0.119).rotation.z = 0.36;
  oval(head, hair, 0.19, 0.199, 0.213, 0.172, 0.115, 0.088).rotation.z = -0.55;
  if (marta || editor) oval(head, hair, 0, -0.08, -0.378, 0.177, 0.33, 0.175).rotation.x = -0.38;
  if (gino || marta) {
    oval(head, hat, 0, 0.42, -0.018, 0.376, 0.18, 0.37);
    oval(head, '#954831', 0, 0.356, -0.018, 0.392, 0.123, 0.38);
    oval(head, '#ffde98', 0, 0.286, 0.025, 0.528, 0.043, 0.522);
  } else if (leo || post) {
    oval(head, hat, 0, 0.348, 0, 0.426, 0.164, 0.41).rotation.z = 0.11;
    oval(head, hat, 0, 0.275, 0.27, 0.29, 0.037, 0.217);
  } else if (!editor) oval(head, hair, 0, 0.319, -0.27, 0.222, 0.207, 0.215);
  for (const side of [-1, 1]) {
    const leg = group(root, 0.109 * side, 0.54, 0),
      arm = group(body, side * 0.226, 0.353, 0);
    (side === -1 ? left : right).push(leg, arm);
    oval(leg, legs, 0, -0.195, 0, 0.101, 0.27, 0.114);
    oval(leg, boots, 0, -0.461, 0.036, 0.113, 0.083, 0.17);
    oval(arm, coat, 0, -0.119, 0, 0.096, 0.19, 0.097);
    oval(arm, skin, 0, -0.316, 0.018, 0.079, 0.117, 0.093);
    oval(head, skin, 0.349 * side, 0, -0.02, 0.07, 0.09, 0.05);
    oval(head, '#e88566', side * 0.215, -0.082, 0.276, 0.056, 0.029, 0.014).rotation.y = 0.59 * side;
    oval(head, black, side * 0.133, 0.008, 0.32, 0.026, 0.048, 0.026);
    if (gino || editor) {
      const rim = new T.Mesh(new T.TorusGeometry(0.092, 0.012, 6, 24), mats.get(black));
      rim.position.set(side * 0.118, 0.017, 0.35);
      head.add(rim);
      if (editor) oval(head, black, side * 0.118, 0.017, 0.35, 0.092, 0.092, 0.019);
    }
  }
  if (gino || editor) oval(head, black, 0, 0.032, 0.35, 0.033, 0.014, 0.013);
  if (gino) oval(head, hair, 0, -0.095, 0.339, 0.092, 0.034, 0.036);
  else oval(head, boots, 0, -0.12, 0.333, 0.036, 0.011, 0.009);
  for (let k = 0; k < 3; k++) oval(body, '#f7d393', 0, 0.296 - 0.105 * k, 0.19, 0.022);
  if (post || marta) {
    oval(body, '#9c512c', 0, 0.216, -0.192, 0.207, 0.26, 0.129);
    oval(body, '#cb6a2d', 0, 0.289, -0.263, 0.192, 0.128, 0.06);
    for (const side of [-1, 1]) oval(body, '#913d27', side * 0.149, 0.274, 0.115, 0.022, 0.155, 0.031);
  }
  const bread = group(body, 0, 0.151, 0.326);
  oval(bread, '#f3bb66', 0, 0, 0, 0.241, 0.134, 0.126);
  for (const x of [-0.105, 0, 0.105]) oval(bread, '#ac5727', x, 0.1, 0.048, 0.019, 0.035, 0.066).rotation.y = 0.4;
  const camera = group(body, 0, 0.25, 0.212);
  oval(camera, '#404448', 0, 0, 0, 0.145, 0.098, 0.063);
  oval(camera, '#91aea3', 0, 0, 0.075, 0.079);
  oval(camera, '#172f34', 0, 0, 0.115, 0.054);
  const cursor = new T.Mesh(
    new T.RingGeometry(0.397, 0.45, 56),
    new T.MeshBasicMaterial({ color: 0xfffce1, side: T.DoubleSide }),
  );
  cursor.rotation.x = -Math.PI / 2;
  cursor.position.y = 0.022;
  root.add(cursor);
  return (actor, y, t, watch) => {
    const { p, phase, moving } = actor,
      job = p.task;
    cursor.visible = watch;
    root.position.set(actor.x, y, actor.z);
    root.rotation.y = actor.yaw;
    const swing = moving ? Math.sin(phase) : 0;
    body.position.y = 0.57 + 0.015 * Math.sin(t * 2.6) + 0.03 * Math.abs(swing);
    head.rotation.z = 0.034 * Math.cos(t * 2.8);
    const holding = p.carrying || (gino && p.fed && job.face === 'Marta') || (job.baking && job.arrived);
    bread.visible = !!holding;
    const shoot = marta && job.place === 'portrait' && job.arrived;
    camera.visible = marta && !holding;
    camera.position.y = shoot ? 0.749 : 0.22;
    camera.position.z = shoot ? 0.393 : 0.21;
    const speaking = p.said?.end > t;
    left[0].rotation.x = swing * 0.6;
    right[0].rotation.x = -swing * 0.6;
    left[1].rotation.x = shoot ? -2.28 : holding ? -1.1 : -swing * 0.54;
    right[1].rotation.x = shoot ? -2.28 : holding ? -1.1 : speaking && !moving ? -2.42 : swing * 0.54;
    right[1].rotation.z = speaking && !moving && !holding ? 0.42 + 0.22 * Math.cos(t * 11) : 0;
  };
}
