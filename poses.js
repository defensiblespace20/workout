// Figure drawing. Each move has a start pose and an end pose; limbs are placed
// with simple two-bone maths, so any in-between position can be drawn too.
// Pose: h hip [x,y] · t torso angle (0 upright, 90 leaning right, -90 lying, head left)
// hd head tilt · c back curve · a/b near/far arm · l/k near/far leg
// Arm: [angle, reach 0-1, elbow side] (0 down, 90 right, 180 up) or [x, y, elbow side, 1] for a fixed hand
// Leg: [ankleX, ankleY, knee side, foot angle, length scale]
const LEN = { torso: 56, arm: 30, fore: 28, thigh: 44, shin: 44, foot: 15 };
const RAD = Math.PI / 180;
const dirOf = a => [Math.sin(a * RAD), Math.cos(a * RAD)];
const mix = (a, b, t) => a + (b - a) * t;

function bend(root, goal, l1, l2, side) {
  let dx = goal[0] - root[0], dy = goal[1] - root[1];
  let d = Math.hypot(dx, dy) || 0.01;
  const far = (l1 + l2) * 0.999;
  if (d > far) { dx *= far / d; dy *= far / d; d = far; }
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  const ux = dx / d, uy = dy / d;
  return { joint: [root[0] + ux * along + uy * out, root[1] + uy * along - ux * out], end: [root[0] + dx, root[1] + dy] };
}

const shoulderOf = p => {
  const len = LEN.torso * (p.tl ?? 1);
  return [p.h[0] + Math.sin(p.t * RAD) * len, p.h[1] - Math.cos(p.t * RAD) * len];
};

function handGoal(arm, sh) {
  if (arm.length > 3) return [arm[0], arm[1]];
  const d = dirOf(arm[0]), r = arm[1] * (LEN.arm + LEN.fore);
  return [sh[0] + d[0] * r, sh[1] + d[1] * r];
}

function solve(m, t) {
  const A = m.p[0], B = m.p[1], front = m.front;
  const p = {
    h: [mix(A.h[0], B.h[0], t), mix(A.h[1], B.h[1], t)], t: mix(A.t, B.t, t),
    hd: mix(A.hd || 0, B.hd || 0, t), c: mix(A.c || 0, B.c || 0, t), tl: mix(A.tl ?? 1, B.tl ?? 1, t), hl: mix(A.hl ?? 21, B.hl ?? 21, t)
  };
  const sh = shoulderOf(p), sw = front ? 17 : 0, hw = front ? 9 : 0;
  const arm = (k, off) => {
    const a = A[k], b = B[k], root = [sh[0] + off, sh[1]];
    let goal, side = mix(a[2], b[2], t);
    if (a.length === 3 && b.length === 3) goal = handGoal([mix(a[0], b[0], t), mix(a[1], b[1], t), 0], root);
    else {
      const ga = handGoal(a, [shoulderOf(A)[0] + off, shoulderOf(A)[1]]), gb = handGoal(b, [shoulderOf(B)[0] + off, shoulderOf(B)[1]]);
      goal = [mix(ga[0], gb[0], t), mix(ga[1], gb[1], t)];
    }
    return { root, ...bend(root, goal, LEN.arm, LEN.fore, side) };
  };
  const leg = (k, off) => {
    const a = A[k], b = B[k], s = mix(a[4] ?? 1, b[4] ?? 1, t), root = [p.h[0] + off, p.h[1]];
    const r = { root, ...bend(root, [mix(a[0], b[0], t), mix(a[1], b[1], t)], LEN.thigh * s, LEN.shin * s, mix(a[2], b[2], t)) };
    const f = dirOf(mix(a[3] ?? 90, b[3] ?? 90, t));
    r.toe = [r.end[0] + f[0] * LEN.foot, r.end[1] + f[1] * LEN.foot];
    return r;
  };
  const ha = (p.t + p.hd) * RAD;
  return { p, sh, sw, hw, head: [sh[0] + Math.sin(ha) * p.hl, sh[1] - Math.cos(ha) * p.hl], a: arm('a', sw), b: arm('b', -sw), l: leg('l', hw), k: leg('k', -hw) };
}

const P = q => q.map(n => n.toFixed(1)).join(' ');
function bell(kind, q) {
  const [x, y] = q;
  if (kind === 'end') return `<g class="db"><path d="M${x - 5} ${y - 9.5}h10l5 5v9l-5 5h-10l-5-5v-9z"/><circle class="dbi" cx="${x}" cy="${y}" r="3"/></g>`;
  if (kind === 'vert') return `<g class="db"><path class="dbh" d="M${x} ${y - 8}v22"/><rect x="${x - 9}" y="${y - 12}" width="18" height="9" rx="2.5"/><rect x="${x - 9}" y="${y + 10}" width="18" height="9" rx="2.5"/></g>`;
  return `<g class="db"><path class="dbh" d="M${x - 10} ${y}h20"/><rect x="${x - 17}" y="${y - 8}" width="9" height="16" rx="2.5"/><rect x="${x + 8}" y="${y - 8}" width="9" height="16" rx="2.5"/></g>`;
}
const PROPS = {
  flat: (x1, x2) => `<path class="pad" d="M${x1} 162H${x2}"/><path class="frame" d="M${x1 + 12} 168V200M${x2 - 12} 168V200M${x1 + 3} 201h18M${x2 - 21} 201h18"/>`,
  line: (x1, y1, x2, y2) => `<path class="pad" d="M${x1} ${y1}L${x2} ${y2}"/>`,
  legs: (...xs) => xs.map(([x, y]) => `<path class="frame" d="M${x} ${y}V200M${x - 9} 201h18"/>`).join(''),
  wall: x => `<path class="wall" d="M${x} -20V202h12V-20z"/>`,
  bells: (...xs) => xs.map(x => bell('end', [x, 192])).join('')
};

function figure(m, t) {
  const s = solve(m, t), hot = new Set((m.hot || '').split(' '));
  const c = (part, side) => `${side} ${hot.has(part) && !(m.only && side === 'f') ? 'hot' : ''}`;
  const limbArm = (q, side) => `${side === 'n' ? `<path class="halo" stroke-width="15" d="M${P(q.root)}L${P(q.joint)}L${P(q.end)}"/>` : ''}<path class="${c('arm', side)}" stroke-width="11" d="M${P(q.root)}L${P(q.joint)}"/><path class="${c('fore', side)}" stroke-width="9" d="M${P(q.joint)}L${P(q.end)}"/>`;
  const limbLeg = (q, side) => `<path class="${c('foot', side)}" stroke-width="8" d="M${P(q.end)}L${P(q.toe)}"/><path class="${c('shin', side)}" stroke-width="11" d="M${P(q.joint)}L${P(q.end)}"/><path class="${c('thigh', side)}" stroke-width="15" d="M${P(q.root)}L${P(q.joint)}"/>`;
  const h = s.p.h, mid = [(h[0] + s.sh[0]) / 2, (h[1] + s.sh[1]) / 2];
  const n = [Math.cos(s.p.t * RAD), Math.sin(s.p.t * RAD)];
  const q = [mid[0] - n[0] * s.p.c * 2, mid[1] - n[1] * s.p.c * 2];
  const torso = m.front
    ? `<path class="${c('torso', 'n')} fill" stroke-width="13" d="M${P([s.sh[0] - 14, s.sh[1] + 3])}L${P([s.sh[0] + 14, s.sh[1] + 3])}L${P([h[0] + 8, h[1]])}L${P([h[0] - 8, h[1]])}Z"/>${hot.has('delt') ? `<circle class="spot" cx="${s.sh[0] - 17}" cy="${s.sh[1]}" r="7"/><circle class="spot" cx="${s.sh[0] + 17}" cy="${s.sh[1]}" r="7"/>` : ''}`
    : `<path class="${c('torso', 'n')}" stroke-width="22" d="M${P(h)}Q${P(q)} ${P(s.sh)}"/>`;
  const farSide = m.front ? 'n' : 'f';
  const spot = !m.front && hot.has('delt') ? `<circle class="spot" cx="${s.sh[0].toFixed(1)}" cy="${s.sh[1].toFixed(1)}" r="8"/>` : '';
  const glute = hot.has('glute') ? `<circle class="spot" cx="${h[0].toFixed(1)}" cy="${h[1].toFixed(1)}" r="10"/>` : '';
  const dbNear = m.db && m.db !== 'far' ? bell(m.db, s.a.end) : '';
  const dbFar = m.db && !m.one ? bell(m.db, s.b.end) : '';
  const hipBell = m.hipDb ? bell('end', [h[0] + 4, h[1] - 17]) : '';
  return `${m.prop || ''}<path class="floor" d="M-40 203H280"/>${limbLeg(s.k, farSide)}${m.front ? '' : dbFar + limbArm(s.b, farSide)}${torso}<circle class="n head" cx="${s.head[0].toFixed(1)}" cy="${s.head[1].toFixed(1)}" r="12.5"/>${limbLeg(s.l, 'n')}${glute}${spot}${m.front ? limbArm(s.b, 'n') + dbFar : ''}${limbArm(s.a, 'n')}${hipBell}${dbNear}`;
}

const STAND = { l: [112, 194, 1], k: [106, 194, 1] };
const HANG = [2, .98, -1];
const QUAD = { h: [85, 152], t: 76, l: [42, 194, 1, -80], k: [42, 194, 1, -80] };
const flatBench = PROPS.flat(44, 142);

const MOVES = {
  split: { only: 1, hot: 'thigh glute', db: 'side', prop: PROPS.flat(14, 74), p: [
    { h: [112, 112], t: 6, a: HANG, b: HANG, l: [128, 194, 1], k: [54, 152, 1, -80] },
    { h: [102, 150], t: 16, a: [0, .7, -1], b: [0, .7, -1], l: [128, 194, 1], k: [54, 152, 1, -80] }] },
  bench: { hot: 'arm torso', db: 'end', prop: flatBench, p: [
    { h: [130, 146], t: -90, a: [180, .98, -1], b: [180, .98, -1], l: [168, 194, 1], k: [160, 194, 1] },
    { h: [130, 146], t: -90, a: [172, .36, -1], b: [172, .36, -1], l: [168, 194, 1], k: [160, 194, 1] }] },
  row: { hot: 'torso arm', db: 'side', one: 1, prop: PROPS.flat(138, 222), p: [
    { h: [95, 120], t: 76, a: [0, .98, -1], b: [166, 155, -1, 1], l: [78, 194, 1], k: [108, 194, 1] },
    { h: [95, 120], t: 76, a: [-38, .5, -1], b: [166, 155, -1, 1], l: [78, 194, 1], k: [108, 194, 1] }] },
  lateral: { front: 1, hot: 'delt arm', db: 'end', p: [
    { h: [120, 108], t: 0, a: [8, .97, 1], b: [-8, .97, -1], l: [134, 194, 1, 72], k: [106, 194, -1, -72] },
    { h: [120, 108], t: 0, a: [86, .97, 1], b: [-86, .97, -1], l: [134, 194, 1, 72], k: [106, 194, -1, -72] }] },
  deadbug: { hot: 'torso', p: [
    { h: [125, 190], t: -90, a: [180, .97, 1], b: [180, .97, 1], l: [169, 146, 1, 170], k: [169, 146, 1, 170] },
    { h: [125, 190], t: -90, a: [256, .97, 1], b: [180, .97, 1], l: [169, 146, 1, 170], k: [211, 184, 1, 170] }] },
  triceps: { hot: 'arm', db: 'vert', one: 1, prop: PROPS.flat(56, 132), p: [
    { h: [104, 147], t: 0, a: [182, .96, -1], b: [182, .96, -1], l: [148, 194, 1], k: [142, 194, 1] },
    { h: [104, 147], t: 0, a: [212, .5, -1], b: [212, .5, -1], l: [148, 194, 1], k: [142, 194, 1] }] },
  slrdl: { only: 1, hot: 'thigh glute', db: 'end', p: [
    { h: [112, 108], t: 4, a: HANG, b: HANG, k: [100, 186, 1, 40], l: [115, 194, 1] },
    { h: [104, 114], t: 78, a: [0, .97, -1], b: [0, .97, -1], k: [20, 106, 1, 0], l: [115, 194, 1] }] },
  press: { hot: 'delt arm', db: 'end', prop: PROPS.line(88, 160, 78, 92) + PROPS.line(88, 162, 146, 162) + PROPS.legs([96, 168], [136, 168]), p: [
    { h: [104, 147], t: -6, a: [128, .5, -1], b: [128, .5, -1], l: [148, 194, 1], k: [142, 194, 1] },
    { h: [104, 147], t: -6, a: [180, .98, -1], b: [180, .98, -1], l: [148, 194, 1], k: [142, 194, 1] }] },
  chestrow: { hot: 'torso arm', db: 'side', prop: PROPS.line(94, 166, 148, 120) + PROPS.legs([98, 168], [138, 132]), p: [
    { h: [88, 150], t: 50, a: [0, .97, -1], b: [0, .97, -1], l: [34, 188, 1, 30], k: [28, 188, 1, 30] },
    { h: [88, 150], t: 50, a: [-34, .5, -1], b: [-34, .5, -1], l: [34, 188, 1, 30], k: [28, 188, 1, 30] }] },
  curl: { hot: 'arm', db: 'end', p: [
    { h: [110, 108], t: 0, a: [3, .98, -1], b: [3, .98, -1], ...STAND },
    { h: [110, 108], t: 0, a: [78, .32, -1], b: [78, .32, -1], ...STAND }] },
  sideplank: { hot: 'torso', p: [
    { h: [106, 189], t: 62, a: [112, 172, -1, 1], b: [190, 195, -1, 1], l: [20, 191, 1, 150], k: [20, 195, 1, 150] },
    { h: [112, 173], t: 79, a: [120, 164, -1, 1], b: [194, 195, -1, 1], l: [28, 189, 1, 150], k: [26, 195, 1, 150] }] },
  calf: { only: 1, hot: 'shin', db: 'side', one: 1, prop: PROPS.wall(166), p: [
    { h: [112, 108], t: 2, a: HANG, b: [164, 82, -1, 1], l: [112, 194, 1], k: [84, 172, 1, 30] },
    { h: [118, 98], t: 2, a: HANG, b: [164, 78, -1, 1], l: [118, 184, 1, 38], k: [90, 162, 1, 30] }] },
  lunge: { only: 1, hot: 'thigh glute', db: 'side', p: [
    { h: [130, 108], t: 2, a: HANG, b: HANG, l: [134, 194, 1], k: [126, 194, 1] },
    { h: [112, 147], t: 8, a: [0, .8, -1], b: [0, .8, -1], l: [134, 194, 1], k: [50, 186, 1, 35] }] },
  incline: { hot: 'arm torso', db: 'end', prop: PROPS.line(124, 164, 58, 126) + PROPS.line(124, 166, 154, 164) + PROPS.legs([74, 142], [142, 170]), p: [
    { h: [128, 150], t: -60, a: [180, .98, -1], b: [180, .98, -1], l: [174, 194, 1], k: [168, 194, 1] },
    { h: [128, 150], t: -60, a: [168, .38, -1], b: [168, .38, -1], l: [174, 194, 1], k: [168, 194, 1] }] },
  thrust: { only: 1, hot: 'glute thigh', hipDb: 1, prop: PROPS.flat(34, 88), p: [
    { h: [126, 181], t: -57, hd: -14, a: [124, 170, -1, 1], b: [124, 170, -1, 1], k: [164, 130, 1, 120], l: [176, 194, 1] },
    { h: [134, 150], t: -90, a: [130, 138, -1, 1], b: [130, 138, -1, 1], k: [174, 108, 1, 120], l: [176, 194, 1] }] },
  slbridge: { only: 1, hot: 'glute thigh', hipDb: 1, p: [
    { h: [122, 190], t: -90, a: [120, 174, -1, 1], b: [120, 174, -1, 1], k: [166, 146, 1, 120], l: [168, 194, 1] },
    { h: [118, 166], t: -115, hd: 25, a: [116, 154, -1, 1], b: [116, 154, -1, 1], k: [160, 120, 1, 120], l: [168, 194, 1] }] },
  pullover: { hot: 'torso arm', db: 'vert', one: 1, prop: flatBench, p: [
    { h: [130, 146], t: -90, a: [180, .95, -1], b: [180, .95, -1], l: [168, 194, 1], k: [160, 194, 1] },
    { h: [130, 146], t: -90, a: [252, .93, -1], b: [252, .93, -1], l: [168, 194, 1], k: [160, 194, 1] }] },
  reardelt: { front: 1, hot: 'delt arm', db: 'end', p: [
    { h: [120, 110], t: 0, tl: .22, hl: 4, a: [-4, .95, 1], b: [4, .95, -1], l: [135, 194, 1, 72], k: [105, 194, -1, -72] },
    { h: [120, 110], t: 0, tl: .22, hl: 4, a: [84, .95, 1], b: [-84, .95, -1], l: [135, 194, 1, 72], k: [105, 194, -1, -72] }] },
  crunch: { hot: 'torso', p: [
    { h: [125, 190], t: -90, a: [126, 196, -1, 1], b: [126, 196, -1, 1], l: [169, 146, 1, 170], k: [165, 146, 1, 170] },
    { h: [120, 172], t: -110, hd: 14, a: [126, 196, -1, 1], b: [126, 196, -1, 1], l: [108, 118, 1, 190], k: [104, 118, 1, 190] }] },
  squat: { hot: 'thigh glute', db: 'side', p: [
    { h: [110, 108], t: 2, a: [80, .34, -1], b: [80, .34, -1], l: [112, 194, 1], k: [104, 194, 1] },
    { h: [78, 152], t: 26, a: [86, .34, -1], b: [86, .34, -1], l: [112, 194, 1], k: [104, 194, 1] }] },
  pushup: { hot: 'arm torso', prop: PROPS.bells(172), p: [
    { h: [118, 148], t: 69, a: [172, 184, -1, 1], b: [172, 184, -1, 1], l: [34, 182, 1, 22], k: [30, 182, 1, 22] },
    { h: [121, 172], t: 82, a: [172, 184, -1, 1], b: [172, 184, -1, 1], l: [34, 182, 1, 22], k: [30, 182, 1, 22] }] },
  brdl: { hot: 'thigh glute', db: 'end', p: [
    { h: [108, 109], t: 4, a: HANG, b: HANG, l: [112, 194, 1], k: [90, 187, 1, 40] },
    { h: [84, 122], t: 76, a: [0, .97, -1], b: [0, .97, -1], l: [112, 194, 1], k: [90, 187, 1, 40] }] },
  march: { hot: 'torso', db: 'side', one: 1, p: [
    { h: [110, 108], t: 0, a: HANG, b: [10, .95, -1], ...STAND },
    { h: [110, 108], t: 0, a: HANG, b: [10, .95, -1], l: [112, 194, 1], k: [146, 152, 1] }] },
  // warm-up
  catcow: { hot: 'torso', p: [
    { ...QUAD, c: -7, hd: -38, a: [141, 194, -1, 1], b: [141, 194, -1, 1] },
    { ...QUAD, c: 10, hd: 50, a: [141, 194, -1, 1], b: [141, 194, -1, 1] }] },
  bridge: { hot: 'glute', p: [
    { h: [122, 190], t: -90, a: [126, 196, -1, 1], b: [126, 196, -1, 1], l: [168, 194, 1], k: [164, 194, 1] },
    { h: [118, 166], t: -115, hd: 25, a: [126, 196, -1, 1], b: [126, 196, -1, 1], l: [168, 194, 1], k: [164, 194, 1] }] },
  wgs: { hot: 'torso', p: [
    { h: [112, 160], t: 62, a: [8, .98, -1], b: [167, 192, -1, 1], l: [34, 186, 1, 30], k: [156, 194, 1] },
    { h: [112, 160], t: 62, a: [184, .98, -1], b: [167, 192, -1, 1], l: [34, 186, 1, 30], k: [156, 194, 1] }] },
  reach: { hot: 'thigh', p: [
    { h: [110, 108], t: 0, a: HANG, b: HANG, l: [112, 194, 1], k: [104, 194, 1] },
    { h: [78, 154], t: 24, a: [160, .98, -1], b: [160, .98, -1], l: [112, 194, 1], k: [104, 194, 1] }] },
  // stretches
  hipflexor: { only: 1, hot: 'thigh', p: [
    { h: [108, 150], t: 0, a: [5, .9, -1], b: [5, .9, -1], l: [60, 195, 1, -80], k: [152, 194, 1] },
    { h: [124, 155], t: -5, a: [184, .97, -1], b: [5, .9, -1], l: [60, 195, 1, -80], k: [152, 194, 1] }] },
  hamstring: { only: 1, hot: 'thigh', prop: PROPS.flat(152, 228), p: [
    { h: [100, 110], t: 0, a: HANG, b: HANG, l: [175, 150, 1, 165], k: [98, 194, 1] },
    { h: [96, 110], t: 48, a: [40, .9, -1], b: [40, .9, -1], l: [175, 150, 1, 165], k: [98, 194, 1] }] },
  chest: { hot: 'torso delt', p: [
    { h: [110, 108], t: 0, a: [-12, .97, -1], b: [-12, .97, -1], ...STAND },
    { h: [110, 108], t: -3, hd: -6, a: [-46, .98, -1], b: [-46, .98, -1], ...STAND }] },
  child: { hot: 'torso', p: [
    { ...QUAD, a: [150, 195, -1, 1], b: [150, 195, -1, 1] },
    { h: [53, 168], t: 104, c: 4, hd: 8, a: [162, 195, 1, 1], b: [162, 195, 1, 1], l: [42, 194, 1, -80], k: [42, 194, 1, -80] }] },
  figure4: { hot: 'glute', p: [
    { h: [125, 190], t: -90, a: [126, 196, -1, 1], b: [126, 196, -1, 1], l: [150, 158, 1, 140, .55], k: [168, 194, 1] },
    { h: [125, 190], t: -90, a: [122, 162, -1, 1], b: [122, 162, -1, 1], l: [119, 148, 1, 140, .55], k: [156, 140, 1, 130] }] },
  latbench: { hot: 'torso arm', prop: PROPS.flat(174, 232), p: [
    { h: [85, 152], t: 70, a: [190, 154, 1, 1], b: [190, 154, 1, 1], l: [42, 194, 1, -80], k: [42, 194, 1, -80] },
    { h: [78, 152], t: 96, hd: 4, a: [190, 154, 1, 1], b: [190, 154, 1, 1], l: [42, 194, 1, -80], k: [42, 194, 1, -80] }] },
  calfstretch: { only: 1, hot: 'shin', prop: PROPS.wall(184), p: [
    { h: [112, 112], t: 6, a: [181, 70, -1, 1], b: [181, 70, -1, 1], l: [84, 194, 1], k: [144, 194, 1] },
    { h: [122, 117], t: 13, a: [181, 70, -1, 1], b: [181, 70, -1, 1], l: [84, 194, 1], k: [144, 194, 1] }] },
  quad: { only: 1, hot: 'thigh', prop: PROPS.wall(166), p: [
    { h: [110, 108], t: 0, a: HANG, b: [164, 80, -1, 1], l: [108, 194, 1], k: [112, 194, 1] },
    { h: [110, 108], t: 0, a: [88, 104, -1, 1], b: [164, 80, -1, 1], l: [84, 112, 1, 180], k: [112, 194, 1] }] },
  needle: { hot: 'torso delt', p: [
    { ...QUAD, hd: 0, a: [176, .97, -1], b: [148, 195, -1, 1] },
    { ...QUAD, h: [84, 152], t: 100, hd: 10, a: [-58, .78, -1], b: [156, 195, -1, 1] }] }
};

// Low moves get a shorter frame so the figure stays large
function viewOf(m) {
  let top = 90;
  for (const t of [0, .5, 1]) { const s = solve(m, t); top = Math.min(top, s.head[1] - 22, s.a.end[1] - 24, s.b.end[1] - 24, s.k.toe[1] - 16, s.l.toe[1] - 16); }
  return `-2 ${Math.round(top)} 244 ${Math.round(210 - top)}`;
}
const still = (id, t, label) => `<svg class="fig" viewBox="${viewOf(MOVES[id])}" role="img" aria-label="${label}">${figure(MOVES[id], t)}</svg>`;

if (typeof module !== 'undefined') module.exports = { MOVES, figure, still, viewOf };
