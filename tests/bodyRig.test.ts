import { describe, expect, it } from 'vitest';
import { Bone, BoxGeometry, Group, Mesh, MeshBasicMaterial, Quaternion, Vector3, type Object3D } from 'three';
import { BodyRig, restDrive, type RigDrive } from '../src/render3d/bodyRig';

/**
 * A minimal KayKit-like skeleton: root → hips → spine → chest → head, with a cape on the chest and
 * a hat on the head (each with an outline-style sibling shell). `hipsTilt` rotates the hips the way
 * an exported rig often carries a bone-axis rotation, so additive turns must be converted.
 */
function figure(hipsTilt = 0): {
  root: Group;
  head: Bone;
  chest: Bone;
  cape: Mesh;
  capeHull: Mesh;
  hat: Mesh;
} {
  const root = new Group();
  const rootBone = new Bone();
  rootBone.name = 'root';
  const hips = new Bone();
  hips.name = 'hips';
  hips.position.set(0, 0.4, 0);
  hips.rotation.x = hipsTilt;
  const spine = new Bone();
  spine.name = 'spine';
  spine.position.set(0, 0.2, 0);
  spine.rotation.x = -hipsTilt;
  const chest = new Bone();
  chest.name = 'chest';
  chest.position.set(0, 0.2, 0);
  const head = new Bone();
  head.name = 'head';
  head.position.set(0, 0.3, 0);
  root.add(rootBone);
  rootBone.add(hips);
  hips.add(spine);
  spine.add(chest);
  chest.add(head);
  const geo = new BoxGeometry(0.4, 0.6, 0.05);
  const cape = new Mesh(geo, new MeshBasicMaterial());
  cape.name = 'Knight_Cape';
  cape.position.set(0, 0.24, 0);
  const capeHull = new Mesh(geo, new MeshBasicMaterial());
  capeHull.position.copy(cape.position);
  (capeHull.userData as { outline?: boolean }).outline = true;
  chest.add(cape, capeHull);
  const hat = new Mesh(new BoxGeometry(0.3, 0.4, 0.3), new MeshBasicMaterial());
  hat.name = 'Mage_Hat';
  hat.position.set(0, 0.5, 0);
  head.add(hat);
  root.updateMatrixWorld(true);
  return { root, head, chest, cape, capeHull, hat };
}

/** A point ahead of the head, in the model's frame (root has no transform). */
function headAhead(head: Object3D): Vector3 {
  head.updateWorldMatrix(true, false);
  return head.localToWorld(new Vector3(0, 0, 1));
}
function headPos(head: Object3D): Vector3 {
  head.updateWorldMatrix(true, false);
  return head.getWorldPosition(new Vector3());
}

/** Run frames the way the view does: restore, (the mixer would write here), update. */
function run(rig: BodyRig, seconds: number, drive: Partial<RigDrive> = {}, dt = 1 / 60): void {
  const d = { ...restDrive(), ...drive };
  for (let t = 0; t < seconds; t += dt) {
    rig.restore();
    d.time += dt;
    rig.update(dt, d);
  }
}

describe('body rig', () => {
  it('needs the spine, chest and head bones', () => {
    expect(BodyRig.create(new Group(), 0)).toBeNull();
    expect(BodyRig.create(figure().root, 0)).not.toBeNull();
  });

  it('adds nothing at rest and never accumulates on the bones', () => {
    const f = figure();
    const before = f.head.quaternion.clone();
    const rig = BodyRig.create(f.root, 0);
    if (!rig) throw new Error('no rig');
    run(rig, 2);
    expect(f.head.quaternion.angleTo(before)).toBeLessThan(1e-6);
  });

  it('snaps the head away from a frontal blow, then settles back', () => {
    const f = figure();
    const rig = BodyRig.create(f.root, 0);
    if (!rig) throw new Error('no rig');
    const rest = headPos(f.head);
    rig.kick(-0.2, 0, 0); // struck from the front: lean back
    let peak = 0;
    let peakAt = 0;
    const d = restDrive();
    for (let i = 1; i <= 90; i++) {
      rig.restore();
      d.time = i / 60;
      rig.update(1 / 60, d);
      const back = rest.z - headPos(f.head).z;
      if (back > peak) {
        peak = back;
        peakAt = i / 60;
      }
    }
    // Crisp: well under a fifth of a second to the peak; and clearly visible.
    expect(peak).toBeGreaterThan(0.05);
    expect(peakAt).toBeLessThan(0.2);
    // Settled after a second and a half.
    expect(headPos(f.head).distanceTo(rest)).toBeLessThan(0.005);
  });

  it('tips the body to its right when struck from its left', () => {
    const f = figure();
    const rig = BodyRig.create(f.root, 0);
    if (!rig) throw new Error('no rig');
    const rest = headPos(f.head);
    rig.kick(0, 0.2, 0);
    run(rig, 0.08);
    // The unit's right is -x for a model facing +z.
    expect(headPos(f.head).x).toBeLessThan(rest.x - 0.02);
  });

  it('turns the head toward what it watches, in the model frame, whatever the bone axes', () => {
    for (const tilt of [0, -Math.PI / 2]) {
      const f = figure(tilt);
      const rig = BodyRig.create(f.root, 0);
      if (!rig) throw new Error('no rig');
      const restAhead = headAhead(f.head).sub(headPos(f.head));
      run(rig, 1.5, { lookYaw: 0.6, look: 1 });
      const ahead = headAhead(f.head).sub(headPos(f.head));
      // Turned to its left (+x), by about the clamped look, and still level.
      expect(ahead.x - restAhead.x).toBeGreaterThan(0.4);
      expect(Math.abs(ahead.y - restAhead.y)).toBeLessThan(0.05);
    }
  });

  it('does not stack the layer when updated twice without a restore', () => {
    const a = figure();
    const b = figure();
    const ra = BodyRig.create(a.root, 0);
    const rb = BodyRig.create(b.root, 0);
    if (!ra || !rb) throw new Error('no rig');
    const d: RigDrive = { ...restDrive(), lookYaw: 0.5, look: 1, coil: 0.2, time: 1 };
    ra.update(1 / 60, d);
    rb.update(1 / 60, d);
    rb.update(0, d); // e.g. a skip to the end places the unit again in the same frame
    expect(a.chest.quaternion.angleTo(b.chest.quaternion)).toBeLessThan(1e-6);
    expect(a.head.quaternion.angleTo(b.head.quaternion)).toBeLessThan(1e-6);
  });

  it('trails a cape behind a running unit and keeps its outline shell with it', () => {
    const f = figure();
    const rig = BodyRig.create(f.root, 0);
    if (!rig) throw new Error('no rig');
    const hem = (): Vector3 => {
      f.cape.updateWorldMatrix(true, false);
      return f.cape.localToWorld(new Vector3(0, -0.6, 0));
    };
    const restHem = hem();
    run(rig, 3, { run: 1 });
    // The hem swings back (-z) and up.
    expect(hem().z).toBeLessThan(restHem.z - 0.15);
    expect(hem().y).toBeGreaterThan(restHem.y);
    expect(f.capeHull.quaternion.angleTo(f.cape.quaternion)).toBeLessThan(1e-6);
  });

  it('never swings a cape into the body', () => {
    const f = figure();
    const rig = BodyRig.create(f.root, 0);
    if (!rig) throw new Error('no rig');
    const restQ = f.cape.quaternion.clone();
    // A blow from behind pitches the body forward and flicks the cape toward it.
    rig.kick(0.3, 0, 0);
    let worst = 0;
    const d = restDrive();
    for (let i = 0; i < 60; i++) {
      rig.restore();
      d.time = i / 60;
      rig.update(1 / 60, d);
      // Signed forward swing about x relative to rest.
      const rel = restQ.clone().invert().multiply(f.cape.quaternion);
      const angle = 2 * Math.atan2(rel.x, rel.w);
      worst = Math.min(worst, angle);
    }
    expect(worst).toBeGreaterThanOrEqual(-0.061);
  });

  it('wobbles a soft hat on a blow and brings it back', () => {
    const f = figure();
    const restQ = f.hat.quaternion.clone();
    const rig = BodyRig.create(f.root, 0);
    if (!rig) throw new Error('no rig');
    rig.kick(-0.2, 0, 0);
    run(rig, 0.1);
    expect(f.hat.quaternion.angleTo(restQ)).toBeGreaterThan(0.03);
    run(rig, 3);
    expect(f.hat.quaternion.angleTo(restQ)).toBeLessThan(0.01);
  });

  it('leaves helmets alone', () => {
    const f = figure();
    f.hat.name = 'Knight_Helmet';
    const restQ = new Quaternion().copy(f.hat.quaternion);
    const rig = BodyRig.create(f.root, 0);
    if (!rig) throw new Error('no rig');
    rig.kick(-0.3, 0.2, 0);
    run(rig, 0.2);
    expect(f.hat.quaternion.angleTo(restQ)).toBe(0);
  });
});
