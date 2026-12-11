// Builds public/models/avatar.glb from Quaternius' Universal Animation Library
// (Standard, CC0): https://quaternius.itch.io/universal-animation-library
//
//   node scripts/build-mannequin.mjs <UAL1_Standard.glb> <out.glb>
//
// Keeps five of the library's clips under the names the page uses, authors a
// Wave clip (the free version has none) on top of the idle, and restyles the
// two materials. Compression is a separate step (see the `avatar` npm script).
import { NodeIO } from '@gltf-transform/core';
import { prune, resample, dedup } from '@gltf-transform/functions';

const [src, out] = process.argv.slice(2);
if (!src || !out) {
  console.error('usage: node scripts/build-mannequin.mjs <UAL1_Standard.glb> <out.glb>');
  process.exit(1);
}

// Library clip -> page clip.
const KEEP = {
  Idle_Loop: 'Idle',
  Swim_Idle_Loop: 'Swim', // only its legs are used, for Float
  Jump_Loop: 'Fall',
  Roll: 'Tumble',
  Jump_Land: 'Land',
};

// Materials: a golden ceramic body with electric-violet joints.
// Warm golden yellow, #FFC93C in sRGB (glTF colour factors are linear): the
// complement of the violet joints and of the purple space it falls through.
const BODY = { color: [1.0, 0.584, 0.045], roughness: 0.4, metallic: 0.0 };
const JOINTS = { color: [0.36, 0.3, 1.0], roughness: 0.3, metallic: 0.15 };

// Wave tuning (directions are in the character's own frame: right, up, forward).
const WAVE = {
  upperArm: [0.62, 0.62, 0.28], // raised out to the side, a little forward
  forearm: [0.12, 1.0, 0.22], // forearm points up from the elbow...
  sway: 0.42, // ...and swings side to side by this much
  cycles: 3, // waves per loop
  twist: -1.2, // turns the palm toward the viewer (radians about the forearm)
};

// --- tiny quaternion / vector helpers (x, y, z, w) --------------------------
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
const qnorm = (q) => {
  const l = Math.hypot(...q) || 1;
  return q.map((v) => v / l);
};
const vrot = (q, v) => {
  const p = qmul(qmul(q, [...v, 0]), qinv(q));
  return [p[0], p[1], p[2]];
};
const vadd = (a, b) => a.map((v, i) => v + b[i]);
const vsub = (a, b) => a.map((v, i) => v - b[i]);
const vscale = (a, s) => a.map((v) => v * s);
const vnorm = (a) => vscale(a, 1 / (Math.hypot(...a) || 1));
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const qaxis = (axis, ang) => {
  const s = Math.sin(ang / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(ang / 2)];
};
/** Shortest rotation taking unit vector a onto unit vector b. */
const qfromTo = (a, b) => {
  const d = vdot(a, b);
  if (d < -0.9999) {
    const ax = Math.abs(a[0]) < 0.9 ? vcross(a, [1, 0, 0]) : vcross(a, [0, 1, 0]);
    return qaxis(vnorm(ax), Math.PI);
  }
  const c = vcross(a, b);
  return qnorm([c[0], c[1], c[2], 1 + d]);
};
const qslerpish = (a, b, t) => {
  // nlerp with hemisphere fix: plenty for 30 fps keys
  const s = vdot(a, b) + a[3] * b[3] < 0 ? -1 : 1;
  return qnorm(a.map((v, i) => v * (1 - t) + b[i] * s * t));
};

// --- load ---------------------------------------------------------------------
const io = new NodeIO();
const doc = await io.read(src);
const root = doc.getRoot();
const node = (name) => {
  const n = root.listNodes().find((x) => x.getName() === name);
  if (!n) throw new Error(`missing node ${name}`);
  return n;
};

// Keep and rename the clips we use.
const anims = new Map();
for (const a of root.listAnimations()) {
  const to = KEEP[a.getName()];
  if (to) {
    a.setName(to);
    anims.set(to, a);
  } else a.dispose();
}
for (const want of Object.values(KEEP)) if (!anims.has(want)) throw new Error(`missing clip for ${want}`);

// --- sampling helpers over the Idle clip --------------------------------------
const idle = anims.get('Idle');
const track = (n, path) => idle.listChannels().find((c) => c.getTargetNode() === n && c.getTargetPath() === path);
function sample(n, path, t) {
  const ch = track(n, path);
  if (!ch) return path === 'rotation' ? n.getRotation() : n.getTranslation();
  const s = ch.getSampler();
  const times = s.getInput().getArray();
  const vals = s.getOutput().getArray();
  const k = path === 'rotation' ? 4 : 3;
  if (t <= times[0]) return Array.from(vals.slice(0, k));
  const last = times.length - 1;
  if (t >= times[last]) return Array.from(vals.slice(last * k, last * k + k));
  let i = 1;
  while (times[i] < t) i++;
  const u = (t - times[i - 1]) / (times[i] - times[i - 1]);
  const a = Array.from(vals.slice((i - 1) * k, i * k));
  const b = Array.from(vals.slice(i * k, i * k + k));
  return k === 4 ? qslerpish(a, b, u) : a.map((v, j) => v + (b[j] - v) * u);
}
const ancestors = (n) => {
  const chain = [];
  for (let p = n; p; p = p.getParentNode()) chain.unshift(p);
  return chain;
};
/** World rotation and position of a node at time t in the idle. */
function world(n, t, rest = false) {
  let q = [0, 0, 0, 1];
  let pos = [0, 0, 0];
  for (const x of ancestors(n)) {
    pos = vadd(pos, vrot(q, rest ? x.getTranslation() : sample(x, 'translation', t)));
    q = qmul(q, rest ? x.getRotation() : sample(x, 'rotation', t));
  }
  return { q, pos };
}

// The character's own frame, from its rest pose.
const upperL = node('upperarm_l');
const upperR = node('upperarm_r');
const lowerR = node('lowerarm_r');
const clavR = node('clavicle_r');
const RIGHT = vnorm(vsub(world(upperR, 0, true).pos, world(upperL, 0, true).pos));
const UP = [0, 1, 0];
const FWD = vnorm(vcross(UP, RIGHT));
const inFrame = (v) => vnorm(vadd(vadd(vscale(RIGHT, v[0]), vscale(UP, v[1])), vscale(FWD, v[2])));
console.log('frame', { RIGHT: RIGHT.map((v) => +v.toFixed(2)), FWD: FWD.map((v) => +v.toFixed(2)) });

// --- author Wave ----------------------------------------------------------------
const times = track(upperR, 'rotation').getSampler().getInput();
const tArr = times.getArray();
const D = tArr[tArr.length - 1];
const BONE = [0, 1, 0]; // bones point down their local +Y
const swingTo = (q, dir) => qmul(qfromTo(vnorm(vrot(q, BONE)), dir), q);
const upperVals = [];
const lowerVals = [];
for (const t of tArr) {
  const phase = (t / D) * Math.PI * 2 * WAVE.cycles;
  const qp = world(clavR, t).q;
  // Upper arm: swing the idle pose onto the raised direction.
  const quIdle = qmul(qp, sample(upperR, 'rotation', t));
  const qu = qmul(qfromTo(vnorm(vrot(quIdle, BONE)), inFrame(WAVE.upperArm)), quIdle);
  upperVals.push(...qnorm(qmul(qinv(qp), qu)));
  // Forearm: up from the elbow, swaying, twisted so the palm faces out.
  const qlIdle = qmul(qu, sample(lowerR, 'rotation', t));
  const f = WAVE.forearm;
  const dir = inFrame([f[0] + WAVE.sway * Math.sin(phase), f[1], f[2]]);
  let ql = qmul(qfromTo(vnorm(vrot(qlIdle, BONE)), dir), qlIdle);
  ql = qmul(qaxis(dir, WAVE.twist), ql);
  lowerVals.push(...qnorm(qmul(qinv(qu), ql)));
}

const buffer = root.listBuffers()[0];
const wave = doc.createAnimation('Wave');
for (const ch of idle.listChannels()) {
  const n = ch.getTargetNode();
  const path = ch.getTargetPath();
  let output = ch.getSampler().getOutput();
  let input = ch.getSampler().getInput();
  if (path === 'rotation' && (n === upperR || n === lowerR)) {
    input = times;
    output = doc
      .createAccessor()
      .setType('VEC4')
      .setArray(new Float32Array(n === upperR ? upperVals : lowerVals))
      .setBuffer(buffer);
  }
  const s = doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('LINEAR');
  wave.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(n).setTargetPath(path).setSampler(s));
}

// --- author Float ---------------------------------------------------------------
// Weightless drift: idle torso, swim-kick legs, both arms relaxed down and out.
const swim = anims.get('Swim');
const LEG = /^(thigh|calf|foot|ball)/;
const upperLn = node('upperarm_l');
const lowerLn = node('lowerarm_l');
const clavL = node('clavicle_l');
const FLOAT = { upper: [0.62, -0.7, 0.18], fore: [0.35, -0.55, 0.55], drift: 0.12 };
const armVals = new Map([[upperR, []], [lowerR, []], [upperLn, []], [lowerLn, []]]);
for (const t of tArr) {
  const ph = (t / D) * Math.PI * 2;
  for (const [side, clav, up, low] of [
    [1, clavR, upperR, lowerR],
    [-1, clavL, upperLn, lowerLn],
  ]) {
    const qp = world(clav, t).q;
    const d = FLOAT.drift * Math.sin(ph + (side > 0 ? 0 : 1.3));
    const qu = swingTo(qmul(qp, sample(up, 'rotation', t)), inFrame([side * FLOAT.upper[0], FLOAT.upper[1] + d, FLOAT.upper[2]]));
    armVals.get(up).push(...qnorm(qmul(qinv(qp), qu)));
    const ql = swingTo(qmul(qu, sample(low, 'rotation', t)), inFrame([side * FLOAT.fore[0], FLOAT.fore[1] + d, FLOAT.fore[2]]));
    armVals.get(low).push(...qnorm(qmul(qinv(qu), ql)));
  }
}
const float = doc.createAnimation('Float');
const add = (anim, n, path, input, output) => {
  const smp = doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('LINEAR');
  anim.addSampler(smp).addChannel(doc.createAnimationChannel().setTargetNode(n).setTargetPath(path).setSampler(smp));
};
for (const ch of idle.listChannels()) {
  const n = ch.getTargetNode();
  const path = ch.getTargetPath();
  if (LEG.test(n.getName())) continue;
  if (path === 'rotation' && armVals.has(n)) {
    const acc = doc.createAccessor().setType('VEC4').setArray(new Float32Array(armVals.get(n))).setBuffer(buffer);
    add(float, n, path, times, acc);
  } else add(float, n, path, ch.getSampler().getInput(), ch.getSampler().getOutput());
}
// Retime the swim legs onto the idle's loop length so the whole clip loops cleanly.
const swimLen = Math.max(...swim.listSamplers().map((x) => x.getInput().getMax([])[0]));
const retimed = new Map();
for (const ch of swim.listChannels()) {
  const n = ch.getTargetNode();
  if (!LEG.test(n.getName())) continue;
  const inp = ch.getSampler().getInput();
  if (!retimed.has(inp)) {
    const arr = Float32Array.from(inp.getArray(), (t) => (t * D) / swimLen);
    retimed.set(inp, doc.createAccessor().setType('SCALAR').setArray(arr).setBuffer(buffer));
  }
  add(float, n, ch.getTargetPath(), retimed.get(inp), ch.getSampler().getOutput());
}
swim.dispose();

// --- restyle --------------------------------------------------------------------
for (const m of root.listMaterials()) {
  const look = m.getName() === 'M_Joints' ? JOINTS : BODY;
  m.setBaseColorFactor([...look.color, 1]).setRoughnessFactor(look.roughness).setMetallicFactor(look.metallic);
  m.setDoubleSided(false);
}

await doc.transform(dedup(), resample(), prune());
await io.write(out, doc);
for (const a of root.listAnimations()) {
  const ts = a.listSamplers().map((s) => s.getInput().getMax([])[0]);
  console.log(a.getName(), Math.max(...ts).toFixed(2) + 's');
}
