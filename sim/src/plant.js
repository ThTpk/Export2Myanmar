// Leachline's process plant, bagging and border: the back half of the ion-adsorption-clay rare earth mine, built in
// exactly the toy airport / construction site kits' look (airport-shared/style.js, site-shared/site.js), whose helper
// preamble this file carries its own copy of: toy proportions, generous bevels on every edge, matte paint with a soft
// clearcoat, dark glass, crisp printed signs. Blue frames and structure, white shells, yellow only on the working
// parts (riding rings, slide gates, barrier arms, hopper lips).
//
// Toy metres, y up. Origin on the ground at the model's centre; a model's length runs along +x and its right side is
// +z, so every builder here stands on the world's ground at y = 0 and the world places and turns the group.
// Every builder is a pure function of its arguments and every setter a pure function of its input: no timers, no state
// carried between frames, no Math.random() outside a seeded build-time helper, no internal counters. Rotation setters
// take an absolute PHASE in radians (never an increment), so the film may call them for any t in any order and get
// the same frame. Where two inputs share one piece of geometry (a dose stream that must land on a moving slurry
// surface) both setters write into one small input record and call one apply(), which keeps them idempotent and
// order-independent: setLevel then setDose gives exactly the same frame as setDose then setLevel.
//
// Nothing here stands above 9 m; only the calcine shed's stack reaches it.
//
//   buildToyDoseTank({label = 'AMMONIUM SULPHATE'})
//       -> {group, setLevel(k), setFeed(k), topY (6.25), outlet: Vector3, bund (6.0)}
//       The mixing and dosing tank: a 3.6 across x 4.0 tall vertical tank on a 0.45 plinth inside a 0.5 bund, a
//       square hopper on four legs 0.7 above the tank roof, a caged ladder up the -x flank and an outlet pipe out
//       to +x. setLevel(k): the sight glass stripe on the +z flank. setFeed(k): the LIQ.raw stream hopper -> roof.
//   buildToyPrecipTank({number = '1', ring = true, base = 0.2, plinth = true, dose = true})
//       -> {group, setLevel(k), setAgitator(phase), setDose(k), rimY, dia (3.6), topY}
//       A precipitation tank: open top, rim at base + 4.0, a bridge across the rim carrying the agitator drive, a
//       ring walkway at the rim with a 1.0 rail (ring = false for a row that brings its own), an oxalic acid dosing
//       line in over the rim from -z. setLevel(k): the LIQ.milk slurry. setAgitator(phase): the shaft and three
//       surface swirl rings, rotation straight from phase. setDose(k): the acid stream, which lands on the slurry.
//   buildToyTankRow({n = 3, spacing = 4.6})
//       -> {group, setLevel(i, k), setAgitator(i, phase), setDose(i, k), tanks: [{x, rimY}], length, rimY, topY}
//       n precip tanks on one plinth, a shared walkway down the +z side at the rim with stair access at -x, and a
//       pipe gallery on trestles down the -z side feeding each tank's dosing line.
//   buildToyFilterPress({plates = 14}) -> {group, setCake(k), setOpen(k), topY, length}
//       A plate-and-frame press along x: fixed head at -x, hydraulic closing end at +x, plates hanging from two side
//       beams, a drip tray under them and a filtrate launder along +z. setOpen(k): 0 closed and packed against the
//       head, 1 the stack parted. setCake(k): the cake thickness between the plates (never thicker than the gap).
//   buildToyThickener({dia = 12}) -> {group, setRake(phase), setLevel(k), rimY (2.6), topY, dia}
//       A thickener: a 2.4 wall on a ring plinth, a launder channel round the outside of the rim, a fixed truss
//       bridge across the diameter at 3.0 with the drive at its centre, a centre feedwell, and a rake on a rotating
//       king post. setRake(phase): the rake's absolute angle. setLevel(k): the LIQ.loaded pool, max 0.4 below the rim.
//   buildToyCalcineShed({w = 14, d = 10}) -> {group, setKiln(phase), setHeat(k), setOut(k), topY (9.0), eaves, ridge}
//       Open-sided: a portal frame with 5.0 eaves and a 7.0 ridge over a rotary kiln drum on trunnion rollers along
//       x, tilted 2 deg down toward +x, a feed hopper and inlet hood at -x, a discharge hood and chute at +x, and a
//       9.0 stack on the -x -z corner fed by a breeching duct. setKiln(phase): the drum's absolute angle.
//       setHeat(k): a thin low-opacity cone over the stack lip that flares WIDER with k (it never grows past 9.0 m).
//       setOut(k): the oxide powder falling out of the discharge chute and the heap under it.
//   buildToyBagStack({rows = 2, cols = 3, filled = 6, seed = 1}) -> {group, setFilled(n), count, topY, footprint}
//       rows x cols bulk bags (1.0 x 1.0 x 1.2) on pallets, pitch 1.35, each with lifting loops and a printed panel;
//       seeded yaw and lean at build time only. setFilled(n): the first n bags in row-major order are shown.
//   buildToyBagger({}) -> {group, setFill(k), setChute(k), topY, bagAt: Vector3}
//       A filling station: a four-post frame, a hopper with a yellow slide gate, a fill spout with a clamp ring, and
//       a bulk bag on a pallet on the weigh deck. setFill(k): the bag swells (the mouth sleeve follows it).
//       setChute(k): the powder stream out of the gate into the spout.
//   buildToyWeighbridge({}) -> {group, setPlate(text), deck: {length, width, y}, topY}
//       A 16 x 3.6 deck plate on a kerbed pit with ramps at both ends, load cells at the corners, a kiosk on +z and
//       a display board on a post at -x facing the deck. setPlate(text): the board's reading (cached per string).
//   buildToyBorderPost({}) -> {group, setBarrier(k), lanes: [{z, stopX}], canopyY (5.38), topY (7.5)}
//       The checkpoint: a canopy on a central island over two lanes running along x, two glass booths under it, a
//       barrier arm per lane, an office off the -x -z corner, a flagpole, a painted queue line and stop bar per
//       lane, and a sign gantry at -x. setBarrier(k): 0 both arms down, 1 both arms up.
//   buildToyMonitorStation({}) -> {group, setArm(k), deckY (2.19), topY, samplerAt(k) -> Vector3}
//       A stream monitoring hut: four stilts off the bed, a railed deck at 2.19, a hut with a window on +z, a tilted
//       solar panel on the roof, a banded staff gauge on a post at +x, and a sampling boom off the -x deck edge.
//       setArm(k): 0 stowed level, 1 the sampler swung down into the water.
//
// Static parts are merged per material and cached per variant. Text uses Inter: build after document.fonts has
// loaded it (runSim does that before setup).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TOY, rbox, toyMat, mesh, labelTexture} from '../airport-shared/style.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sat = (v) => clamp(Number.isFinite(v) ? v : 0, 0, 1);
const sstep = (u) => {
  u = sat(u);
  return u * u * (3 - 2 * u);
};
const ease = (u) => {
  u = sat(u);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};
const V2 = (x, y) => new THREE.Vector2(x, y);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** a seeded rng; build time only, never inside a setter */
const rng = (seed) => {
  let s = (seed * 1103515245 + 12345) >>> 0;
  return () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
};

// The four liquid colours. This is a local copy of the table in sims/ree-shared/BRIEF.md: terrain.js declares the
// same four, and neither file imports from the other.
export const LIQ = {
  raw: '#9fd8e8', // fresh ammonium sulphate solution — pale, clean
  loaded: '#c8a85e', // pregnant leach solution — amber, it has the rare earths in it
  milk: '#e8e3d2', // oxalate slurry in the precipitation tanks
  taint: '#a8b27a', // the contaminated stream — sickly green-grey
};

// ================================================================ materials
const paint = (color, rough = 0.5) => toyMat(color, {paint: true, rough});
let MM = null;
function mats() {
  if (MM) return MM;
  const floorPaint = (color, rough = 0.85, k = 2) => {
    const m = new THREE.MeshStandardMaterial({color, roughness: rough, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k});
    m.userData.noCast = true;
    return m;
  };
  const liquid = (color) => toyMat(color, {rough: 0.18, metal: 0.1});
  MM = {
    white: paint(TOY.white),
    whiteMatte: toyMat(TOY.white, {rough: 0.72}),
    wall: toyMat(TOY.wall, {rough: 0.72}),
    panel: paint(TOY.panel),
    panelMatte: toyMat(TOY.panel, {rough: 0.8}),
    blue: paint(TOY.blue, 0.48),
    blueDeep: paint(TOY.blueDeep, 0.48),
    blueLight: paint(TOY.blueLight, 0.5),
    roof: toyMat(TOY.roof, {rough: 0.6}),
    navy: toyMat(TOY.navy, {rough: 0.7}),
    glass: toyMat(TOY.glass, {paint: true, rough: 0.14}),
    shade: toyMat(TOY.shade, {rough: 0.6}),
    steel: toyMat(TOY.shade, {rough: 0.42, metal: 0.25}),
    yellow: paint(TOY.yellow, 0.5),
    orange: paint(TOY.orange, 0.5),
    red: paint(TOY.red, 0.45),
    teal: paint(TOY.teal, 0.5),
    green: toyMat(TOY.green, {rough: 0.72}),
    greenDeep: toyMat(TOY.greenDeep, {rough: 0.72}),
    wood: toyMat(TOY.trunk, {rough: 0.85}),
    pallet: toyMat(TOY.cardboard, {rough: 0.85}),
    powder: toyMat(TOY.panel, {rough: 0.9}), // the mixed oxide: a pale dust
    cake: toyMat(TOY.cardboard, {rough: 0.88}), // the filter cake, still damp
    raw: liquid(LIQ.raw),
    loaded: liquid(LIQ.loaded),
    milk: liquid(LIQ.milk),
    taint: liquid(LIQ.taint),
    pad: floorPaint(TOY.road, 0.92, 1),
    bay: floorPaint(TOY.bay, 0.7, 2),
    lane: floorPaint(TOY.lane, 0.8, 3),
  };
  return MM;
}
/** the only material built outside toyMat: the heat haze's opacity is set per model, so it may not be shared */
function hazeMat() {
  const m = new THREE.MeshStandardMaterial({color: TOY.white, roughness: 1, transparent: true, opacity: 0.2, depthWrite: false});
  m.userData.noCast = true;
  return m;
}

// ================================================================ printed text
const TEX = new Map();
/** a cached print of `text`; labelTexture does the drawing so every sign in the kit reads the same */
function textTex(text, {color = TOY.blue, bg = null, w = 1024, h = 256, font = '800 136px Inter, system-ui, sans-serif'} = {}) {
  const key = `t|${text}|${color}|${bg}|${w}|${h}|${font}`;
  if (!TEX.has(key)) TEX.set(key, labelTexture(text, {color, bg, w, h, font}));
  return TEX.get(key);
}
const DECALS = new Map();
/** a printed layer: the texture's alpha is the print, it never casts a shadow */
function decalMat(tex, {rough = 0.5} = {}) {
  const key = tex.uuid + rough;
  if (!DECALS.has(key)) {
    const m = new THREE.MeshStandardMaterial({map: tex, roughness: rough, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4});
    m.userData.noCast = true;
    DECALS.set(key, m);
  }
  return DECALS.get(key);
}

// ================================================================ geometry kit (site.js's, so the kits match)
const GEO = new Map();
const cg = (key, make) => {
  let g = GEO.get(key);
  if (!g) GEO.set(key, (g = make()));
  return g;
};
/** a rounded box; r defaults to a generous 20% of the smallest side */
function rb(w, h, d, r) {
  r = r ?? Math.min(w, h, d) * 0.2;
  r = Math.min(r, Math.min(w, h, d) / 2 - 1e-3);
  if (r < 0.02) return cg(`b|${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
  return rbox(w, h, d, r, r < 0.06 ? 1 : r < 0.13 ? 2 : 3);
}
const cylG = (r0, r1, h, seg = 20) => cg(`cy|${r0}|${r1}|${h}|${seg}`, () => new THREE.CylinderGeometry(r0, r1, h, seg));
const planeG = (w, h) => cg(`pl|${w.toFixed(3)}|${h.toFixed(3)}`, () => new THREE.PlaneGeometry(w, h));
const discG = (r, seg = 36) => cg(`dc|${r}|${seg}`, () => new THREE.CircleGeometry(r, seg));
const torusG = (r, tube, arc = PI * 2, seg = 44) => cg(`to|${r}|${tube}|${arc.toFixed(3)}|${seg}`, () => new THREE.TorusGeometry(r, tube, 7, seg, arc));
/** a soft-edged cylinder (a lathe with rounded rims), axis y, centred */
function rcyl(r0, r1, h, b = 0.06, seg = 28) {
  return cg(`rcyl|${r0}|${r1}|${h}|${b}|${seg}`, () => {
    const bb = Math.min(b, h / 2 - 1e-3, Math.min(r0, r1) - 1e-3);
    const pts = [V2(1e-4, -h / 2)];
    const arc = (cx, cy, a0, a1) => {
      for (let k = 0; k <= 4; k++) {
        const a = lerp(a0, a1, k / 4);
        pts.push(V2(cx + bb * Math.cos(a), cy + bb * Math.sin(a)));
      }
    };
    arc(r0 - bb, -h / 2 + bb, -PI / 2, 0);
    arc(r1 - bb, h / 2 - bb, 0, PI / 2);
    pts.push(V2(1e-4, h / 2));
    return new THREE.LatheGeometry(pts, seg);
  });
}
/** a hollow pipe with soft rims, axis y, centred (tank shells, ring walkways, launders) */
function rpipe(ro, ri, h, b = 0.04, seg = 36) {
  return cg(`rpipe|${ro}|${ri}|${h}|${b}|${seg}`, () => {
    const inner = [V2(ri, h / 2 - b), V2(ri, -h / 2 + b)];
    const out = [];
    const arc2 = (cx, cy, a0, a1) => {
      for (let k = 0; k <= 3; k++) {
        const a = lerp(a0, a1, k / 3);
        out.push(V2(cx + b * Math.cos(a), cy + b * Math.sin(a)));
      }
    };
    arc2(ri + b, -h / 2 + b, PI, PI * 1.5);
    arc2(ro - b, -h / 2 + b, PI * 1.5, PI * 2);
    arc2(ro - b, h / 2 - b, 0, PI * 0.5);
    arc2(ri + b, h / 2 - b, PI * 0.5, PI);
    return new THREE.LatheGeometry([...inner, ...out], seg);
  });
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const KEEP = ['position', 'normal', 'uv'];
function prep(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  g.morphAttributes = {};
  g.clearGroups();
  return g;
}
/** collects transformed parts per material; merged() gives one geometry per material */
class Parts {
  constructor() {
    this.map = new Map();
  }
  put(mat, geo, m4) {
    const g = prep(geo);
    g.applyMatrix4(m4);
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g);
    return this;
  }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e);
    return this.put(mat, geo, _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)));
  }
  /** a rounded box between two corners */
  ext(mat, x0, x1, y0, y1, z0, z1, r) {
    return this.add(mat, rb(x1 - x0, y1 - y0, z1 - z0, r), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }
  /** a rounded box w x h x d centred at (x, y, z) turned by ry */
  box(mat, w, h, d, x, y, z, r, ry = 0) {
    return this.add(mat, rb(w, h, d, r), x, y, z, 0, ry, 0);
  }
  cyl(mat, r0, r1, h, x, y, z, axis = 'y', seg = 20) {
    const g = cylG(r0, r1, h, seg);
    if (axis === 'x') return this.add(mat, g, x, y, z, 0, 0, -PI / 2);
    if (axis === 'z') return this.add(mat, g, x, y, z, PI / 2, 0, 0);
    return this.add(mat, g, x, y, z);
  }
  rcyl(mat, r0, r1, h, x, y, z, axis = 'y', b = 0.06, seg = 28) {
    const g = rcyl(r0, r1, h, b, seg);
    if (axis === 'x') return this.add(mat, g, x, y, z, 0, 0, -PI / 2);
    if (axis === 'z') return this.add(mat, g, x, y, z, PI / 2, 0, 0);
    return this.add(mat, g, x, y, z);
  }
  rpipe(mat, ro, ri, h, x, y, z, axis = 'y', b = 0.04, seg = 36) {
    const g = rpipe(ro, ri, h, b, seg);
    if (axis === 'x') return this.add(mat, g, x, y, z, 0, 0, -PI / 2);
    if (axis === 'z') return this.add(mat, g, x, y, z, PI / 2, 0, 0);
    return this.add(mat, g, x, y, z);
  }
  /** a round bar between two points */
  rod(mat, a, b, r = 0.05, seg = 10) {
    const A = V3(...a);
    const d = V3(...b).sub(A);
    const len = d.length();
    if (len < 1e-4) return this;
    _q.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
    return this.put(mat, cylG(r, r, len, seg), _m.compose(A.addScaledVector(d, 0.5), _q, _s.set(1, 1, 1)));
  }
  /** a square bar with rounded edges between two points */
  bar(mat, a, b, t = 0.12) {
    const A = V3(...a);
    const d = V3(...b).sub(A);
    const len = d.length();
    if (len < 1e-4) return this;
    _q.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
    return this.put(mat, rb(t, len + t, t, t * 0.4), _m.compose(A.addScaledVector(d, 0.5), _q, _s.set(1, 1, 1)));
  }
  /** a flat print w x h facing +z turned by ry */
  print(mat, w, h, x, y, z, ry = 0, rx = 0) {
    return this.add(mat, planeG(w, h), x, y, z, rx, ry, 0);
  }
  /** a text print of height h (width from the texture's aspect) */
  printText(text, h, x, y, z, ry = 0, opts = {}) {
    const tex = textTex(text, opts);
    const a = tex.image.width / tex.image.height;
    return this.print(decalMat(tex), h * a, h, x, y, z, ry);
  }
  /** a nameplate: a white backing box with the text on its front face, so a sign on a curved shell never floats */
  plateText(text, h, x, y, z, ry = 0, opts = {}) {
    const tex = textTex(text, opts);
    const w = h * (tex.image.width / tex.image.height);
    const nx = Math.sin(ry);
    const nz = Math.cos(ry);
    this.add(mats().white, rb(w + 0.16, h + 0.14, 0.1, 0.035), x, y, z, 0, ry, 0);
    return this.print(decalMat(tex), w, h, x + nx * 0.062, y, z + nz * 0.062, ry);
  }
  /** a flat strip on the ground from (x0, z0) to (x1, z1), w wide, at height y */
  strip(mat, x0, z0, x1, z1, w, y = 0.012) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    return this.add(mat, planeG(len, w), (x0 + x1) / 2, y, (z0 + z1) / 2, -PI / 2, 0, Math.atan2(-(z1 - z0), x1 - x0));
  }
  /** a railed deck: a plate w x d at y with a 1.0 rail down the given sides ('+z', '-z', '+x', '-x') */
  deck(mat, w, d, x, y, z, rails = ['+z', '-z']) {
    this.box(mat, w, 0.12, d, x, y - 0.06, z, 0.04);
    for (const side of rails) {
      const along = side === '+z' || side === '-z';
      const sgn = side[0] === '+' ? 1 : -1;
      const len = along ? w : d;
      const rx = along ? x : x + (sgn * w) / 2;
      const rz = along ? z + (sgn * d) / 2 : z;
      for (const hh of [0.55, 1.0]) this.box(mat, along ? len : 0.09, 0.09, along ? 0.09 : len, rx, y + hh, rz, 0.03);
      const n = Math.max(2, Math.round(len / 2.2));
      for (let i = 0; i <= n; i++) {
        const u = -len / 2 + (i * len) / n;
        this.box(mat, 0.1, 1.0, 0.1, along ? rx + u : rx, y + 0.5, along ? rz : rz + u, 0.035);
      }
    }
    return this;
  }
  /** a caged ladder from y0 to y1 on the -x side of a shell of radius r (or at a flat x) */
  ladder(mat, x, z, y0, y1, {w = 0.52} = {}) {
    for (const s of [-1, 1]) this.bar(mat, [x, y0, z + (s * w) / 2], [x, y1, z + (s * w) / 2], 0.07);
    for (let y = y0 + 0.32; y < y1 - 0.1; y += 0.34) this.bar(mat, [x, y, z - w / 2], [x, y, z + w / 2], 0.05);
    for (let y = y0 + 1.4; y < y1 - 0.2; y += 0.7) this.add(mat, torusG(0.46, 0.035, PI * 1.15, 18), x - 0.12, y, z, PI / 2, 0, 0);
    return this;
  }
  merged() {
    return [...this.map].map(([mat, list]) => [mat, mergeGeometries(list, false)]);
  }
}
const TPL = new Map();
/** the static meshes of a model, built once per key and shared between copies */
function tpl(key, make, parent = new THREE.Group()) {
  let list = TPL.get(key);
  if (!list) {
    const P = new Parts();
    make(P);
    list = P.merged();
    TPL.set(key, list);
  }
  for (const [mat, geo] of list) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = !mat.userData.noCast && !mat.transparent;
    m.receiveShadow = true;
    parent.add(m);
  }
  return parent;
}
/** a moving part: its own mesh, shadows on unless the material says otherwise */
function part(geo, mat, parent, x = 0, y = 0, z = 0) {
  const m = mesh(geo, mat, x, y, z);
  if (mat.userData.noCast || mat.transparent) m.castShadow = false;
  parent.add(m);
  return m;
}

// ================================================================ 1. the dosing tank
export function buildToyDoseTank({label = 'AMMONIUM SULPHATE'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'dose-tank';
  const R = 1.8; // 3.6 across
  const PL = 0.45; // plinth top
  const TOP = PL + 4.0; // tank roof plate sits here: 4.45
  const ROOF = TOP + 0.1;
  const THROAT = ROOF + 0.7; // the hopper's outlet, 0.7 clear of the roof so the feed stream reads
  const HOP = THROAT + 1.0; // the hopper's rim: 6.25
  const SG = {y0: 0.78, y1: 4.12, w: 0.22}; // the sight glass stripe on +z
  tpl(`dosetank|${label}`, (P) => {
    // the bund: a square ring wall round a sloped floor, so a spill is caught
    P.strip(M.pad, -3.0, 0, 3.0, 0, 6.0, 0.01);
    for (const s of [-1, 1]) {
      P.ext(M.whiteMatte, -3.0, 3.0, 0, 0.5, s * 3.0 - 0.15, s * 3.0 + 0.15, 0.07);
      P.ext(M.whiteMatte, s * 3.0 - 0.15, s * 3.0 + 0.15, 0, 0.5, -3.0, 3.0, 0.07);
    }
    for (const s of [-1, 1]) P.ext(M.blueLight, -3.05, 3.05, 0.5, 0.58, s * 3.0 - 0.2, s * 3.0 + 0.2, 0.04);
    for (const s of [-1, 1]) P.ext(M.blueLight, s * 3.0 - 0.2, s * 3.0 + 0.2, 0.5, 0.58, -3.05, 3.05, 0.04);
    // the plinth and the shell
    P.box(M.shade, 4.2, PL, 4.2, 0, PL / 2, 0, 0.1);
    P.rcyl(M.white, R, R, 4.0, 0, PL + 2.0, 0, 'y', 0.22, 40);
    P.rcyl(M.blue, R + 0.05, R + 0.05, 0.22, 0, PL + 0.3, 0, 'y', 0.07, 40);
    P.rcyl(M.blue, R + 0.05, R + 0.05, 0.22, 0, TOP - 0.3, 0, 'y', 0.07, 40);
    P.rcyl(M.panel, R + 0.06, R + 0.06, 0.16, 0, ROOF - 0.06, 0, 'y', 0.06, 40);
    // the hopper on four corner posts that reach its rim (nothing is left hanging), its lip, and the inlet nozzle
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2;
      P.bar(M.blue, [Math.cos(a) * 1.3, ROOF - 0.05, Math.sin(a) * 1.3], [Math.cos(a) * 1.3, HOP - 0.1, Math.sin(a) * 1.3], 0.14);
    }
    P.rcyl(M.blueLight, 0.3, 1.32, 1.0, 0, THROAT + 0.5, 0, 'y', 0.08, 4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + PI / 4;
      P.box(M.yellow, 1.92, 0.14, 0.16, Math.cos(a) * 0.95, HOP - 0.07, Math.sin(a) * 0.95, 0.05, PI / 2 - a);
    }
    P.rcyl(M.steel, 0.3, 0.3, 0.3, 0, THROAT + 0.03, 0, 'y', 0.06, 18);
    P.rcyl(M.steel, 0.26, 0.26, 0.34, 0, ROOF + 0.14, 0, 'y', 0.06, 18);
    // the sight glass: a dark recess with a blue frame, read by setLevel
    P.ext(M.navy, -SG.w / 2, SG.w / 2, SG.y0 - 0.04, SG.y1 + 0.04, R - 0.02, R + 0.06, 0.03);
    for (const s of [-1, 1]) P.ext(M.blue, s * SG.w * 0.5 - 0.05, s * SG.w * 0.5 + 0.05, SG.y0 - 0.1, SG.y1 + 0.1, R - 0.02, R + 0.09, 0.02);
    for (const y of [SG.y0 - 0.07, SG.y1 + 0.07]) P.ext(M.blue, -SG.w, SG.w, y - 0.05, y + 0.05, R - 0.02, R + 0.09, 0.02);
    // the ladder up the -x flank, with a landing bracket at the roof
    P.ladder(M.blue, -R - 0.34, 0, 0.12, ROOF + 0.4);
    P.ext(M.blue, -R - 0.6, -R + 0.1, ROOF + 0.4, ROOF + 0.52, -0.45, 0.45, 0.04);
    // the outlet: a stub out of the shell foot to +x, over the bund wall, down onto a saddle block
    P.rcyl(M.blue, 0.2, 0.2, 2.5, 2.25, 0.9, 0, 'x', 0.05, 20);
    for (const x of [1.95, 3.3]) P.rcyl(M.blueDeep, 0.27, 0.27, 0.14, x, 0.9, 0, 'x', 0.04, 20);
    P.rcyl(M.blue, 0.2, 0.2, 0.62, 3.5, 0.6, 0, 'y', 0.05, 20);
    P.box(M.shade, 0.52, 0.3, 0.52, 3.5, 0.15, 0, 0.06);
    // the name on the flat bund wall, a short plate on the curved shell
    P.printText(label, 0.26, 0, 0.26, 3.16, 0, {w: 1600});
    P.plateText('DOSE', 0.3, R - 0.02, 2.4, 0, PI / 2, {w: 512}); // on +x: the sight glass owns the +z flank
    P.plateText('NH4 2SO4', 0.24, 0, 2.6, -R + 0.02, PI, {w: 900});
  }, group);
  // --- moving parts
  const bar = part(rb(SG.w - 0.04, 1, 0.1, 0.02), M.raw, group); // a unit-height bar, scaled by setLevel
  bar.position.z = R + 0.035;
  const feed = part(cylG(0.08, 0.13, 1, 14), M.raw, group);
  const setLevel = (k) => {
    const h = sat(k) * (SG.y1 - SG.y0);
    bar.visible = h > 0.01;
    bar.scale.y = Math.max(h, 1e-3);
    bar.position.y = SG.y0 + h / 2;
  };
  const setFeed = (k) => {
    const u = sat(k);
    const h = u * (THROAT - ROOF - 0.08);
    feed.visible = u > 0.015;
    feed.scale.set(0.55 + 0.45 * u, Math.max(h, 1e-3), 0.55 + 0.45 * u);
    feed.position.set(0, THROAT - 0.02 - h / 2, 0);
  };
  setLevel(0.5);
  setFeed(0);
  return {group, setLevel, setFeed, topY: HOP, outlet: V3(3.5, 0.29, 0), bund: 6.0};
}

// ================================================================ 2. the precipitation tank
export function buildToyPrecipTank({number = '1', ring = true, base = 0.2, plinth = true, dose = true} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = `precip-tank-${number}`;
  const R = 1.8; // 3.6 across
  const RIM = base + 4.0;
  const WALK = RIM; // the walkway deck's top sits level with the rim
  const LIQ0 = base + 0.3;
  const LIQ1 = RIM - 0.35; // the slurry never comes nearer than 0.35 to the rim
  const BRIDGE = RIM + 0.45;
  const NOZ = {z: -0.95, y: RIM + 0.45}; // the acid nozzle over the rim
  tpl(`preciptank|${ring}|${base}|${plinth}|${dose}`, (P) => {
    if (plinth) {
      P.rcyl(M.shade, R + 0.3, R + 0.3, base, 0, base / 2, 0, 'y', 0.07, 40);
      P.strip(M.pad, -R - 1.2, 0, R + 1.2, 0, 2 * R + 2.4, 0.01);
    }
    // the shell: open top, a blue band at the foot and under the rim, a yellow rim lip
    P.rpipe(M.white, R, R - 0.11, 4.0, 0, base + 2.0, 0, 'y', 0.05, 44);
    P.rcyl(M.blue, R + 0.05, R + 0.05, 0.24, 0, base + 0.34, 0, 'y', 0.07, 44);
    P.rcyl(M.blue, R + 0.05, R + 0.05, 0.2, 0, base + 2.9, 0, 'y', 0.06, 44);
    P.add(M.panelMatte, discG(R - 0.1, 40), 0, base + 0.1, 0, -PI / 2, 0, 0);
    // the bridge across the rim along x, on two seats, carrying the drive
    for (const s of [-1, 1]) P.box(M.blue, 0.5, 0.5, 0.9, s * (R - 0.1), RIM + 0.1, 0, 0.12);
    P.ext(M.blue, -R - 0.3, R + 0.3, BRIDGE - 0.14, BRIDGE + 0.1, -0.46, 0.46, 0.09);
    for (const s of [-1, 1]) P.bar(M.blue, [s * (R - 0.2), BRIDGE + 0.1, 0], [0, BRIDGE + 0.62, 0], 0.09);
    P.box(M.blueDeep, 1.0, 0.72, 0.82, 0, BRIDGE + 0.48, 0, 0.16);
    P.rcyl(M.steel, 0.3, 0.3, 0.34, 0, BRIDGE + 0.98, 0, 'y', 0.07, 20);
    P.rcyl(M.navy, 0.21, 0.21, 0.5, -0.74, BRIDGE + 0.5, 0, 'x', 0.06, 18);
    if (ring) {
      // a ring walkway at the rim with a 1.0 rail, and a caged ladder up to it
      P.rpipe(M.steel, R + 1.3, R + 0.02, 0.12, 0, WALK - 0.06, 0, 'y', 0.03, 44);
      for (const [rr, hh] of [[R + 1.26, 0.55], [R + 1.26, 1.0]]) P.add(M.steel, torusG(rr, 0.055, PI * 2, 48), 0, WALK + hh, 0, PI / 2, 0, 0);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2 + 0.15;
        P.bar(M.steel, [Math.cos(a) * (R + 1.26), WALK, Math.sin(a) * (R + 1.26)], [Math.cos(a) * (R + 1.26), WALK + 1.0, Math.sin(a) * (R + 1.26)], 0.09);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2 + 0.4;
        P.bar(M.blue, [Math.cos(a) * (R + 1.1), base + 0.2, Math.sin(a) * (R + 1.1)], [Math.cos(a) * (R + 1.1), WALK - 0.12, Math.sin(a) * (R + 1.1)], 0.13);
      }
      P.ladder(M.blue, -R - 1.6, 0, 0.08, WALK + 0.45);
    }
    if (dose) {
      // the oxalic acid line in over the rim from -z: a pipe on a stand, a valve, a down nozzle
      P.rcyl(M.teal, 0.14, 0.14, 2.3, 0, NOZ.y + 0.2, NOZ.z - 1.15, 'z', 0.04, 18);
      P.rcyl(M.teal, 0.14, 0.14, 0.42, 0, NOZ.y + 0.02, NOZ.z, 'y', 0.04, 18);
      P.rcyl(M.steel, 0.2, 0.2, 0.16, 0, NOZ.y - 0.15, NOZ.z, 'y', 0.04, 18);
      P.rcyl(M.red, 0.19, 0.19, 0.12, 0, NOZ.y + 0.2, NOZ.z - 0.75, 'y', 0.04, 14);
      P.bar(M.blue, [0, 0.0, NOZ.z - 2.25], [0, NOZ.y + 0.12, NOZ.z - 2.25], 0.14);
    }
    P.plateText(`T${number}`, 0.46, 0, base + 1.6, R - 0.02, 0, {w: 256});
    P.plateText(`T${number}`, 0.4, 0, base + 1.6, -R + 0.02, PI, {w: 256});
  }, group);
  // --- moving parts: the slurry disc, three swirl rings on it, the shaft, the acid stream
  const pool = part(rcyl(R - 0.12, R - 0.12, 0.1, 0.03, 40), M.milk, group);
  const surface = new THREE.Group();
  group.add(surface);
  const rings = [0.55, 1.0, 1.42].map((rr, i) => {
    const g = new THREE.Group();
    surface.add(g);
    part(torusG(rr, 0.055, PI * (1.5 - i * 0.22), 30), M.white, g);
    return g;
  });
  const shaft = new THREE.Group();
  group.add(shaft);
  tpl('precipShaft', (P) => {
    P.rcyl(M.steel, 0.09, 0.09, 4.3, 0, 0, 0, 'y', 0.03, 14);
    // a coupling with three lugs up near the drive, so the turn reads above the slurry
    P.rcyl(M.steel, 0.2, 0.2, 0.26, 0, 1.95, 0, 'y', 0.05, 18);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2;
      P.box(M.yellow, 0.2, 0.1, 0.1, Math.cos(a) * 0.26, 1.95, Math.sin(a) * 0.26, 0.03, -a);
    }
    // two impellers: a lower paddle and an upper axial set
    for (const [y, rr] of [[-1.85, 0.72], [-0.75, 0.56]]) {
      P.rcyl(M.steel, 0.15, 0.15, 0.2, 0, y, 0, 'y', 0.04, 14);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2;
        P.box(M.blueDeep, rr, 0.06, 0.3, Math.cos(a) * rr * 0.6, y, Math.sin(a) * rr * 0.6, 0.02, -a);
      }
    }
  }, shaft);
  shaft.position.y = BRIDGE - 0.1 - 2.15; // the shaft's own centre, so its top meets the drive
  const stream = dose ? part(cylG(0.055, 0.085, 1, 12), M.white, group) : null;
  const S = {level: 0.6, phase: 0, dose: 0};
  const apply = () => {
    const y = lerp(LIQ0, LIQ1, S.level);
    pool.position.y = y;
    pool.visible = S.level > 0.004;
    surface.position.y = y + 0.055;
    surface.visible = pool.visible;
    rings[0].rotation.y = S.phase;
    rings[1].rotation.y = -S.phase * 0.72 + 1.1;
    rings[2].rotation.y = S.phase * 0.46 + 2.4;
    for (const [i, g] of rings.entries()) g.scale.setScalar(0.92 + 0.08 * Math.cos(S.phase * (0.6 + i * 0.2)));
    shaft.rotation.y = S.phase;
    if (stream) {
      // the acid falls from the nozzle to whatever the slurry surface is, so the two setters share one apply
      const top = NOZ.y - 0.2;
      const h = Math.max(top - y, 0.12);
      stream.visible = S.dose > 0.015;
      stream.scale.set(0.6 + 0.4 * S.dose, h, 0.6 + 0.4 * S.dose);
      stream.position.set(0, top - h / 2, NOZ.z);
    }
  };
  const setLevel = (k) => {
    S.level = sat(k);
    apply();
  };
  const setAgitator = (phase) => {
    S.phase = Number.isFinite(phase) ? phase : 0;
    apply();
  };
  const setDose = (k) => {
    S.dose = sat(k);
    apply();
  };
  apply();
  return {group, setLevel, setAgitator, setDose, rimY: RIM, dia: 2 * R, topY: BRIDGE + 1.15, liqRange: [LIQ0, LIQ1]};
}

// ================================================================ 3. the tank row
export function buildToyTankRow({n = 3, spacing = 4.6} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'tank-row';
  const N = Math.max(1, Math.round(n));
  const BASE = 0.3; // the shared plinth
  const RIM = BASE + 4.0;
  const L = (N - 1) * spacing + 5.2;
  const xs = Array.from({length: N}, (_, i) => (i - (N - 1) / 2) * spacing);
  tpl(`tankrow|${N}|${spacing}`, (P) => {
    P.strip(M.pad, -L / 2 - 5.6, 0, L / 2 + 1.6, 0, 15.0, 0.01);
    P.box(M.shade, L, BASE, 7.6, 0, BASE / 2, 0, 0.1);
    P.ext(M.blueLight, -L / 2 - 0.06, L / 2 + 0.06, BASE - 0.1, BASE + 0.04, -3.86, 3.86, 0.04);
    // the shared walkway down the +z side at the rim, a cross deck to each tank, a stair off the -x end
    P.deck(M.steel, L - 0.6, 1.6, 0, RIM, 4.6, ['+z', '-z']);
    for (const x of xs) P.deck(M.steel, 1.3, 2.1, x, RIM, 2.85, []);
    for (let i = 0; i <= Math.round(L / 3.0); i++) {
      const x = -L / 2 + 0.6 + (i * (L - 1.2)) / Math.max(1, Math.round(L / 3.0));
      for (const s of [-1, 1]) {
        P.bar(M.blue, [x, 0, 4.6 + s * 0.7], [x, RIM - 0.12, 4.6 + s * 0.7], 0.16);
        P.box(M.shade, 0.5, 0.12, 0.5, x, 0.06, 4.6 + s * 0.7, 0.04);
      }
    }
    // the stair up to the walkway off the -x end: two stringers with the treads between them
    const sx0 = -L / 2 - 4.5;
    for (const s of [-1, 1]) {
      P.bar(M.blue, [sx0, 0, 4.6 + s * 0.56], [sx0 + 4.8, RIM, 4.6 + s * 0.56], 0.24);
      P.bar(M.steel, [sx0 + 0.3, 1.05, 4.6 + s * 0.56], [sx0 + 4.8, RIM + 1.05, 4.6 + s * 0.56], 0.1);
      P.bar(M.blue, [sx0 + 4.7, 0, 4.6 + s * 0.56], [sx0 + 4.7, RIM - 0.1, 4.6 + s * 0.56], 0.16);
      for (let i = 1; i < 5; i++) {
        const u = i / 5;
        P.bar(M.steel, [sx0 + 4.8 * u, (RIM + 1.05) * u + 0.2, 4.6 + s * 0.56], [sx0 + 4.8 * u, RIM * u, 4.6 + s * 0.56], 0.09);
      }
    }
    for (let i = 0; i < 14; i++) {
      const u = (i + 0.5) / 14;
      P.ext(M.steel, sx0 + 4.8 * u - 0.17, sx0 + 4.8 * u + 0.17, RIM * u - 0.09, RIM * u, 4.6 - 0.52, 4.6 + 0.52, 0.03);
    }
    // the pipe gallery down the -z side: three pipes on trestles, a branch into each tank's dosing line
    const gz = -5.4;
    for (let i = 0; i <= N; i++) {
      const x = -L / 2 + 0.9 + (i * (L - 1.8)) / N;
      for (const s of [-1, 1]) P.bar(M.blue, [x, 0, gz + s * 0.55], [x, 2.78, gz + s * 0.55], 0.18);
      P.ext(M.blue, x - 0.14, x + 0.14, 2.78, 2.95, gz - 0.7, gz + 0.7, 0.05);
    }
    for (const [i, dz] of [-0.42, 0.0, 0.42].entries()) {
      const col = [M.teal, M.blueLight, M.white][i];
      P.rcyl(col, 0.17 - i * 0.02, 0.17 - i * 0.02, L - 1.0, 0, 3.12 + i * 0.02, gz + dz, 'x', 0.05, 20);
    }
    for (const x of xs) {
      // a riser off the teal (acid) main, up to the tank's dose line at 4.95
      P.rcyl(M.teal, 0.14, 0.14, 0.8, x, 3.12, gz - 0.05, 'z', 0.04, 16);
      P.rcyl(M.teal, 0.14, 0.14, 1.9, x, 4.03, gz + 0.3, 'y', 0.04, 16);
      P.rcyl(M.teal, 0.14, 0.14, 2.0, x, 4.95, gz + 1.3, 'z', 0.04, 16);
    }
    // the sign on the walkway rail
    P.box(M.white, 3.6, 0.52, 0.1, 0, RIM + 0.78, 5.42, 0.04);
    P.printText('PRECIPITATION', 0.34, 0, RIM + 0.78, 5.48, 0, {w: 1600});
  }, group);
  const tanks = xs.map((x, i) => {
    const t = buildToyPrecipTank({number: String(i + 1), ring: false, base: BASE, plinth: false, dose: true});
    t.group.position.x = x;
    group.add(t.group);
    return t;
  });
  const at = (i) => tanks[clamp(Math.round(i) | 0, 0, tanks.length - 1)];
  return {
    group,
    setLevel: (i, k) => at(i).setLevel(k),
    setAgitator: (i, phase) => at(i).setAgitator(phase),
    setDose: (i, k) => at(i).setDose(k),
    tanks: tanks.map((t, i) => ({x: xs[i], rimY: RIM})),
    length: L,
    rimY: RIM,
    topY: tanks[0].topY,
  };
}

// ================================================================ 4. the filter press
export function buildToyFilterPress({plates = 14} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'filter-press';
  const N = Math.max(3, Math.round(plates));
  const PT = 0.13; // plate thickness
  const HEAD = -3.0; // the fixed head's working face
  const RAM = 2.9; // the ram cylinder's face: the plate stack may never cross it
  const PY = 1.62; // the plates' centre height
  const BEAM = 2.46;
  const BZ = 1.0; // the two side beams
  tpl(`press|${N}`, (P) => {
    P.strip(M.pad, -4.6, 0, 5.4, 0, 5.4, 0.01);
    // the skid and its two pads
    P.ext(M.blue, -3.9, 5.0, 0, 0.34, -1.15, 1.15, 0.1);
    for (const x of [-3.3, 4.3]) P.ext(M.shade, x - 0.7, x + 0.7, 0, 0.1, -1.3, 1.3, 0.04);
    // the fixed head at -x: a thick plate with the slurry feed into its centre
    P.ext(M.blue, HEAD - 0.55, HEAD, 0.3, 2.9, -1.1, 1.1, 0.14);
    P.rcyl(M.teal, 0.2, 0.2, 1.1, HEAD - 1.1, PY, 0, 'x', 0.05, 20);
    P.rcyl(M.steel, 0.28, 0.28, 0.14, HEAD - 0.6, PY, 0, 'x', 0.04, 20);
    P.rcyl(M.teal, 0.2, 0.2, 1.4, HEAD - 1.6, 0.9, 0, 'y', 0.05, 20);
    P.printText('FILTER PRESS', 0.3, HEAD - 0.58, 1.95, 0, -PI / 2, {w: 1400});
    // the hydraulic cylinder from RAM back to the end frame
    P.rcyl(M.blueDeep, 0.38, 0.38, 1.0, RAM + 0.5, PY, 0, 'x', 0.08, 24);
    P.ext(M.blue, 3.9, 4.55, 0.3, 2.9, -1.1, 1.1, 0.14);
    P.ext(M.blue, 3.5, 4.8, 0.3, 1.0, -0.5, 0.5, 0.08);
    // the two side beams the plates hang from, clear of the plate bodies
    for (const s of [-1, 1]) {
      P.ext(M.steel, HEAD - 0.5, 4.6, BEAM - 0.12, BEAM + 0.12, s * BZ - 0.1, s * BZ + 0.1, 0.05);
      P.ext(M.blue, HEAD - 0.5, 4.6, BEAM + 0.12, BEAM + 0.3, s * BZ - 0.14, s * BZ + 0.14, 0.05);
    }
    // the drip tray under the plates and the filtrate launder along +z
    P.ext(M.panelMatte, HEAD - 0.3, 3.3, 0.34, 0.5, -0.95, 0.95, 0.06);
    P.ext(M.blueLight, HEAD - 0.4, 3.4, 0.42, 0.72, 0.95, 1.3, 0.06);
  }, group);
  // --- moving parts: the plate stack, the cake between the plates, the ram rod
  const unitPlate = () => {
    const g = new THREE.Group();
    tpl('pressPlate', (P) => {
      P.box(M.blue, PT, 1.96, 1.6, 0, 0, 0, 0.045);
      P.box(M.whiteMatte, PT + 0.03, 1.5, 1.2, 0, -0.06, 0, 0.05);
      P.box(M.yellow, PT + 0.05, 0.16, 0.44, 0, 1.06, 0, 0.04);
      P.rcyl(M.navy, 0.085, 0.085, 2 * BZ + 0.3, 0, 0.74, 0, 'z', 0.02, 12); // the bar that rides both beams
    }, g);
    return g;
  };
  const stack = new THREE.Group();
  group.add(stack);
  const plateG = [];
  const cakeG = [];
  for (let i = 0; i < N; i++) {
    const g = unitPlate();
    g.position.y = PY;
    stack.add(g);
    plateG.push(g);
    if (i < N - 1) {
      const c = part(rb(1, 1.3, 1.0, 0.05), M.cake, stack);
      c.position.y = PY - 0.06;
      cakeG.push(c);
    }
  }
  const ram = part(cylG(0.14, 0.14, 1, 14), M.steel, group);
  ram.rotation.z = -PI / 2; // local +y now runs along world +x, so scale.y stretches the rod
  const S = {open: 0, cake: 0.5};
  const apply = () => {
    const span = lerp(N * PT + (N - 1) * 0.02, RAM - HEAD - 0.6, ease(S.open));
    const pitch = span / Math.max(1, N - 1);
    const x0 = HEAD + 0.12 + PT / 2;
    for (let i = 0; i < N; i++) plateG[i].position.x = x0 + i * pitch;
    const gap = Math.max(pitch - PT, 0.012);
    const th = Math.min(gap * 0.88, 0.02 + 0.12 * S.cake);
    for (let i = 0; i < cakeG.length; i++) {
      cakeG[i].position.x = x0 + (i + 0.5) * pitch;
      cakeG[i].scale.set(th, 1, 1);
      cakeG[i].visible = S.cake > 0.02;
    }
    const follower = x0 + (N - 1) * pitch + PT / 2;
    const rodLen = Math.max(RAM + 0.02 - follower, 0.08);
    ram.scale.y = rodLen;
    ram.position.set(follower + rodLen / 2, PY, 0);
  };
  const setOpen = (k) => {
    S.open = sat(k);
    apply();
  };
  const setCake = (k) => {
    S.cake = sat(k);
    apply();
  };
  apply();
  return {group, setCake, setOpen, topY: BEAM + 0.3, length: 9.6};
}

// ================================================================ 5. the thickener
export function buildToyThickener({dia = 12} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'thickener';
  const R = Math.max(4, dia) / 2;
  const WALL = 2.6; // the rim
  const BRG = 3.25; // the bridge's chords
  const LIQ0 = 0.4;
  const LIQ1 = WALL - 0.45; // 0.45 of freeboard at the fullest: 2.15
  const PIER = 2.85; // the stationary centre pier's shoulder, clear of the pool
  const AL = R - 0.75; // the rake arms' reach
  tpl(`thickener|${R}`, (P) => {
    P.strip(M.pad, -R - 1.8, 0, R + 1.8, 0, 2 * R + 3.6, 0.01);
    // the ring plinth, the wall, the floor cone and the centre sump
    P.rcyl(M.shade, R + 0.55, R + 0.55, 0.2, 0, 0.1, 0, 'y', 0.07, 48);
    P.rpipe(M.white, R, R - 0.16, 2.4, 0, 1.4, 0, 'y', 0.05, 52);
    P.rcyl(M.blue, R + 0.06, R + 0.06, 0.26, 0, 0.36, 0, 'y', 0.07, 52);
    P.rcyl(M.panelMatte, 0.55, R - 0.14, 0.42, 0, 0.44, 0, 'y', 0.05, 48);
    // the launder channel round the outside of the rim, with its overflow pipe
    P.rpipe(M.panel, R + 0.62, R + 0.08, 0.52, 0, WALL - 0.3, 0, 'y', 0.05, 52);
    P.add(M.loaded, cg(`launder|${R}`, () => new THREE.RingGeometry(R + 0.14, R + 0.56, 52)), 0, WALL - 0.14, 0, -PI / 2, 0, 0);
    P.rcyl(M.blue, 0.26, 0.26, 1.9, R + 0.35, 1.1, 0, 'y', 0.05, 20);
    P.rcyl(M.blue, 0.26, 0.26, 1.6, R + 1.0, 0.25, 0, 'x', 0.05, 20);
    // the stationary centre pier: it carries the feed and the rake turns round it
    P.rcyl(M.blueLight, 0.95, 0.95, 2.45, 0, 1.62, 0, 'y', 0.07, 32);
    P.rcyl(M.panel, 1.02, 1.02, 0.14, 0, PIER + 0.07, 0, 'y', 0.04, 32);
    // the fixed truss bridge across the diameter on two external piers, the drive over the centre
    for (const s of [-1, 1]) {
      P.ext(M.blue, -R - 1.3, R + 1.3, BRG - 0.16, BRG + 0.08, s * 0.72 - 0.11, s * 0.72 + 0.11, 0.06);
      P.ext(M.blue, -R - 1.3, R + 1.3, BRG + 0.52, BRG + 0.66, s * 0.72 - 0.09, s * 0.72 + 0.09, 0.04);
    }
    for (let i = -Math.floor(R / 1.5); i <= Math.floor(R / 1.5); i++) {
      const x = i * 1.5;
      const d = i % 2 === 0 ? 0.75 : -0.75; // alternating, so the bay reads as a truss and not as a ladder
      for (const s of [-1, 1]) P.bar(M.blue, [x, BRG + 0.08, s * 0.72], [x + d, BRG + 0.52, s * 0.72], 0.08);
    }
    for (const s of [-1, 1]) {
      P.box(M.blue, 0.72, BRG - 0.05, 1.1, s * (R + 0.9), (BRG - 0.05) / 2, 0, 0.14);
      P.box(M.shade, 1.1, 0.18, 1.5, s * (R + 0.9), 0.09, 0, 0.05);
    }
    P.box(M.blueDeep, 1.35, 0.9, 1.15, 0, BRG + 0.55, 0, 0.18);
    P.rcyl(M.navy, 0.22, 0.22, 0.55, -0.95, BRG + 0.6, 0, 'x', 0.06, 18);
    // the feed: a pipe along the bridge and down into the pier's head
    P.rcyl(M.teal, 0.2, 0.2, R + 1.0, (R + 1.0) / 2 - 0.1, BRG + 0.22, 0.5, 'x', 0.05, 20);
    P.rcyl(M.teal, 0.2, 0.2, 0.5, -0.1, BRG + 0.0, 0.5, 'y', 0.05, 20);
    P.box(M.white, 2.9, 0.54, 0.1, 0, BRG + 0.3, 0.88, 0.04);
    P.printText('THICKENER', 0.34, 0, BRG + 0.3, 0.94, 0, {w: 1400});
  }, group);
  // --- moving parts: the pool and the rake, which turns on a collar round the pier
  const pool = part(rcyl(R - 0.18, R - 0.18, 0.1, 0.03, 48), M.loaded, group);
  const rake = new THREE.Group();
  group.add(rake);
  tpl(`rake|${R}`, (P) => {
    // yellow, like every working part in this kit, so the sweep reads against the blue bridge above it
    P.rpipe(M.yellow, 1.18, 1.03, 0.5, 0, 2.3, 0, 'y', 0.04, 28); // the collar, clear of the pier (r 0.95)
    for (const s of [-1, 1]) {
      P.ext(M.yellow, s > 0 ? 1.05 : -AL, s > 0 ? AL : -1.05, 2.18, 2.44, -0.15, 0.15, 0.07);
      P.rcyl(M.yellow, 0.22, 0.22, 0.5, s * 1.1, 2.8, 0, 'y', 0.05, 16); // the short mast, under the bridge chords
      P.rod(M.steel, [s * 1.1, 3.02, 0], [s * (AL - 0.3), 2.46, 0], 0.05, 8);
      // the blades, raked back, standing proud of the pool so the sweep reads
      for (let i = 0; i < 5; i++) {
        const x = s * (1.4 + (i * (AL - 1.8)) / 4);
        P.box(M.blueDeep, 0.5, 0.8, 0.14, x, 1.88, 0, 0.04, s * 0.5);
      }
      P.box(M.blueDeep, 0.22, 0.92, 0.5, s * (AL - 0.1), 1.84, 0, 0.05); // the squeegee at the tip
    }
  }, rake);
  const S = {level: 0.7, phase: 0};
  const apply = () => {
    pool.position.y = lerp(LIQ0, LIQ1, S.level);
    pool.visible = S.level > 0.004;
    rake.rotation.y = S.phase;
  };
  const setLevel = (k) => {
    S.level = sat(k);
    apply();
  };
  const setRake = (phase) => {
    S.phase = Number.isFinite(phase) ? phase : 0;
    apply();
  };
  apply();
  return {group, setRake, setLevel, rimY: WALL, topY: BRG + 1.0, dia: 2 * R};
}

// ================================================================ 6. the calcining shed
export function buildToyCalcineShed({w = 14, d = 8} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'calcine-shed';
  const W = Math.max(10, w);
  const D = Math.max(7, d);
  const EAVE = 5.0;
  const RIDGE = 7.0;
  const STACK = 9.0; // the one thing in this kit allowed to reach 9 m
  const AX = 2.4; // the kiln's axis, low enough to stay in view under the roof's high edge
  const TILT = (2 * PI) / 180; // 2 deg down toward +x
  const KR = 1.1;
  const KL = W - 4.4;
  const SX = -W / 2 + 2.0;
  const SZ = -D / 2 - 1.3; // the stack stands clear of the shed, so it never pierces the roof
  const CH = {x: KL / 2 + 1.9, y: 1.55}; // the discharge chute's lip
  tpl(`calcine|${W}|${D}`, (P) => {
    P.strip(M.pad, -W / 2 - 1.0, 0, W / 2 + 1.6, 0, D + 5.4, 0.01);
    // The frame: three bents, open on every side, carrying ONE monopitch roof whose high side (RIDGE) faces +z and
    // falls away to EAVE at -z. A gable would roof the kiln over at this camera's 36 deg: the slope falling away
    // keeps the drum, the feed hopper and the chute in view through the open +z face.
    const zHi = D / 2 - 0.5;
    const zLo = -(D / 2 - 0.5);
    const a = Math.atan2(RIDGE - EAVE, D - 1.0);
    for (const x of [-W / 2 + 0.6, 0, W / 2 - 0.6]) {
      P.box(M.blue, 0.42, RIDGE, 0.42, x, RIDGE / 2, zHi, 0.11);
      P.box(M.blue, 0.42, EAVE, 0.42, x, EAVE / 2, zLo, 0.11);
      for (const z of [zHi, zLo]) P.box(M.shade, 0.8, 0.14, 0.8, x, 0.07, z, 0.05);
      P.add(M.blue, rb(0.3, 0.26, Math.hypot(D - 1.0, RIDGE - EAVE), 0.08), x, (EAVE + RIDGE) / 2, 0, -a, 0, 0);
    }
    // the two eaves beams and a knee brace at each high column, so the open bay still reads braced
    P.ext(M.blue, -W / 2 + 0.4, W / 2 - 0.4, RIDGE - 0.14, RIDGE + 0.14, zHi - 0.16, zHi + 0.16, 0.06);
    P.ext(M.blue, -W / 2 + 0.4, W / 2 - 0.4, EAVE - 0.14, EAVE + 0.14, zLo - 0.16, zLo + 0.16, 0.06);
    for (const x of [-W / 2 + 0.6, W / 2 - 0.6]) P.bar(M.blue, [x, RIDGE - 1.3, zHi], [x + (x < 0 ? 1.3 : -1.3), RIDGE - 0.2, zHi], 0.2);
    // the roof sheet and its two fascias
    P.add(M.roof, rb(W + 0.5, 0.16, Math.hypot(D + 0.4, RIDGE - EAVE) + 0.3, 0.07), 0, (EAVE + RIDGE) / 2 + 0.18, 0, -a, 0, 0);
    P.add(M.blueLight, rb(W + 0.7, 0.52, 0.3, 0.07), 0, RIDGE - 0.1, D / 2 + 0.24, 0, 0, 0);
    P.add(M.blueLight, rb(W + 0.7, 0.4, 0.3, 0.07), 0, EAVE - 0.16, -D / 2 - 0.24, 0, 0, 0);
    P.printText('CALCINING', 0.32, 0, RIDGE - 0.1, D / 2 + 0.41, 0, {w: 1400});
    // the kiln's two trunnion pedestals, at the riding rings
    for (const sx of [-1, 1]) {
      const x = sx * KL * 0.3;
      const ay = AX - x * Math.tan(TILT);
      P.ext(M.shade, x - 0.85, x + 0.85, 0, 0.12, -1.95, 1.95, 0.05);
      P.ext(M.blue, x - 0.62, x + 0.62, 0.08, ay - 1.42, -1.7, 1.7, 0.18);
      P.ext(M.blueDeep, x - 0.72, x + 0.72, ay - 1.46, ay - 1.26, -1.8, 1.8, 0.08);
      for (const sz of [-1, 1]) {
        const rr = 0.38;
        const dz = (KR + 0.18 + rr) * Math.sin(PI / 4);
        const dy = (KR + 0.18 + rr) * Math.cos(PI / 4);
        P.rcyl(M.steel, rr, rr, 0.6, x, ay - dy, sz * dz, 'x', 0.07, 22);
        P.bar(M.blueDeep, [x, ay - 1.26, sz * dz], [x, ay - dy, sz * dz], 0.26);
      }
    }
    // the inlet hood and feed hopper at -x, with the breeching duct off to the stack
    const hx = -KL / 2 - 1.6;
    P.ext(M.blue, hx - 0.9, hx + 0.8, 0.1, AX + 1.55, -1.5, 1.5, 0.24);
    P.ext(M.white, hx - 0.76, hx + 0.66, AX + 1.42, AX + 1.62, -1.6, 1.6, 0.07);
    P.add(M.blueLight, rcyl(0.42, 1.25, 1.2, 0.08, 4), hx + 0.1, AX + 2.3, 0, 0, PI / 4, 0);
    P.rcyl(M.yellow, 1.3, 1.3, 0.18, hx + 0.1, AX + 2.86, 0, 'y', 0.05, 4);
    P.rcyl(M.steel, 0.3, 0.3, 0.5, hx + 0.1, AX + 1.75, 0, 'y', 0.06, 18);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + PI / 4;
      P.bar(M.blue, [hx + 0.1 + Math.cos(a) * 1.0, AX + 1.6, Math.sin(a) * 1.0], [hx + 0.1 + Math.cos(a) * 1.0, AX + 2.4, Math.sin(a) * 1.0], 0.1);
    }
    // the breeching duct: out of the hood's -z flank, then along x to the stack, all outside the roofline
    P.rcyl(M.panelMatte, 0.42, 0.42, Math.abs(SZ + 1.4) + 0.4, hx + 0.1, AX + 0.9, (SZ - 1.4) / 2, 'z', 0.07, 20);
    P.rcyl(M.panelMatte, 0.42, 0.42, Math.abs(SX - hx - 0.1) + 0.5, (SX + hx + 0.1) / 2, AX + 0.9, SZ, 'x', 0.07, 20);
    // the stack: 9.0 m to the top of its cap band — the one thing in the kit that reaches it
    P.box(M.shade, 1.5, 0.2, 1.5, SX, 0.1, SZ, 0.06);
    P.rcyl(M.white, 0.42, 0.38, STACK - 1.04, SX, (0.2 + STACK - 0.18) / 2, SZ, 'y', 0.07, 26);
    P.rcyl(M.blue, 0.46, 0.46, 0.2, SX, 2.4, SZ, 'y', 0.05, 26);
    P.rcyl(M.blue, 0.44, 0.44, 0.2, SX, 5.6, SZ, 'y', 0.05, 26);
    P.rcyl(M.red, 0.46, 0.44, 0.18, SX, STACK - 0.09, SZ, 'y', 0.05, 26);
    for (const s of [-1, 1]) P.rod(M.steel, [SX, 6.6, SZ], [SX + s * 2.1, 0.2, SZ - 1.6], 0.045, 8);
    // the discharge hood at +x and its chute down to a bin
    const ox = KL / 2 + 1.0;
    P.ext(M.blue, ox - 0.5, ox + 1.1, 1.2, AX + 1.2, -1.4, 1.4, 0.22);
    P.ext(M.blueDeep, ox - 0.3, ox + 0.9, 0.9, 1.3, -1.0, 1.0, 0.12);
    P.add(M.blueLight, rcyl(0.34, 0.78, 0.9, 0.07, 4), ox + 0.8, CH.y + 0.42, 0, 0, PI / 4, 0);
    P.rcyl(M.yellow, 0.36, 0.36, 0.14, CH.x, CH.y + 0.02, 0, 'y', 0.04, 18);
    P.ext(M.blue, CH.x - 1.0, CH.x + 1.0, 0, 0.3, -1.0, 1.0, 0.07);
    for (const s of [-1, 1]) P.bar(M.blue, [ox + 0.1, 0.1, s * 1.2], [ox + 0.1, 1.2, s * 1.2], 0.14);
  }, group);
  // --- moving parts: the drum in a tilted carrier, the haze over the stack, the powder out of the chute
  const carrier = new THREE.Group();
  carrier.position.y = AX;
  carrier.rotation.z = -TILT;
  group.add(carrier);
  const drum = new THREE.Group();
  carrier.add(drum);
  tpl(`kilnDrum|${KL}`, (P) => {
    P.rcyl(M.white, KR, KR, KL, 0, 0, 0, 'x', 0.16, 36);
    for (const sx of [-1, 1]) {
      P.rcyl(M.yellow, KR + 0.18, KR + 0.18, 0.56, sx * KL * 0.3, 0, 0, 'x', 0.1, 36);
      P.rcyl(M.blue, KR + 0.04, KR + 0.04, 0.24, sx * (KL / 2 - 0.9), 0, 0, 'x', 0.07, 36);
    }
    P.rcyl(M.steel, KR + 0.22, KR + 0.22, 0.26, -KL * 0.06, 0, 0, 'x', 0.05, 40);
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * PI * 2;
      P.add(M.steel, rb(0.2, 0.18, 0.14, 0.04), -KL * 0.06, Math.cos(a) * (KR + 0.32), Math.sin(a) * (KR + 0.32), a, 0, 0);
    }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * PI * 2 + PI / 16;
      P.add(M.blueDeep, rb(KL - 1.2, 0.16, 0.26, 0.06), 0, Math.cos(a) * (KR + 0.03), Math.sin(a) * (KR + 0.03), a, 0, 0);
    }
  }, drum);
  const haze = part(cylG(1.0, 0.18, 1, 20), hazeMat(), group);
  haze.renderOrder = 3;
  haze.position.set(SX, STACK - 0.45, SZ);
  haze.scale.y = 0.9;
  const fall = part(cylG(0.2, 0.34, 1, 14), M.powder, group);
  const heap = part(cg('calcHeap', () => new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2)), M.powder, group);
  const setKiln = (phase) => {
    drum.rotation.x = Number.isFinite(phase) ? phase : 0;
  };
  const setHeat = (k) => {
    // a thin cone over the lip that flares WIDER (not taller) with k, so the model never passes 9.0 m
    const u = sat(k);
    haze.visible = u > 0.02;
    haze.scale.set(0.3 + 0.55 * u, 0.9, 0.3 + 0.55 * u);
    haze.material.opacity = 0.22 * sstep(u / 0.3) * (0.4 + 0.6 * u);
  };
  const setOut = (k) => {
    const u = sat(k);
    const h = CH.y - 0.06;
    fall.visible = u > 0.02;
    fall.scale.set(0.45 + 0.55 * u, h, 0.45 + 0.55 * u);
    fall.position.set(CH.x, 0.3 + h / 2 - 0.24, 0);
    heap.visible = u > 0.02;
    heap.scale.set(0.5 + 0.7 * u, 0.2 + 0.3 * u, 0.5 + 0.7 * u);
    heap.position.set(CH.x, 0.3, 0);
  };
  setKiln(0);
  setHeat(0);
  setOut(0);
  return {group, setKiln, setHeat, setOut, topY: STACK, eaves: EAVE, ridge: RIDGE, chute: V3(CH.x, CH.y, 0)};
}

// ================================================================ 7. the bag stack
export function buildToyBagStack({rows = 2, cols = 3, filled = 6, seed = 1} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'bag-stack';
  const RW = Math.max(1, Math.round(rows));
  const CL = Math.max(1, Math.round(cols));
  const PITCH = 1.35;
  const PALLET = 0.14;
  const R = rng(seed);
  // seeded at build time only: a small yaw and lean per bag, so the stack is not a perfect grid
  const jit = [];
  for (let i = 0; i < RW * CL; i++) jit.push([(R() - 0.5) * 0.18, (R() - 0.5) * 0.1, (R() - 0.5) * 0.08]);
  tpl(`bagPad|${RW}|${CL}`, (P) => {
    P.strip(M.pad, -(CL * PITCH) / 2 - 0.4, 0, (CL * PITCH) / 2 + 0.4, 0, RW * PITCH + 0.8, 0.01);
  }, group);
  // the pallet rides with its bag, so a slot that is not filled yet is bare ground, not a loose pallet
  const bagTpl = (g) =>
    tpl('bulkBag', (P) => {
      for (const dz of [-0.46, 0, 0.46]) P.ext(M.pallet, -0.6, 0.6, 0.05, PALLET, dz - 0.1, dz + 0.1, 0.03);
      for (const dx of [-0.5, 0, 0.5]) P.ext(M.wood, dx - 0.09, dx + 0.09, 0, 0.06, -0.6, 0.6, 0.02);
      // 1.0 x 1.0 x 1.2, a skirt at the foot, a printed panel on +z, four lifting straps and a filling spout
      P.add(M.whiteMatte, rb(1.0, 1.2, 1.0, 0.16), 0, PALLET + 0.6, 0);
      P.add(M.panelMatte, rb(1.03, 0.14, 1.03, 0.05), 0, PALLET + 0.2, 0);
      P.box(M.blueLight, 0.86, 0.26, 0.04, 0, PALLET + 0.72, 0.5, 0.03);
      P.printText('RE OXIDE', 0.19, 0, PALLET + 0.72, 0.53);
      P.rcyl(M.panel, 0.17, 0.17, 0.14, 0, PALLET + 1.25, 0, 'y', 0.03, 16);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) P.bar(M.panelMatte, [sx * 0.4, PALLET + 1.14, sz * 0.4], [sx * 0.17, PALLET + 1.34, sz * 0.17], 0.09);
    }, g);
  const bags = [];
  for (let r = 0; r < RW; r++)
    for (let c = 0; c < CL; c++) {
      const i = r * CL + c;
      const g = new THREE.Group();
      bagTpl(g);
      g.position.set((c - (CL - 1) / 2) * PITCH + jit[i][1], 0, (r - (RW - 1) / 2) * PITCH + jit[i][2]);
      g.rotation.y = jit[i][0];
      group.add(g);
      bags.push(g);
    }
  const setFilled = (n) => {
    const m = clamp(Math.round(Number.isFinite(n) ? n : 0), 0, bags.length);
    for (let i = 0; i < bags.length; i++) bags[i].visible = i < m;
  };
  setFilled(filled);
  return {group, setFilled, count: bags.length, topY: PALLET + 1.36, footprint: [CL * PITCH, RW * PITCH]};
}

// ================================================================ 8. the bagger
export function buildToyBagger({} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'bagger';
  const DECK = 0.3; // the weigh deck's top
  const SPOUT = 1.95; // the spout's lip, where the bag's mouth is clamped: low, so the sleeve stays short
  const GATE = 3.0; // the hopper's outlet, 0.4 clear of the spout so the powder stream reads
  const TOP = 4.6;
  tpl('bagger', (P) => {
    P.strip(M.pad, -2.4, 0, 2.4, 0, 4.4, 0.01);
    // the four-post frame and its top beams
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        P.box(M.blue, 0.26, TOP, 0.26, sx * 1.35, TOP / 2, sz * 1.2, 0.08);
        P.box(M.shade, 0.6, 0.12, 0.6, sx * 1.35, 0.06, sz * 1.2, 0.05);
      }
    for (const sz of [-1, 1]) P.ext(M.blue, -1.5, 1.5, TOP - 0.2, TOP, sz * 1.2 - 0.13, sz * 1.2 + 0.13, 0.06);
    for (const sx of [-1, 1]) P.ext(M.blue, sx * 1.35 - 0.13, sx * 1.35 + 0.13, TOP - 0.2, TOP, -1.2, 1.2, 0.06);
    for (const sx of [-1, 1]) P.ext(M.blue, sx * 1.35 - 0.11, sx * 1.35 + 0.11, SPOUT + 0.6, SPOUT + 0.76, -1.2, 1.2, 0.05);
    // the hopper, its yellow slide gate and the spout with a clamp ring
    P.add(M.blueLight, rcyl(0.36, 1.05, 0.98, 0.08, 4), 0, GATE + 0.49, 0, 0, PI / 4, 0);
    P.rcyl(M.white, 1.08, 1.08, 0.5, 0, GATE + 1.22, 0, 'y', 0.07, 4);
    P.ext(M.yellow, -0.62, 0.9, GATE - 0.12, GATE + 0.02, -0.5, 0.5, 0.04);
    P.rcyl(M.navy, 0.14, 0.14, 0.44, 1.02, GATE - 0.05, 0, 'x', 0.04, 14);
    P.rcyl(M.steel, 0.34, 0.34, 0.5, 0, SPOUT + 0.25, 0, 'y', 0.06, 20);
    P.rcyl(M.yellow, 0.42, 0.42, 0.16, 0, SPOUT + 0.02, 0, 'y', 0.04, 20);
    // the weigh deck on four load cells, with a pallet on it
    P.ext(M.steel, -0.95, 0.95, DECK - 0.14, DECK, -0.95, 0.95, 0.05);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.rcyl(M.navy, 0.13, 0.13, DECK - 0.14, sx * 0.75, (DECK - 0.14) / 2, sz * 0.75, 'y', 0.03, 14);
    for (const dz of [-0.46, 0, 0.46]) P.ext(M.pallet, -0.6, 0.6, DECK + 0.05, DECK + 0.14, dz - 0.1, dz + 0.1, 0.03);
    for (const dx of [-0.5, 0, 0.5]) P.ext(M.wood, dx - 0.09, dx + 0.09, DECK, DECK + 0.06, -0.6, 0.6, 0.02);
    // the control box and a sign on the -x post
    P.box(M.white, 0.5, 0.7, 0.42, -1.6, 1.5, 0.5, 0.08);
    P.box(M.glass, 0.06, 0.34, 0.3, -1.84, 1.62, 0.5, 0.03);
    P.box(M.white, 2.6, 0.46, 0.1, 0, 1.95, 1.38, 0.04);
    P.printText('BAGGER', 0.28, 0, 1.95, 1.44, 0, {w: 1200});
  }, group);
  // --- moving parts: the bag (swelling), the mouth sleeve that follows it, the powder stream
  const bag = new THREE.Group();
  bag.position.y = DECK + 0.14;
  group.add(bag);
  tpl('baggerBag', (P) => {
    P.add(M.whiteMatte, rb(1.0, 1.2, 1.0, 0.16), 0, 0.6, 0);
    P.add(M.panelMatte, rb(1.03, 0.12, 1.03, 0.04), 0, 0.22, 0);
    P.box(M.blueLight, 0.84, 0.24, 0.04, 0, 0.74, 0.5, 0.03);
  }, bag);
  const sleeve = part(cylG(0.34, 0.44, 1, 18), M.panelMatte, group);
  const chute = part(cylG(0.2, 0.3, 1, 14), M.powder, group);
  const setFill = (k) => {
    const u = ease(sat(k));
    const sy = 0.42 + 0.58 * u;
    const sxz = 0.56 + 0.44 * u;
    bag.scale.set(sxz, sy, sxz);
    const top = DECK + 0.14 + 1.2 * sy;
    const h = Math.max(SPOUT - 0.02 - top, 0.1);
    sleeve.scale.set(0.9 + 0.1 * u, h, 0.9 + 0.1 * u);
    sleeve.position.set(0, SPOUT - 0.02 - h / 2, 0);
  };
  const setChute = (k) => {
    const u = sat(k);
    const h = Math.max(GATE - 0.12 - (SPOUT + 0.5), 0.1);
    chute.visible = u > 0.02;
    chute.scale.set(0.5 + 0.5 * u, h, 0.5 + 0.5 * u);
    chute.position.set(0, GATE - 0.12 - h / 2, 0);
  };
  setFill(0.3);
  setChute(0);
  return {group, setFill, setChute, topY: GATE + 1.47, bagAt: V3(0, DECK + 0.14, 0)};
}

// ================================================================ 9. the weighbridge
export function buildToyWeighbridge({} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'weighbridge';
  const L = 16.0;
  const WD = 3.6;
  const DY = 0.3; // the deck plate's top
  tpl('weighbridge', (P) => {
    P.strip(M.pad, -L / 2 - 4.0, 0, L / 2 + 4.0, 0, 14.0, 0.01);
    // the pit kerb, the deck plate on four load cells, a ramp off each end
    for (const s of [-1, 1]) P.ext(M.whiteMatte, -L / 2 - 0.2, L / 2 + 0.2, 0, DY, s * (WD / 2 + 0.26) - 0.26, s * (WD / 2 + 0.26) + 0.26, 0.07);
    P.ext(M.steel, -L / 2, L / 2, DY - 0.16, DY, -WD / 2, WD / 2, 0.05);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        P.rcyl(M.navy, 0.2, 0.2, DY - 0.16, sx * (L / 2 - 1.2), (DY - 0.16) / 2, sz * (WD / 2 - 0.6), 'y', 0.04, 16);
        P.box(M.shade, 0.6, 0.06, 0.6, sx * (L / 2 - 1.2), 0.03, sz * (WD / 2 - 0.6), 0.03);
      }
    for (const s of [-1, 1]) {
      const a = Math.atan2(DY, 2.6);
      P.add(M.panelMatte, rb(2.7, 0.14, WD, 0.05), s * (L / 2 + 1.3), DY / 2, 0, 0, 0, s * a);
    }
    // yellow edge stripes on the deck, a centre line and a stop bar
    for (const s of [-1, 1]) P.strip(M.bay, -L / 2 + 0.2, s * (WD / 2 - 0.18), L / 2 - 0.2, s * (WD / 2 - 0.18), 0.16, DY + 0.01);
    for (let i = 0; i < 8; i++) P.strip(M.lane, -L / 2 + 0.6 + i * 2.0, 0, -L / 2 + 1.6 + i * 2.0, 0, 0.14, DY + 0.01);
    P.strip(M.lane, L / 2 - 1.2, -WD / 2 + 0.2, L / 2 - 1.2, WD / 2 - 0.2, 0.26, DY + 0.01);
    // the kiosk on -z, its window facing the deck (so the camera's default view sees its front)
    const kx = 4.2;
    const kz = -4.3;
    P.ext(M.shade, kx - 1.7, kx + 1.7, 0, 0.18, kz - 1.5, kz + 1.5, 0.05);
    P.box(M.white, 3.0, 2.3, 2.5, kx, 1.33, kz, 0.2);
    P.box(M.blue, 3.2, 0.22, 2.7, kx, 2.56, kz, 0.08);
    P.box(M.glass, 2.1, 0.86, 0.1, kx, 1.62, kz + 1.33, 0.05);
    P.box(M.blue, 0.86, 1.9, 0.1, kx + 1.52, 1.13, kz - 0.6, 0.05, PI / 2);
    P.ext(M.steel, kx + 1.5, kx + 2.4, 0.1, 0.22, kz - 1.0, kz - 0.2, 0.04);
    P.printText('WEIGHBRIDGE', 0.3, kx, 2.15, kz + 1.29, 0, {w: 1500});
    // the display board's post and frame at -x, facing the deck (+z), with its two lamps
    P.box(M.shade, 0.7, 0.16, 0.7, -3.4, 0.08, -3.1, 0.05);
    P.box(M.blue, 0.26, 2.5, 0.26, -3.4, 1.25, -3.1, 0.07);
    P.box(M.blue, 2.7, 1.3, 0.2, -3.4, 2.95, -3.1, 0.1);
    P.rcyl(M.red, 0.13, 0.13, 0.12, -3.4, 1.95, -2.98, 'z', 0.03, 14);
    P.rcyl(M.green, 0.13, 0.13, 0.12, -3.4, 1.6, -2.98, 'z', 0.03, 14);
  }, group);
  // --- the board's screen: setPlate swaps a cached texture in, so the same string is free to repeat
  const screen = new THREE.Mesh(planeG(2.3, 0.95), new THREE.MeshStandardMaterial({color: TOY.navy, roughness: 0.42}));
  screen.position.set(-3.4, 2.95, -2.99);
  screen.receiveShadow = true;
  group.add(screen);
  let shown = null;
  const setPlate = (text) => {
    const s = String(text ?? '');
    if (s === shown) return;
    shown = s;
    screen.material.map = textTex(s, {color: TOY.yellow, w: 768, h: 256, font: '800 130px Inter, system-ui, sans-serif'});
    screen.material.needsUpdate = true;
  };
  setPlate('— — —');
  return {group, setPlate, deck: {length: L, width: WD, y: DY}, topY: 3.6};
}

// ================================================================ 10. the border post
export function buildToyBorderPost({} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'border-post';
  const CAN = {y: 5.2, h: 0.36, w: 9.0, d: 11.4}; // the canopy slab: top at 5.38, under 6
  const LANE = 3.1; // the two lane centres, at z = +/- LANE
  const STOP = 3.4; // the stop bar / barrier, traffic running along +x
  const POLE = 7.5; // the flagpole, the tallest thing here
  tpl('borderpost', (P) => {
    P.strip(M.pad, -12.0, 0, 9.0, 0, 15.0, 0.008);
    // the lanes, their queue lines and stop bars
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) P.strip(M.lane, -11.0 + i * 1.6, s * (LANE + 1.9), -10.2 + i * 1.6, s * (LANE + 1.9), 0.16);
      P.strip(M.lane, STOP, s * (LANE - 1.85), STOP, s * (LANE + 1.85), 0.3);
      P.strip(M.bay, -9.0, s * 1.2, 7.0, s * 1.2, 0.14);
    }
    for (let i = 0; i < 7; i++) P.strip(M.bay, -5.4 + i * 1.5, -1.1, -4.4 + i * 1.5, 1.1, 0.2);
    // the island down the middle, kerbed, carrying the canopy's three columns
    P.ext(M.whiteMatte, -4.4, 4.4, 0, 0.24, -1.15, 1.15, 0.08);
    P.ext(M.panelMatte, -4.2, 4.2, 0.24, 0.3, -1.0, 1.0, 0.04);
    for (const x of [-3.6, 0, 3.6]) {
      P.box(M.blue, 0.56, CAN.y - 0.1, 0.56, x, (CAN.y - 0.1) / 2 + 0.24, 0, 0.14);
      P.box(M.blueDeep, 0.78, 0.26, 0.78, x, 0.4, 0, 0.08);
      for (const s of [-1, 1]) P.bar(M.blue, [x, CAN.y - 0.9, 0], [x, CAN.y - 0.1, s * 1.5], 0.16);
    }
    // the canopy: a slab with a blue fascia, a white soffit, downlights
    P.ext(M.white, -CAN.w / 2, CAN.w / 2, CAN.y, CAN.y + CAN.h, -CAN.d / 2, CAN.d / 2, 0.14);
    for (const s of [-1, 1]) P.ext(M.blueLight, -CAN.w / 2 + 0.5, CAN.w / 2 - 0.5, CAN.y + CAN.h, CAN.y + CAN.h + 0.07, s * LANE - 0.5, s * LANE + 0.5, 0.03);
    for (const s of [-1, 1]) P.ext(M.blue, -CAN.w / 2 - 0.1, CAN.w / 2 + 0.1, CAN.y - 0.2, CAN.y + CAN.h + 0.02, s * CAN.d / 2 - 0.16, s * CAN.d / 2 + 0.16, 0.07);
    for (const s of [-1, 1]) P.ext(M.blue, s * CAN.w / 2 - 0.16, s * CAN.w / 2 + 0.16, CAN.y - 0.2, CAN.y + CAN.h + 0.02, -CAN.d / 2 - 0.1, CAN.d / 2 + 0.1, 0.07);
    for (const s of [-1, 1]) for (const x of [-2.6, 0, 2.6]) P.rcyl(M.panel, 0.2, 0.2, 0.1, x, CAN.y - 0.05, s * LANE, 'y', 0.03, 16);
    P.printText('LEACHLINE  ·  BORDER POST', 0.4, 0, CAN.y + 0.1, CAN.d / 2 + 0.19, 0, {w: 2048});
    // two glass booths on the island, under the canopy
    for (const s of [-1, 1]) {
      const bx = s * 2.1;
      P.box(M.white, 1.9, 0.3, 1.5, bx, 0.39, 0, 0.08);
      P.box(M.glass, 1.7, 1.7, 1.3, bx, 1.4, 0, 0.12);
      P.box(M.blue, 2.0, 0.22, 1.6, bx, 2.36, 0, 0.08);
      for (const sz of [-1, 1]) P.box(M.blue, 0.14, 1.7, 0.14, bx + s * 0.88, 1.4, sz * 0.6, 0.04);
      P.box(M.panel, 0.5, 0.12, 0.5, bx, 1.12, s * 0.7, 0.04);
    }
    // the barrier bases, one per lane, standing on the island so nothing is buried in the kerb
    for (const s of [-1, 1]) {
      P.box(M.white, 0.7, 0.95, 0.56, STOP, 0.715, s * 1.0, 0.1);
      P.box(M.blue, 0.78, 0.14, 0.64, STOP, 1.26, s * 1.0, 0.05);
      P.rcyl(M.steel, 0.16, 0.16, 0.34, STOP, 1.19, s * 1.3, 'z', 0.04, 16);
      P.box(M.red, 0.24, 0.46, 0.2, STOP - 0.44, 1.02, s * 1.0, 0.05);
    }
    // the office off the -x -z corner
    const ox = -8.2;
    const oz = -6.0;
    P.ext(M.shade, ox - 3.3, ox + 3.3, 0, 0.2, oz - 1.9, oz + 1.9, 0.06);
    P.box(M.white, 6.0, 3.0, 3.2, ox, 1.7, oz, 0.24);
    P.box(M.roof, 6.4, 0.3, 3.6, ox, 3.33, oz, 0.1);
    P.box(M.blue, 6.2, 0.2, 3.4, ox, 3.12, oz, 0.07);
    for (const x of [-1.7, 0.1, 1.9]) {
      P.box(M.white, 1.3, 1.1, 0.1, ox + x, 1.95, oz + 1.61, 0.06);
      P.box(M.glass, 1.12, 0.92, 0.1, ox + x, 1.95, oz + 1.65, 0.05);
    }
    P.box(M.blue, 1.0, 2.1, 0.1, ox - 2.4, 1.25, oz + 1.62, 0.06);
    P.box(M.shade, 1.3, 0.14, 0.5, ox - 2.4, 0.27, oz + 1.95, 0.04);
    P.printText('IMMIGRATION', 0.34, ox + 0.1, 2.75, oz + 1.64, 0, {w: 1500});
    // the flagpole, out beyond the office so it never crowds the canopy
    P.box(M.shade, 0.8, 0.2, 0.8, -3.0, 0.1, -8.4, 0.06);
    P.rcyl(M.panel, 0.11, 0.08, POLE - 0.2, -3.0, (0.2 + POLE) / 2, -8.4, 'y', 0.03, 16);
    P.rcyl(M.yellow, 0.14, 0.1, 0.16, -3.0, POLE - 0.08, -8.4, 'y', 0.04, 16);
    P.box(M.red, 0.06, 0.85, 1.4, -2.94, POLE - 0.75, -7.65, 0.03);
    // the sign gantry at -x: posts to 5.4, a board under 6
    for (const s of [-1, 1]) {
      P.box(M.blue, 0.34, 5.4, 0.34, -10.4, 2.7, s * 6.1, 0.09);
      P.box(M.shade, 0.7, 0.18, 0.7, -10.4, 0.09, s * 6.1, 0.05);
    }
    P.ext(M.blue, -10.56, -10.24, 5.4, 5.72, -6.25, 6.25, 0.1);
    P.box(M.white, 0.14, 1.3, 7.4, -10.4, 4.6, 0, 0.1);
    P.box(M.blue, 0.2, 0.18, 7.6, -10.4, 5.32, 0, 0.06);
    P.printText('STOP  ·  DECLARE CARGO', 0.5, -10.49, 4.6, 0, -PI / 2, {w: 2048});
  }, group);
  // --- moving parts: one barrier arm per lane
  const arms = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(STOP, 1.19, s * 1.4);
    group.add(pivot);
    tpl(`barrierArm|${s}`, (P) => {
      const len = 3.6;
      P.rcyl(M.white, 0.1, 0.1, len, 0, 0, (s * len) / 2, 'z', 0.03, 14);
      for (let i = 0; i < 5; i++) P.rcyl(M.red, 0.115, 0.115, 0.34, 0, 0, s * (0.35 + i * 0.72), 'z', 0.03, 14);
      P.rcyl(M.steel, 0.16, 0.16, 0.22, 0, 0, 0, 'z', 0.04, 16);
      P.box(M.red, 0.28, 0.28, 0.07, 0, 0, s * (len - 0.06), 0.03);
    }, pivot);
    return {pivot, s};
  });
  const setBarrier = (k) => {
    const a = ease(sat(k)) * (PI / 2);
    for (const {pivot, s} of arms) pivot.rotation.x = -s * a;
  };
  setBarrier(0);
  return {group, setBarrier, lanes: [-1, 1].map((s) => ({z: s * LANE, stopX: STOP})), canopyY: CAN.y + CAN.h, topY: POLE};
}

// ================================================================ 11. the stream monitoring station
export function buildToyMonitorStation({} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'monitor-station';
  const DECK = 2.19; // the deck's walking surface, clear of the water
  const HUT = {w: 2.2, h: 2.0, d: 2.0};
  const BOOM = {x: -1.35, y: DECK + 0.1, len: 2.0};
  tpl('monitor', (P) => {
    // four stilts off the bed with cross bracing, and a bank footing on +x
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        P.box(M.blue, 0.22, DECK, 0.22, sx * 0.95, DECK / 2, sz * 0.95, 0.06);
        P.box(M.shade, 0.46, 0.14, 0.46, sx * 0.95, 0.07, sz * 0.95, 0.05);
        P.bar(M.blue, [sx * 0.95, 0.5, -0.95], [sx * 0.95, DECK - 0.35, 0.95], 0.09);
      }
    for (const sz of [-1, 1]) P.bar(M.blue, [-0.95, 0.5, sz * 0.95], [0.95, DECK - 0.35, sz * 0.95], 0.09);
    // the deck with a rail on three sides (the -x side is left open for the boom)
    P.deck(M.steel, 2.7, 2.5, 0, DECK, 0, ['+z', '-z', '+x']);
    // the hut: a window on +z, a door on -x
    P.box(M.white, HUT.w, HUT.h, HUT.d, 0.1, DECK + HUT.h / 2, 0, 0.18);
    P.box(M.blue, HUT.w + 0.12, 0.2, HUT.d + 0.12, 0.1, DECK + HUT.h + 0.08, 0, 0.07);
    P.box(M.glass, 1.2, 0.8, 0.1, 0.1, DECK + 1.25, HUT.d / 2 + 0.02, 0.05);
    P.box(M.white, 1.34, 0.94, 0.08, 0.1, DECK + 1.25, HUT.d / 2 - 0.01, 0.05);
    P.box(M.blue, 0.1, 1.6, 0.8, 0.1 - HUT.w / 2 - 0.01, DECK + 0.82, 0.3, 0.05);
    P.printText('GAUGING', 0.22, 0.1, DECK + 1.78, HUT.d / 2 + 0.03, 0, {w: 1200});
    // the roof slab and the tilted solar panel on it
    P.box(M.roof, HUT.w + 0.4, 0.14, HUT.d + 0.4, 0.1, DECK + HUT.h + 0.25, 0, 0.06);
    for (const sz of [-1, 1]) P.bar(M.steel, [0.1, DECK + HUT.h + 0.32, sz * 0.6], [0.1, DECK + HUT.h + 0.32 + (sz > 0 ? 0.42 : 0.14), sz * 0.6], 0.07);
    P.add(M.navy, rb(1.7, 0.08, 1.3, 0.03), 0.1, DECK + HUT.h + 0.62, 0, -0.22, 0, 0);
    P.add(M.blueLight, rb(1.78, 0.05, 1.38, 0.02), 0.1, DECK + HUT.h + 0.58, 0, -0.22, 0, 0);
    // the staff gauge on a post in the water at +x, banded white and navy
    P.rcyl(M.steel, 0.09, 0.09, 2.5, 1.85, 1.25, 1.35, 'y', 0.03, 14);
    P.box(M.whiteMatte, 0.26, 2.3, 0.06, 1.85, 1.2, 1.44, 0.02);
    for (let i = 0; i < 7; i++) P.box(M.navy, 0.27, 0.16, 0.04, 1.85, 0.2 + i * 0.32, 1.47, 0.02);
    P.box(M.shade, 0.4, 0.16, 0.4, 1.85, 0.08, 1.35, 0.05);
    // the boom's pivot bracket on the -x deck edge
    P.box(M.blue, 0.4, 0.42, 0.5, BOOM.x + 0.1, BOOM.y - 0.08, 0, 0.07);
    P.rcyl(M.steel, 0.12, 0.12, 0.42, BOOM.x, BOOM.y, 0, 'z', 0.03, 16);
  }, group);
  // --- the sampling boom: a pivot the setter turns, so the sampler swings down into the water
  const boom = new THREE.Group();
  boom.position.set(BOOM.x, BOOM.y, 0);
  group.add(boom);
  tpl('monitorBoom', (P) => {
    P.ext(M.steel, -BOOM.len, 0.1, -0.07, 0.07, -0.07, 0.07, 0.03);
    P.bar(M.steel, [-BOOM.len * 0.55, 0.05, 0], [-0.05, 0.42, 0], 0.07);
    P.rcyl(M.teal, 0.12, 0.12, 0.34, -BOOM.len + 0.06, -0.2, 0, 'y', 0.04, 14);
    P.rcyl(M.white, 0.14, 0.14, 0.3, -BOOM.len + 0.06, -0.5, 0, 'y', 0.04, 14);
    P.box(M.yellow, 0.2, 0.12, 0.2, -BOOM.len + 0.06, -0.08, 0, 0.03);
  }, boom);
  const setArm = (k) => {
    boom.rotation.z = ease(sat(k)) * 1.15;
  };
  const samplerAt = (k) => {
    const a = ease(sat(k)) * 1.15;
    const x = -(BOOM.len - 0.06);
    return V3(BOOM.x + x * Math.cos(a) + 0.5 * Math.sin(a), BOOM.y + x * Math.sin(a) - 0.5 * Math.cos(a), 0);
  };
  setArm(0);
  return {group, setArm, deckY: DECK, topY: DECK + HUT.h + 0.86, samplerAt};
}
