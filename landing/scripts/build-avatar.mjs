// Procedural stylised avatar -> rigged, animated GLB. No dependencies.
// Run:  node build-avatar.mjs      Output: avatar.glb
import { writeFileSync } from 'node:fs';

// ---------- look (edit these to restyle) ----------
const HEX = {
  skin: '#c99772', hair: '#141113', beard: '#1b1513', brow: '#141011',
  suit: '#1c1c22', lapel: '#2a2a31', shirt: '#f2f2ee', tie: '#0d0d10',
  shoe: '#0c0c0d', lips: '#9c6257', mouthLine: '#4a2a26', eyeWhite: '#eeebe5', iris: '#3a2416',
  pupil: '#050505', button: '#3a3a42',
};
const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const C = Object.fromEntries(Object.entries(HEX).map(([k, h]) => [k,
  [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255))]));

// ---------- maths ----------
const PI = Math.PI, rad = (d) => (d * PI) / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
// Euler degrees, X applied first, then Y, then Z (fixed parent axes).
const quat = ([x, y, z]) => {
  const qx = [Math.sin(rad(x) / 2), 0, 0, Math.cos(rad(x) / 2)];
  const qy = [0, Math.sin(rad(y) / 2), 0, Math.cos(rad(y) / 2)];
  const qz = [0, 0, Math.sin(rad(z) / 2), Math.cos(rad(z) / 2)];
  return qmul(qz, qmul(qy, qx));
};
const qrot = (q, v) => {
  const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2);
  return add(add(v, mul(t, q[3])), cross(u, t));
};

// ---------- skeleton (rest pose = T-pose, facing +Z, feet at y=0) ----------
const J = [];
const B = {};
const joint = (name, parent, pos) => { B[name] = J.length; J.push({ name, parent: parent == null ? -1 : B[parent], pos }); };
joint('Root', null, [0, 0, 0]);
joint('Hips', 'Root', [0, 0.92, 0]);
joint('Spine', 'Hips', [0, 1.02, 0]);
joint('Chest', 'Spine', [0, 1.16, 0]);
joint('Neck', 'Chest', [0, 1.37, 0]);
joint('Head', 'Neck', [0, 1.44, 0]);
for (const [S, s] of [['Left', 1], ['Right', -1]]) {
  joint(S + 'Arm', 'Chest', [0.19 * s, 1.3, 0]);
  joint(S + 'ForeArm', S + 'Arm', [0.43 * s, 1.3, 0]);
  joint(S + 'Hand', S + 'ForeArm', [0.66 * s, 1.3, 0]);
  joint(S + 'UpLeg', 'Hips', [0.09 * s, 0.86, 0]);
  joint(S + 'Leg', S + 'UpLeg', [0.09 * s, 0.46, 0]);
  joint(S + 'Foot', S + 'Leg', [0.09 * s, 0.09, 0]);
}

// ---------- mesh building ----------
const groups = { matte: { p: [], n: [], c: [], j: [], w: [], i: [] }, gloss: { p: [], n: [], c: [], j: [], w: [], i: [] } };
const newPart = () => ({ p: [], c: [], w: [], i: [] });
const W = (...pairs) => pairs.map(([n, w]) => [B[n], w]);
function mixW(a, b, t) {
  const m = new Map();
  for (const [j, w] of a) m.set(j, (m.get(j) || 0) + w * (1 - t));
  for (const [j, w] of b) m.set(j, (m.get(j) || 0) + w * t);
  return [...m.entries()].filter(([, w]) => w > 1e-4);
}
function finish(part, group, face) {
  const g = groups[group], nv = part.p.length, nrm = part.p.map(() => [0, 0, 0]);
  let cen = [0, 0, 0];
  for (const p of part.p) cen = add(cen, mul(p, 1 / nv));
  let vote = 0;
  for (let t = 0; t < part.i.length; t += 3) {
    const [a, b, c] = [part.i[t], part.i[t + 1], part.i[t + 2]];
    const fn = cross(sub(part.p[b], part.p[a]), sub(part.p[c], part.p[a]));
    const mid = mul(add(add(part.p[a], part.p[b]), part.p[c]), 1 / 3);
    vote += face ? dot(fn, face) : dot(fn, sub(mid, cen));
    for (const k of [a, b, c]) nrm[k] = add(nrm[k], fn);
  }
  const flip = vote < 0, base = g.p.length / 3;
  for (let k = 0; k < nv; k++) {
    const l = Math.hypot(...nrm[k]) || 1, n = mul(nrm[k], (flip ? -1 : 1) / l);
    g.p.push(...part.p[k]); g.n.push(...n); g.c.push(...part.c[k]);
    const ws = [...part.w[k]].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const tot = ws.reduce((s, x) => s + x[1], 0);
    for (let q = 0; q < 4; q++) { g.j.push(ws[q] ? ws[q][0] : 0); g.w.push(ws[q] ? ws[q][1] / tot : 0); }
  }
  for (let t = 0; t < part.i.length; t += 3) {
    const [a, b, c] = [part.i[t], part.i[t + 1], part.i[t + 2]];
    g.i.push(base + a, base + (flip ? c : b), base + (flip ? b : c));
  }
}
function ellipsoid(group, o) {
  const segU = o.segU || 20, segV = o.segV || 14, part = newPart(), q = o.rot ? quat(o.rot) : null;
  const push = (d) => {
    const v = { d, l: [d[0] * o.r[0], d[1] * o.r[1], d[2] * o.r[2]], color: o.color, w: o.w };
    if (o.mod) o.mod(v);
    part.p.push(add(o.c, q ? qrot(q, v.l) : v.l)); part.c.push(v.color); part.w.push(v.w);
  };
  push([0, 1, 0]);
  for (let a = 1; a < segV; a++) for (let b = 0; b < segU; b++) {
    const ph = (PI * a) / segV, th = (2 * PI * b) / segU;
    push([Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)]);
  }
  push([0, -1, 0]);
  const row = (a) => 1 + (a - 1) * segU, last = part.p.length - 1;
  for (let b = 0; b < segU; b++) {
    const b2 = (b + 1) % segU;
    part.i.push(0, row(1) + b2, row(1) + b);
    for (let a = 1; a < segV - 1; a++) part.i.push(row(a) + b, row(a) + b2, row(a + 1) + b, row(a) + b2, row(a + 1) + b2, row(a + 1) + b);
    part.i.push(last, row(segV - 1) + b, row(segV - 1) + b2);
  }
  finish(part, group);
}
// Tube through rings. ring = {c, ru, rv, n (superellipse power), w, color}
function loft(group, rings, o) {
  const seg = o.seg || 32, sub = o.sub || 4, R = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i], b = rings[i + 1], n = i === rings.length - 2 ? sub + 1 : sub;
    for (let k = 0; k < n; k++) {
      const t = k / sub;
      R.push({ c: lerp3(a.c, b.c, t), ru: lerp(a.ru, b.ru, t), rv: lerp(a.rv, b.rv, t), n: lerp(a.n || 2, b.n || 2, t),
        w: mixW(a.w, b.w, t), color: lerp3(a.color || o.color, b.color || o.color, t) });
    }
  }
  const part = newPart();
  for (const r of R) for (let s = 0; s < seg; s++) {
    const an = (2 * PI * s) / seg, ca = Math.cos(an), sa = Math.sin(an), e = 2 / r.n;
    const x = r.ru * Math.sign(ca) * Math.pow(Math.abs(ca), e), y = r.rv * Math.sign(sa) * Math.pow(Math.abs(sa), e);
    const p = add(add(r.c, mul(o.u, x)), mul(o.v, y));
    part.p.push(p); part.c.push((o.colorFn && o.colorFn(p)) || r.color); part.w.push(r.w);
  }
  for (let i = 0; i < R.length - 1; i++) for (let s = 0; s < seg; s++) {
    const a = i * seg + s, b = i * seg + ((s + 1) % seg), c = a + seg, d = b + seg;
    part.i.push(a, c, b, b, c, d);
  }
  const cap = (ri, rev) => {
    const r = R[ri], k = part.p.length; part.p.push(r.c); part.c.push(r.color); part.w.push(r.w);
    for (let s = 0; s < seg; s++) { const a = ri * seg + s, b = ri * seg + ((s + 1) % seg); rev ? part.i.push(k, b, a) : part.i.push(k, a, b); }
  };
  if (o.cap !== false) { cap(0, false); cap(R.length - 1, true); }
  finish(part, group);
}
// Open sheet from a rows x cols grid of points.
function sheet(group, pts, color, wFn, face) {
  const part = newPart(), rows = pts.length, cols = pts[0].length;
  pts.forEach((r) => r.forEach((p) => { part.p.push(p); part.c.push(color); part.w.push(wFn(p)); }));
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c; part.i.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
  }
  finish(part, group, face);
}

// ---------- torso (jacket) ----------
const TR = [
  { y: 0.79, rx: 0.172, rz: 0.112, n: 2.6, w: W(['Hips', 1]) },
  { y: 0.9, rx: 0.172, rz: 0.114, n: 2.6, w: W(['Hips', 1]) },
  { y: 1.0, rx: 0.156, rz: 0.104, n: 2.5, w: W(['Hips', 0.5], ['Spine', 0.5]) },
  { y: 1.1, rx: 0.166, rz: 0.11, n: 2.5, w: W(['Spine', 0.6], ['Chest', 0.4]) },
  { y: 1.22, rx: 0.19, rz: 0.118, n: 2.5, w: W(['Chest', 1]) },
  { y: 1.31, rx: 0.2, rz: 0.108, n: 2.4, w: W(['Chest', 1]) },
  { y: 1.355, rx: 0.125, rz: 0.086, n: 2.2, w: W(['Chest', 1]) },
  { y: 1.385, rx: 0.066, rz: 0.062, n: 2, w: W(['Chest', 0.6], ['Neck', 0.4]) },
];
function torsoAt(y) {
  y = clamp(y, TR[0].y, TR[TR.length - 1].y);
  let i = 0; while (i < TR.length - 2 && y > TR[i + 1].y) i++;
  const a = TR[i], b = TR[i + 1], t = (y - a.y) / (b.y - a.y);
  return { rx: lerp(a.rx, b.rx, t), rz: lerp(a.rz, b.rz, t), n: lerp(a.n, b.n, t), w: mixW(a.w, b.w, t) };
}
const chestZ = (x, y) => { const p = torsoAt(y), t = Math.min(Math.abs(x) / p.rx, 0.995); return p.rz * Math.pow(1 - Math.pow(t, p.n), 1 / p.n); };
const V_BOTTOM = 1.1, vHalf = (y) => Math.max(0, (y - V_BOTTOM) * 0.22);
loft('matte', TR.map((r) => ({ c: [0, r.y, 0], ru: r.rx, rv: r.rz, n: r.n, w: r.w })), {
  u: [1, 0, 0], v: [0, 0, 1], seg: 72, sub: 10, color: C.suit,
  colorFn: (p) => (p[2] > 0 && p[1] > V_BOTTOM && Math.abs(p[0]) < vHalf(p[1]) ? C.shirt : null),
});
const torsoW = (p) => torsoAt(p[1]).w;
// lapels
for (const s of [1, -1]) {
  const rows = [];
  for (let k = 0; k <= 20; k++) {
    const y = lerp(V_BOTTOM - 0.012, 1.378, k / 20), lim = torsoAt(y).rx * 0.9;
    const inner = Math.max(0, vHalf(y) - 0.007), outer = Math.min(lim, vHalf(y) + 0.014 + 0.046 * smooth(V_BOTTOM, 1.3, y));
    rows.push([0, 1, 2, 3].map((c) => { const x = s * lerp(inner, Math.max(inner + 0.004, outer), c / 3); return [x, y, chestZ(x, y) + 0.006 + 0.003 * (1 - c / 3)]; }));
  }
  sheet('matte', rows, C.lapel, torsoW, [0, 0, 1]);
}
// tie
{
  const rows = [];
  for (let k = 0; k <= 16; k++) {
    const y = lerp(V_BOTTOM, 1.352, k / 16), hw = Math.min(0.03 - 0.016 * smooth(1.15, 1.35, y), vHalf(y) + 0.004);
    rows.push([0, 1, 2, 3, 4].map((c) => { const x = lerp(-hw, hw, c / 4); return [x, y, chestZ(x, y) + 0.003 + 0.003 * (1 - Math.abs(c - 2) / 2)]; }));
  }
  sheet('matte', rows, C.tie, torsoW, [0, 0, 1]);
  ellipsoid('matte', { c: [0, 1.36, chestZ(0, 1.36) + 0.008], r: [0.021, 0.019, 0.013], color: C.tie, w: torsoW([0, 1.36, 0]) });
}
for (const y of [1.06, 0.985]) ellipsoid('gloss', { c: [0, y, chestZ(0, y) + 0.002], r: [0.011, 0.011, 0.006], color: C.button, w: torsoW([0, y, 0]), segU: 12, segV: 8 });
// shirt collar + neck
loft('matte', [{ c: [0, 1.36, 0.004], ru: 0.07, rv: 0.066, w: W(['Chest', 0.5], ['Neck', 0.5]) }, { c: [0, 1.408, 0.002], ru: 0.063, rv: 0.06, w: W(['Neck', 1]) }],
  { u: [1, 0, 0], v: [0, 0, 1], seg: 32, sub: 3, color: C.shirt });
loft('matte', [{ c: [0, 1.35, 0], ru: 0.056, rv: 0.055, w: W(['Neck', 1]) }, { c: [0, 1.5, 0.005], ru: 0.058, rv: 0.058, w: W(['Head', 1]) }],
  { u: [1, 0, 0], v: [0, 0, 1], seg: 28, sub: 4, color: C.skin });

// ---------- limbs ----------
for (const [S, s] of [['Left', 1], ['Right', -1]]) {
  const A = S + 'Arm', F = S + 'ForeArm', H = S + 'Hand', ay = 1.3;
  const ar = (x, r, w) => ({ c: [x * s, ay, 0], ru: r, rv: r * 1.04, w });
  loft('matte', [
    ar(0.15, 0.078, W(['Chest', 0.6], [A, 0.4])), ar(0.21, 0.074, W([A, 1])), ar(0.39, 0.06, W([A, 1])),
    ar(0.43, 0.058, W([A, 0.5], [F, 0.5])), ar(0.47, 0.056, W([F, 1])), ar(0.645, 0.05, W([F, 1])),
  ], { u: [0, 0, 1], v: [0, 1, 0], seg: 28, sub: 5, color: C.suit });
  loft('matte', [ar(0.63, 0.043, W([F, 1])), ar(0.672, 0.041, W([F, 1]))], { u: [0, 0, 1], v: [0, 1, 0], seg: 24, sub: 2, color: C.shirt });
  ellipsoid('matte', { c: [0.735 * s, ay - 0.004, 0], r: [0.072, 0.03, 0.05], color: C.skin, w: W([H, 1]) });
  ellipsoid('matte', { c: [0.705 * s, ay - 0.006, 0.05], r: [0.022, 0.018, 0.034], color: C.skin, w: W([H, 1]), rot: [0, 25 * s, 0], segU: 12, segV: 10 });

  const U = S + 'UpLeg', L = S + 'Leg', Ft = S + 'Foot', lx = 0.09 * s;
  const lr = (y, r, w) => ({ c: [lx, y, 0], ru: r, rv: r * 1.06, w });
  loft('matte', [
    lr(0.9, 0.088, W(['Hips', 0.6], [U, 0.4])), lr(0.8, 0.088, W([U, 1])), lr(0.5, 0.077, W([U, 1])),
    lr(0.46, 0.075, W([U, 0.5], [L, 0.5])), lr(0.42, 0.073, W([L, 1])), lr(0.1, 0.067, W([L, 1])), lr(0.06, 0.068, W([L, 1])),
  ], { u: [1, 0, 0], v: [0, 0, 1], seg: 28, sub: 5, color: C.suit });
  ellipsoid('gloss', { c: [lx, 0.04, 0.05], r: [0.072, 0.056, 0.15], color: C.shoe, w: W([Ft, 1]), segU: 24, segV: 16,
    mod: (v) => { if (v.l[1] < -0.04) v.l[1] = -0.04; if (v.l[2] < 0) v.l[2] *= 0.72; } });
}

// ---------- head ----------
const HC = [0, 1.61, 0.01], HR = [0.158, 0.22, 0.18], HW = W(['Head', 1]);
const faceZ = (x, y) => HC[2] + HR[2] * Math.sqrt(Math.max(0, 1 - ((x - HC[0]) / HR[0]) ** 2 - ((y - HC[1]) / HR[1]) ** 2));
// Oval skull: tapered jaw and chin, slightly narrowed crown.
const skull = (v) => {
  const dy = v.d[1];
  if (dy < 0) { v.l[0] *= 1 - 0.3 * dy * dy; v.l[2] *= 1 - 0.1 * dy * dy; } else v.l[0] *= 1 - 0.07 * dy * dy;
};
const hairLineAt = (d) => {
  const front = smooth(-0.5, -0.12, d[2]), side = smooth(0.5, 0.85, Math.abs(d[0]));
  return lerp(-0.42, lerp(0.5 - 0.1 * d[0] * d[0], 0.08, side), front);
};
ellipsoid('matte', { c: HC, r: HR, color: C.skin, w: HW, segU: 72, segV: 48, mod: (v) => {
  skull(v);
  const hairK = smooth(-0.05, 0.04, v.d[1] - hairLineAt(v.d));
  v.color = lerp3(C.skin, C.hair, hairK);
  v.l = add(v.l, mul(v.d, 0.004 * hairK));
} });
// haircut: tapered sides that fade into the skin, fuller on top, lifted at the front and swept to one side
ellipsoid('matte', { c: HC, r: HR, color: C.hair, w: HW, segU: 80, segV: 52, mod: (v) => {
  skull(v);
  const [dx, dy, dz] = v.d, above = dy - hairLineAt(v.d);
  if (above < 0) { v.l = mul(v.l, 0.93); return; }                 // hidden inside the skull below the hairline
  const up = smooth(0.1, 0.9, dy), front = smooth(-0.2, 0.75, dz);
  const k = smooth(0, 0.16 + 0.3 * (1 - front), above);              // quick rise at the fringe, slow fade at sides and back
  const body = 0.01 + 0.04 * up + 0.022 * up * front;                // thickness: short sides, full top, fuller front
  const comb = Math.sin((dx * 0.9 + 0.45 * dz) * 26) * smooth(0.15, 0.6, dy);
  v.l = add(v.l, mul(v.d, k * (body + 0.0045 * comb)));
  v.l[1] += 0.024 * k * up * front;                                  // quiff lift
  v.l[0] += 0.024 * k * up;                                           // side sweep
  v.l[2] += 0.012 * k * up * front;
} });
// eyes
for (const s of [1, -1]) {
  const ex = 0.058 * s, ey = 1.637, ez = faceZ(ex, ey), tilt = [0, 10 * s, 0];
  ellipsoid('gloss', { c: [ex, ey, ez - 0.004], r: [0.029, 0.019, 0.013], color: C.eyeWhite, w: HW, rot: tilt, segU: 20, segV: 12 });
  ellipsoid('gloss', { c: [ex * 0.98, ey, ez + 0.0055], r: [0.0145, 0.0155, 0.004], color: C.iris, w: HW, rot: tilt, segU: 16, segV: 10 });
  ellipsoid('gloss', { c: [ex * 0.98, ey, ez + 0.0085], r: [0.0075, 0.008, 0.0025], color: C.pupil, w: HW, rot: tilt, segU: 12, segV: 8 });
  ellipsoid('gloss', { c: [ex * 0.98 + 0.005, ey + 0.004, ez + 0.0102], r: [0.003, 0.003, 0.002], color: C.eyeWhite, w: HW, segU: 8, segV: 6 });
  // lids: upper covers the top of the eye, lower trims the bottom, giving an almond shape
  ellipsoid('matte', { c: [ex, ey + 0.006, ez - 0.004], r: [0.033, 0.023, 0.0165], color: C.skin, w: HW, rot: tilt, segU: 24, segV: 16,
    mod: (v) => { if (v.d[1] < 0.3) { v.l[2] -= 0.03; v.l[0] *= 0.8; } } });
  ellipsoid('matte', { c: [ex, ey - 0.007, ez - 0.004], r: [0.032, 0.0195, 0.015], color: C.skin, w: HW, rot: tilt, segU: 24, segV: 16,
    mod: (v) => { if (v.d[1] > -0.5) { v.l[2] -= 0.03; v.l[0] *= 0.8; } } });
  ellipsoid('matte', { c: [ex, ey + 0.0125, ez + 0.009], r: [0.031, 0.003, 0.005], color: C.brow, w: HW, rot: tilt, segU: 14, segV: 6,
    mod: (v) => { v.l[1] -= 9 * v.l[0] * v.l[0]; v.l[2] -= 6 * v.l[0] * v.l[0]; } });
  // brows: thick and fairly straight, inner ends slightly lower
  ellipsoid('matte', { c: [0.06 * s, 1.674, faceZ(0.06, 1.674) + 0.003], r: [0.038, 0.0105, 0.01], color: C.brow, w: HW, rot: [0, 16 * s, 4 * s], segU: 16, segV: 8 });
  ellipsoid('matte', { c: [0.157 * s, 1.615, -0.004], r: [0.021, 0.046, 0.03], color: C.skin, w: HW, rot: [0, -20 * s, 0], segU: 14, segV: 12 });
  ellipsoid('matte', { c: [0.017 * s, 1.572, faceZ(0.017, 1.572) + 0.001], r: [0.011, 0.009, 0.011], color: C.skin, w: HW, segU: 12, segV: 8 });
}
// nose: bridge, tip, and the two wings added in the loop above
ellipsoid('matte', { c: [0, 1.61, faceZ(0, 1.61) - 0.001], r: [0.011, 0.036, 0.012], color: C.skin, w: HW, segU: 14, segV: 12 });
ellipsoid('matte', { c: [0, 1.577, faceZ(0, 1.577) + 0.005], r: [0.017, 0.015, 0.016], color: C.skin, w: HW, segU: 16, segV: 12 });
// mouth
ellipsoid('matte', { c: [0, 1.5335, faceZ(0, 1.5335) + 0.004], r: [0.03, 0.0065, 0.011], color: C.lips, w: HW, segU: 16, segV: 8,
  mod: (v) => { v.l[1] -= 4 * v.l[0] * v.l[0]; v.l[2] -= 2 * v.l[0] * v.l[0]; } });
ellipsoid('matte', { c: [0, 1.5225, faceZ(0, 1.5225) + 0.005], r: [0.026, 0.0085, 0.012], color: C.lips, w: HW, segU: 16, segV: 8,
  mod: (v) => { v.l[2] -= 2 * v.l[0] * v.l[0]; } });
ellipsoid('matte', { c: [0, 1.5285, faceZ(0, 1.5285) + 0.008], r: [0.029, 0.0018, 0.007], color: C.mouthLine, w: HW, segU: 14, segV: 6,
  mod: (v) => { v.l[1] -= 3 * v.l[0] * v.l[0]; v.l[2] -= 2 * v.l[0] * v.l[0]; } });

// ---------- animation ----------
const ANIM_BONES = J.map((j) => j.name).filter((n) => n !== 'Root');
const mixPose = (a, b, t) => {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = lerp3(a[k] || [0, 0, 0], b[k] || [0, 0, 0], t);
  return o;
};
// Leg angles that keep the feet under the hips when the hips drop by d.
function crouch(d) {
  const l1 = 0.4, l2 = 0.37, h = l1 + l2 - clamp(d, 0, 0.6);
  const knee = 180 - (Math.acos(clamp((l1 * l1 + l2 * l2 - h * h) / (2 * l1 * l2), -1, 1)) * 180) / PI;
  const hip = (Math.acos(clamp((l1 * l1 + h * h - l2 * l2) / (2 * l1 * h), -1, 1)) * 180) / PI;
  return { hip, knee, foot: hip - knee };
}
const legs = (d, spread = 2) => { const k = crouch(d); return {
  hipsPos: [0, -d, 0], LeftUpLeg: [-k.hip, 0, spread], RightUpLeg: [-k.hip, 0, -spread],
  LeftLeg: [k.knee, 0, 0], RightLeg: [k.knee, 0, 0], LeftFoot: [k.foot, 0, -spread], RightFoot: [k.foot, 0, spread] }; };
const wob = (t, period, phase = 0) => Math.sin((2 * PI * t) / period + phase);

const idle = (t) => { const s = wob(t, 4); return { ...legs(0.004 + 0.003 * s),
  Spine: [1 + 0.8 * s, 0, 0], Chest: [1 + 0.8 * s, 0, 0], Neck: [0, 0, 0], Head: [-2, 3 * wob(t, 4, 1), 0],
  LeftArm: [0, -6, -76 + 1.5 * s], RightArm: [0, 6, 76 - 1.5 * s], LeftForeArm: [0, -14, 0], RightForeArm: [0, 14, 0] }; };
const wave = (t) => { const p = idle(t), s = wob(t, 1); return { ...p,
  Chest: [1, 0, -3], Head: [-4, -4, -6 + 2 * s],
  RightArm: [0, 12, -28 + 3 * s], RightForeArm: [0, 0, -72 + 24 * s], RightHand: [-90, 0, 8 * s] }; };
const float = (t) => { const a = wob(t, 6), b = wob(t, 6, 1.3), c = wob(t, 3, 0.6); return {
  rootPos: [0, 0.12 + 0.035 * a, 0], Hips: [4 * b, 5 * a, 3 * a], Spine: [-3 + 2 * a, 0, 0], Chest: [-3, 0, 2 * b], Head: [-4 + 3 * b, 4 * a, 0],
  LeftArm: [0, -18 + 5 * c, -38 + 7 * a], RightArm: [0, 18 - 5 * c, 38 + 7 * b], LeftForeArm: [0, -28 + 8 * b, 0], RightForeArm: [0, 28 + 8 * a, 0],
  LeftUpLeg: [-14 + 7 * a, 0, 7], RightUpLeg: [-4 - 7 * a, 0, -7], LeftLeg: [22 + 8 * b, 0, 0], RightLeg: [30 - 8 * b, 0, 0],
  LeftFoot: [24, 0, 0], RightFoot: [24, 0, 0] }; };
const fall = (t) => { const a = wob(t, 1), b = wob(t, 1, 1.6), c = wob(t, 2); return {
  rootPos: [0, 0.1, 0], Hips: [-22 + 4 * c, 0, 5 * c], Spine: [8, 0, 0], Chest: [6, 0, 0], Head: [10, 0, 0],
  LeftArm: [0, -20 + 12 * a, 32 + 12 * b], RightArm: [0, 20 - 12 * b, -32 - 12 * a], LeftForeArm: [0, -35 + 15 * b, 0], RightForeArm: [0, 35 - 15 * a, 0],
  LeftUpLeg: [-38 + 16 * a, 0, 9], RightUpLeg: [-38 - 16 * a, 0, -9], LeftLeg: [55 + 20 * b, 0, 0], RightLeg: [55 - 20 * b, 0, 0],
  LeftFoot: [20, 0, 0], RightFoot: [20, 0, 0] }; };
const tumble = (t) => { const a = wob(t, 2), b = wob(t, 2, 1.2); return {
  rootPos: [0, 0.1, 0], Hips: [(360 * t) / 4, 0, 18 * wob(t, 4)], Spine: [14, 0, 0], Chest: [12, 0, 0], Head: [12, 0, 0],
  LeftArm: [0, -32 + 6 * a, -48 + 8 * b], RightArm: [0, 32 - 6 * b, 48 - 8 * a], LeftForeArm: [0, -70 + 10 * a, 0], RightForeArm: [0, 70 - 10 * b, 0],
  LeftUpLeg: [-72 + 8 * a, 0, 8], RightUpLeg: [-66 - 8 * a, 0, -8], LeftLeg: [92 + 8 * b, 0, 0], RightLeg: [84 - 8 * b, 0, 0],
  LeftFoot: [25, 0, 0], RightFoot: [25, 0, 0] }; };
const airPose = { ...legs(0.07, 6), Spine: [-4, 0, 0], Chest: [-4, 0, 0], Head: [6, 0, 0],
  LeftArm: [0, -10, 22], RightArm: [0, 10, -22], LeftForeArm: [0, -25, 0], RightForeArm: [0, 25, 0] };
const landPose = { ...legs(0.5, 14), Spine: [26, 0, 0], Chest: [24, 0, 0], Neck: [-14, 0, 0], Head: [-26, 0, 0],
  LeftArm: [0, -50, -90], LeftForeArm: [0, -4, 0], RightArm: [0, -38, 30], RightForeArm: [0, 30, 0] };
const land = (t) => {
  const st = idle(0);
  if (t < 0.45) { const k = t / 0.45; return { ...airPose, rootPos: [0, 0.9 * (1 - k * k), 0] }; }
  if (t < 0.62) return mixPose(airPose, landPose, 1 - (1 - (t - 0.45) / 0.17) ** 3);
  if (t < 1.25) { const p = { ...landPose }; p.hipsPos = [0, -0.5 + 0.012 * Math.sin(((t - 0.62) / 0.63) * PI), 0]; return p; }
  if (t < 2.3) return mixPose(landPose, st, smooth(1.25, 2.3, t));
  return st;
};
const CLIPS = [['Idle', 4, idle], ['Wave', 2, wave], ['Float', 6, float], ['Fall', 2, fall], ['Tumble', 4, tumble], ['Land', 2.6, land]];

// ---------- GLB writer ----------
const chunks = []; let offset = 0;
const views = [], accessors = [];
function addView(typed, target) {
  const buf = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength), pad = (4 - (buf.length % 4)) % 4;
  views.push({ buffer: 0, byteOffset: offset, byteLength: buf.length, ...(target ? { target } : {}) });
  chunks.push(buf); if (pad) chunks.push(Buffer.alloc(pad)); offset += buf.length + pad;
  return views.length - 1;
}
function addAcc(typed, type, compType, extra = {}, target) {
  const comps = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
  accessors.push({ bufferView: addView(typed, target), componentType: compType, count: typed.length / comps, type, ...extra });
  return accessors.length - 1;
}
const minmax = (arr, n) => { const mn = Array(n).fill(Infinity), mx = Array(n).fill(-Infinity);
  for (let i = 0; i < arr.length; i++) { const k = i % n; mn[k] = Math.min(mn[k], arr[i]); mx[k] = Math.max(mx[k], arr[i]); } return { min: mn, max: mx }; };
const F = 5126, U8 = 5121, U32 = 5125;
const materials = [
  { name: 'Matte', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.78 }, doubleSided: true },
  { name: 'Gloss', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.28 } },
];
let tris = 0;
const primitives = Object.values(groups).map((g, m) => {
  tris += g.i.length / 3;
  const pos = new Float32Array(g.p);
  return { material: m, indices: addAcc(new Uint32Array(g.i), 'SCALAR', U32, {}, 34963), attributes: {
    POSITION: addAcc(pos, 'VEC3', F, minmax(pos, 3), 34962), NORMAL: addAcc(new Float32Array(g.n), 'VEC3', F, {}, 34962),
    COLOR_0: addAcc(new Float32Array(g.c), 'VEC3', F, {}, 34962), JOINTS_0: addAcc(new Uint8Array(g.j), 'VEC4', U8, {}, 34962),
    WEIGHTS_0: addAcc(new Float32Array(g.w), 'VEC4', F, {}, 34962) } };
});
// nodes: 0..J-1 joints, then mesh node, then wrapper
const nodes = J.map((j, i) => ({ name: j.name, translation: j.parent < 0 ? j.pos : sub(j.pos, J[j.parent].pos),
  children: J.map((c, ci) => (c.parent === i ? ci : -1)).filter((x) => x >= 0) }));
nodes.forEach((n) => { if (!n.children.length) delete n.children; });
const ibm = new Float32Array(J.length * 16);
J.forEach((j, i) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -j.pos[0], -j.pos[1], -j.pos[2], 1], i * 16));
const skins = [{ joints: J.map((_, i) => i), skeleton: 0, inverseBindMatrices: addAcc(ibm, 'MAT4', F) }];
nodes.push({ name: 'AvatarMesh', mesh: 0, skin: 0 });
nodes.push({ name: 'Avatar', children: [0, J.length] });
const animations = CLIPS.map(([name, dur, fn]) => {
  const n = Math.round(dur * 30) + 1, times = new Float32Array(n).map((_, i) => (i * dur) / (n - 1));
  const tAcc = addAcc(times, 'SCALAR', F, { min: [0], max: [dur] });
  const rot = Object.fromEntries(ANIM_BONES.map((b) => [b, new Float32Array(n * 4)]));
  const rootT = new Float32Array(n * 3), hipsT = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const pose = fn(times[i]);
    for (const b of ANIM_BONES) {
      let q = quat(pose[b] || [0, 0, 0]);
      if (i > 0) { const p = rot[b].subarray((i - 1) * 4, i * 4); if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0) q = q.map((x) => -x); }
      rot[b].set(q, i * 4);
    }
    rootT.set(pose.rootPos || [0, 0, 0], i * 3);
    hipsT.set(add(J[B.Hips].pos, pose.hipsPos || [0, 0, 0]), i * 3);
  }
  const samplers = [], channels = [];
  const ch = (node, path, data, type) => { samplers.push({ input: tAcc, output: addAcc(data, type, F), interpolation: 'LINEAR' }); channels.push({ sampler: samplers.length - 1, target: { node, path } }); };
  for (const b of ANIM_BONES) ch(B[b], 'rotation', rot[b], 'VEC4');
  ch(B.Root, 'translation', rootT, 'VEC3'); ch(B.Hips, 'translation', hipsT, 'VEC3');
  return { name, samplers, channels };
});
const gltf = { asset: { version: '2.0', generator: 'build-avatar.mjs' }, scene: 0, scenes: [{ nodes: [nodes.length - 1] }], nodes,
  meshes: [{ name: 'Avatar', primitives }], materials, skins, animations, accessors, bufferViews: views, buffers: [{ byteLength: offset }] };
let json = Buffer.from(JSON.stringify(gltf)); json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const bin = Buffer.concat(chunks), head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
const out = process.argv[2] ? new URL(process.argv[2], 'file://' + process.cwd() + '/') : new URL('./avatar.glb', import.meta.url);
writeFileSync(out, Buffer.concat([head, jh, json, bh, bin]));
console.log(`avatar.glb  ${((12 + 16 + json.length + bin.length) / 1024).toFixed(0)} KB  ${tris} triangles  ${J.length} bones  clips: ${CLIPS.map((c) => c[0]).join(', ')}`);
