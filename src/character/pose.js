import { Vector3, Quaternion } from 'three';

// Solve directions in world space so both rigs retain their authored bone roll.
export function poseFor(scene) {
  const original = new Map();
  const start = new Vector3(),
    end = new Vector3(),
    q = new Quaternion(),
    parent = new Quaternion();
  for (const k of ['left', 'right']) {
    for (const bone of [
      'UpperArm',
      'LowerArm',
      'UpperLeg',
      'LowerLeg',
      'Foot',
      'Hand',
      'ThumbProximal',
      'IndexProximal',
      'LittleProximal',
      'RingProximal',
      'MiddleProximal',
    ]) {
      const o = scene.getObjectByName(k + bone);
      original.set(o, o.quaternion.clone());
    }
  }
  const hips = scene.getObjectByName('hips');
  const chest = scene.getObjectByName('chest');
  const neutral = hips.position.clone();
  original.set(hips, hips.quaternion.clone());
  original.set(chest, chest.quaternion.clone());
  const head = scene.getObjectByName('head');
  original.set(head, head.quaternion.clone());
  return (stance = 0, values) => {
    for (const [o, q] of original) o.quaternion.copy(q);
    hips.position.copy(neutral);
    scene.rotation.y = stance === 3 ? -0.31 : 0;
    if (stance === 3) {
      head.rotateY(0.39);
      head.rotateZ(-0.069);
    }
    // Settle on one leg. Counter-rotate the chest so the head stays level.
    if (stance === 0) {
      hips.rotateZ(0.031);
      chest.rotateZ(-0.05);
      head.rotateZ(0.019);
      hips.position.x += 0.005;
    }
    scene.updateMatrixWorld(true);
    for (const side of ['left', 'right']) {
      const sign = side === 'left' ? 1 : -1;
      function aim(bone, child, x, y, z) {
        const b = scene.getObjectByName(side + bone);
        b.getWorldPosition(start);
        scene.getObjectByName(side + child).getWorldPosition(end);
        q.setFromUnitVectors(end.sub(start).normalize(), new Vector3(x * sign, y, z).normalize());
        b.parent.getWorldQuaternion(parent);
        q.multiply(parent).premultiply(parent.invert());
        b.quaternion.premultiply(q);
        b.updateWorldMatrix(false, true);
      }
      if (stance === 2) continue;
      const room = Math.max(0, values.weight * 0.12 + values.hip * 0.145 - values.shoulderWidth * 0.064);
      function twist(bone, axis, angle) {
        const joint = scene.getObjectByName(side + bone);
        joint.parent.getWorldQuaternion(parent);
        q.setFromAxisAngle(axis, sign * angle);
        q.multiply(parent).premultiply(parent.invert());
        joint.quaternion.premultiply(q);
        joint.updateWorldMatrix(false, true);
      }
      const turn = stance === 3,
        rest = stance === 0;
      aim(
        'UpperArm',
        'LowerArm',
        (rest ? 0.273 + sign * 0.024 : 0.266) + room,
        -1,
        turn ? -0.09 + 0.134 * sign : -0.116 + sign * 0.054
      );
      aim('LowerArm', 'Hand', turn ? 0.045 : 0.057, -1, turn ? 0.21 + 0.138 * sign : 0.32 - sign * 0.053);
      twist('Hand', new Vector3(0, 1, 0), 0.35);
      twist('ThumbProximal', new Vector3(0, 0, 1), 0.42);
      aim('Hand', 'MiddleProximal', 0.016, -1, 0.181);
      const palmAxis = new Vector3(0.33 * sign, 0, 0.94).normalize();
      twist('LittleProximal', palmAxis, -0.23);
      twist('RingProximal', palmAxis, -0.17);
      twist('MiddleProximal', palmAxis, -0.093);
      twist('IndexProximal', palmAxis, -0.052);
      aim(
        'UpperLeg',
        'LowerLeg',
        stance === 1 && sign === 1 ? 0.16 : rest ? -0.063 + sign * 0.036 : -0.035,
        -1,
        turn ? 0.09 + 0.15 * sign : rest ? 0.132 + sign * 0.094 : 0.073
      );
      aim(
        'LowerLeg',
        'Foot',
        stance === 1 && sign === 1 ? 0.19 : rest ? -0.013 - sign * 0.047 : -0.023,
        -1,
        turn ? -0.06 + 0.143 * sign : rest ? -0.072 + sign * 0.043 : -0.065
      );
      aim('Foot', 'Toes', rest ? 0.21 + sign * 0.09 : 0.12, -0.34, 1);
    }
  };
}
