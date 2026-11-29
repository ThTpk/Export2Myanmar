// Leachline — the hill, the pipes and the water of a toy ion-adsorption-clay rare earth mine.
// Built in the toy airport's look (airport-shared/style.js) with site-shared/site.js's conventions: one buffer
// geometry per field, built once; setters that only rewrite attribute arrays and instance matrices and then call
// refresh(); cached geometry; generous bevels. 1 unit = 1 metre, +y up, origin on the ground at the model's centre,
// the world places and rotates the group. Every setter is a pure function of its argument: calling it twice, or out
// of order, gives the same frame. Colours come from TOY only, plus the four LIQ liquids below. Nothing stands above 9 m.
//
//   buildToyLeachHill({w = 72, d = 64, h = 7.8, benches = 3, seed = 7, res = 0.4})
//       -> {group, setWet(k), setScar(k), heightAt(x, z), benchY(i), benchRing(i), toeRing(), summitY, rise, tread,
//           run, benches, dims: {w, d, h}, bounds: {x0, x1, z0, z1}}
//       A terraced mesa: `benches` flat treads 6 m wide cut round it, each rise = h / benches high, the batters
//       between them at 34 deg. The benches are concentric, so benchRing(i) is a closed ring; a summit plateau is
//       left only while min(w, d) / 2 > benches * (rise / tan34 + 6), which the defaults satisfy. h is clamped to
//       8.0 m, because the bushes and the clay grain stand about 0.7 m on top of it.
//       setWet(k): a wet front creeps down from the crest, the clay darkening behind it; k = 1 reaches the toe.
//       setScar(k): 0 = green speckle on the treads with bushes standing on them, 1 = bare clay.
//       heightAt(x, z): metres in, metres out, in the hill's own frame; no setter changes it.
//   buildToyBorehole({depth = 7}) -> {group, setJet(k), topY, capR, depth}
//   buildToyInjectionField({ring = <18 m line along x>, n = 9, seed = 2})
//       -> {group, setFlow(k), holes: [{x, z}], header: {y, dia}, manifoldAt, ring}
//   buildToyCollectionTrench({length = 24, depth = 1.2})
//       -> {group, setLevel(k), setSeep(k), length, depth, innerW, weirAt, uphill: '-z', fallTo: '+x'}
//       It runs along x and falls to the weir box at +x; the hill stands on its -z side, which is the wall
//       setSeep stains, so at the kit's usual camera azimuth the stains face the lens.
//   buildToyPond({w = 16, d = 12, depth = 2, lined = true, seed = 4})
//       -> {group, setLevel(k), setTint(colour), setRipple(k), waterY(k), inletAt, outletAt, crestY, lined, dims}
//   buildToyStream({points = <36 m S curve along x>, width = 3})
//       -> {group, setTaint(k), setFoam(k), length, width, pointAt(s), headAt, tailAt}
//   buildToyPipeRun({points = <22 m along x>, dia = 0.35, trestle = 0.6})
//       -> {group, setFlow(k), length, pipeY, dia, pointAt(s), ends: [a, b]}
//   buildToySeepFace({w = 10, h = 3}) -> {group, setSeep(k), w, h, faceTopZ, toeZ}
import * as THREE from 'three';
import {TOY, toyMat, rbox, mesh, labelTexture} from '../airport-shared/style.js';

/** the only new hex in the kit: the four liquids */
export const LIQ = {
  raw: '#9fd8e8', // fresh ammonium sulphate solution — pale, clean
  loaded: '#c8a85e', // pregnant leach solution — amber, it has the rare earths in it
  milk: '#e8e3d2', // oxalate slurry in the precipitation tanks
  taint: '#a8b27a', // the contaminated stream — sickly green-grey
};

// ================================================================ maths
const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sat = (v) => clamp(v, 0, 1);
const sstep = (u) => {
  u = sat(u);
  return u * u * (3 - 2 * u);
};
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const TAN34 = Math.tan((34 * PI) / 180);

/** signed distance to a 2a x 2b rectangle with corners rounded by r (negative inside) */
function sdRoundRect(x, z, a, b, r) {
  r = Math.min(r, a, b);
  const qx = Math.abs(x) - a + r;
  const qz = Math.abs(z) - b + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}

function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed + 1, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x, y, seed = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  return (
    lerp(lerp(hash2(ix, iy, seed), hash2(ix + 1, iy, seed), ux), lerp(hash2(ix, iy + 1, seed), hash2(ix + 1, iy + 1, seed), ux), uy) * 2 - 1
  );
}
function fbm(x, y, seed = 0, oct = 3) {
  let s = 0;
  let a = 0.5;
  let f = 1;
  let n = 0;
  for (let o = 0; o < oct; o++) {
    s += a * vnoise(x * f + o * 13.7, y * f - o * 7.3, seed + o * 31);
    n += a;
    a *= 0.5;
    f *= 2.03;
  }
  return s / n;
}
/** the only randomness in the kit: seeded, used at build time, never inside a setter */
const rng = (seed) => {
  let r = (Math.abs(Math.round(seed)) * 104729 + 7) % 233280;
  return () => (r = (r * 9301 + 49297) % 233280) / 233280;
};

// ================================================================ geometry cache
const GEO = new Map();
const cg = (key, make) => {
  let g = GEO.get(key);
  if (!g) GEO.set(key, (g = make()));
  return g;
};
/** a rounded box; r defaults to a generous 18% of the smallest side */
function rb(w, h, d, r) {
  r = r ?? Math.min(w, h, d) * 0.18;
  r = Math.min(r, Math.min(w, h, d) / 2 - 1e-3);
  if (r < 0.02) return cg(`b|${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
  return rbox(w, h, d, r, r < 0.06 ? 1 : r < 0.13 ? 2 : 3);
}
const cylG = (r0, r1, h, seg = 20) => cg(`cy|${r0}|${r1}|${h}|${seg}`, () => new THREE.CylinderGeometry(r0, r1, h, seg));
const planeG = (w, h) => cg(`pl|${w.toFixed(3)}|${h.toFixed(3)}`, () => new THREE.PlaneGeometry(w, h));
const torusG = (r, t, seg = 32) => cg(`to|${r.toFixed(3)}|${t.toFixed(3)}|${seg}`, () => new THREE.TorusGeometry(r, t, 6, seg).rotateX(-PI / 2));
const sphG = (r) => cg(`sp|${r.toFixed(3)}`, () => new THREE.SphereGeometry(r, 12, 8));

/** a rounded rect outline as a THREE.Shape (its x/y read as the world's x/z) */
function rrShape(a, b, r) {
  r = clamp(r, 0.001, Math.min(a, b) - 1e-3);
  const s = new THREE.Shape();
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.quadraticCurveTo(a, -b, a, -b + r);
  s.lineTo(a, b - r);
  s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b);
  s.quadraticCurveTo(-a, b, -a, b - r);
  s.lineTo(-a, -b + r);
  s.quadraticCurveTo(-a, -b, -a + r, -b);
  return s;
}
/** the iso-line sdRoundRect(x, z, a, b, r) = -c as a closed polyline [[x, z], ...] whose last point is its first */
function rrContour(a, b, r, c, n = 56) {
  const A = Math.max(a - c, 0.4);
  const B = Math.max(b - c, 0.4);
  const R = Math.max(r - c, 0.35);
  const out = rrShape(A, B, R)
    .getPoints(Math.max(3, Math.round(n / 8)))
    .map((p) => [p.x, p.y]);
  out.push([out[0][0], out[0][1]]);
  return out;
}

// ================================================================ materials
const MM = {};
function mats() {
  if (MM.clay) return MM;
  Object.assign(MM, {
    clay: new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: 0.95}),
    water: new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: 0.18, metalness: 0.1}),
    clayFlat: toyMat(TOY.cardboard, {rough: 0.95}),
    clayCut: toyMat(TOY.trunk, {rough: 0.95}),
    concrete: toyMat(TOY.panel, {rough: 0.9}),
    concreteDeep: toyMat(TOY.shade, {rough: 0.88}),
    white: toyMat(TOY.white, {paint: true, rough: 0.5}),
    blue: toyMat(TOY.blue, {paint: true, rough: 0.48}),
    blueDeep: toyMat(TOY.blueDeep, {paint: true, rough: 0.48}),
    blueLight: toyMat(TOY.blueLight, {paint: true, rough: 0.5}),
    steel: toyMat(TOY.shade, {rough: 0.42, metal: 0.25}),
    navy: toyMat(TOY.navy, {rough: 0.7}),
    liner: toyMat(TOY.navy, {rough: 0.55}),
    yellow: toyMat(TOY.yellow, {paint: true, rough: 0.5}),
    green: toyMat(TOY.green, {rough: 0.74}),
    greenDeep: toyMat(TOY.greenDeep, {rough: 0.74}),
    raw: toyMat(LIQ.raw, {rough: 0.18, metal: 0.1}),
    loaded: toyMat(LIQ.loaded, {rough: 0.18, metal: 0.1}),
    stain: toyMat(LIQ.loaded, {rough: 0.3}),
    foam: toyMat(TOY.white, {rough: 0.6}),
  });
  return MM;
}
/** the liquid materials are cached per colour, so setTint swaps a material instead of mutating a shared one */
const liqMat = (colour) => toyMat(colour, {rough: 0.18, metal: 0.1});

const LBL = new Map();
/** a printed plate: the texture's alpha is the print, it never casts a shadow */
function labelMat(text, opts = {}) {
  const key = text + JSON.stringify(opts);
  let m = LBL.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: labelTexture(text, opts),
      roughness: 0.6,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    m.userData.noCast = true;
    LBL.set(key, m);
  }
  return m;
}
/** a flat print of height h, facing +z turned by ry, or laid on the ground with rx = -PI / 2 */
function print(mat, h, x, y, z, ry = 0, rx = 0) {
  const a = mat.map.image.width / mat.map.image.height;
  const m = new THREE.Mesh(planeG(h * a, h), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0);
  m.receiveShadow = true;
  return m;
}

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
function inst(geo, mat, n, cast = true) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
  im.castShadow = cast && !mat.transparent && !mat.userData.noCast;
  im.receiveShadow = true;
  im.frustumCulled = false;
  return im;
}
/** a cylinder lying along x (axis +x), centred at (x, y, z) and turned by ry about +y */
function pipeX(mat, r, len, x, y, z, ry = 0, seg = 18) {
  const m = new THREE.Mesh(cylG(r, r, len, seg), mat);
  m.position.set(x, y, z);
  m.rotation.set(0, ry, PI / 2);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** a round rod between two points */
function rod(mat, a, b, r = 0.05, seg = 12) {
  const A = V3(...a);
  const d = V3(...b).sub(A);
  const len = d.length() || 1e-3;
  const m = new THREE.Mesh(cylG(r, r, 1, seg), mat);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
  m.scale.y = len;
  m.castShadow = m.receiveShadow = true;
  return m;
}

// ================================================================ polylines
/** an arc-length table over a polyline [[x, z], ...]; closed when the last point equals the first */
function polyline(pts) {
  const P = pts.map(([x, z]) => [x, z]);
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const total = cum[cum.length - 1] || 1e-3;
  const closed = Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1e-6;
  /** position, unit direction and heading at arc length s (clamped, or wrapped when the line is closed) */
  const at = (s) => {
    const u = closed ? ((s % total) + total) % total : clamp(s, 0, total);
    let i = 1;
    while (i < cum.length - 1 && cum[i] < u) i++;
    const seg = cum[i] - cum[i - 1] || 1e-6;
    const t = (u - cum[i - 1]) / seg;
    const dx = (P[i][0] - P[i - 1][0]) / seg;
    const dz = (P[i][1] - P[i - 1][1]) / seg;
    return {x: lerp(P[i - 1][0], P[i][0], t), z: lerp(P[i - 1][1], P[i][1], t), dx, dz, a: Math.atan2(-dz, dx)};
  };
  return {pts: P, cum, total, closed, at};
}

// ================================================================ grid meshes
/** a nu x nv vertex grid with position / normal / colour, indexed; positions are written once and never move */
function gridGeo(nu, nv) {
  const N = nu * nv;
  const pos = new Float32Array(N * 3);
  const nor = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const idx = new Uint32Array((nu - 1) * (nv - 1) * 6);
  let t = 0;
  for (let j = 0; j < nv - 1; j++)
    for (let i = 0; i < nu - 1; i++) {
      const a = j * nu + i;
      idx[t++] = a;
      idx[t++] = a + nu;
      idx[t++] = a + 1;
      idx[t++] = a + 1;
      idx[t++] = a + nu;
      idx[t++] = a + nu + 1;
    }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return {geo, pos, nor, col, N, nu, nv};
}
function seal(G) {
  G.geo.computeVertexNormals();
  G.geo.computeBoundingSphere();
  G.geo.computeBoundingBox();
}
function earthMesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  m.name = name;
  return m;
}

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
const tmpT = new THREE.Color();
const C_CLAY = new THREE.Color(TOY.cardboard);
const C_CUT = new THREE.Color(TOY.trunk);
const C_VEG = new THREE.Color(TOY.green);
const C_VEGD = new THREE.Color(TOY.greenDeep);
const C_LINER = new THREE.Color(TOY.navy);
const C_CLEAN = new THREE.Color(TOY.blueLight);
const C_TAINT = new THREE.Color(LIQ.taint);
const C_LOADED = new THREE.Color(LIQ.loaded);

// ================================================================ the leach hill
export function buildToyLeachHill({w = 72, d = 64, h = 7.8, benches = 3, seed = 7, res = 0.4} = {}) {
  const M = mats();
  const H = clamp(h, 1, 8.0); // the bushes and the clay grain add ~0.7 m on top, and nothing goes above 9 m
  const n = Math.max(1, Math.round(benches));
  const rise = H / n;
  const TREAD = 6.0;
  const RUN = rise / TAN34;
  const A = w / 2;
  const B = d / 2;
  const rc = Math.min(A, B) * 0.3;
  const T = n * (RUN + TREAD);
  const MG = 4; // the flat apron round the footprint

  // ---- the profile: terraces as a function of p, the inward distance from the footprint edge
  const prof0 = (p) => {
    if (p <= 0) return 0;
    if (p >= T) return H;
    const i = Math.min(n - 1, Math.floor(p / (RUN + TREAD)));
    const q = p - i * (RUN + TREAD);
    return q <= RUN ? i * rise + (rise * q) / RUN : (i + 1) * rise;
  };
  const bat0 = (p) => {
    if (p <= 0 || p >= T) return 0;
    const i = Math.min(n - 1, Math.floor(p / (RUN + TREAD)));
    return p - i * (RUN + TREAD) <= RUN ? 1 : 0;
  };
  // a 3-tap blur rounds the break at every crest and toe, so no bench edge is a hard crease
  const prof = (p) => (prof0(p - 0.5) + 2 * prof0(p) + prof0(p + 0.5)) / 4;
  const batter = (p) => (bat0(p - 0.6) + 2 * bat0(p) + bat0(p + 0.6)) / 4;

  /** the hill's surface height; metres in, metres out, in the hill's own frame */
  function heightAt(x, z) {
    const p = -sdRoundRect(x, z, A, B, rc);
    let y = prof(p);
    if (p > 0.3) y += (0.05 + 0.08 * batter(p)) * fbm(x * 0.33, z * 0.33, seed, 3) * sat((p - 0.3) / 1.2);
    return y;
  }
  const speckle = (x, z) => 0.5 + 0.5 * fbm(x * 0.85, z * 0.85, seed + 3, 2);
  /** how much vegetation stands at (x, z) for a scar of k: flat ground only, the sparsest patches go first */
  const vegAt = (x, z, k, p) => (1 - batter(p)) * sat(((1 - k) * 0.95 - speckle(x, z)) / 0.18) * sat((p - 0.8) / 1.5);

  // ---- the clay heightfield
  const x0 = -A - MG;
  const x1 = A + MG;
  const z0 = -B - MG;
  const z1 = B + MG;
  const nu = Math.round((x1 - x0) / res) + 1;
  const nv = Math.round((z1 - z0) / res) + 1;
  const G = gridGeo(nu, nv);
  const PA = new Float32Array(G.N);
  const BA = new Float32Array(G.N);
  const TN = new Float32Array(G.N);
  const SP = new Float32Array(G.N);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i;
      const x = lerp(x0, x1, i / (nu - 1));
      const z = lerp(z0, z1, j / (nv - 1));
      const p = -sdRoundRect(x, z, A, B, rc);
      G.pos[k * 3] = x;
      G.pos[k * 3 + 1] = heightAt(x, z);
      G.pos[k * 3 + 2] = z;
      PA[k] = p;
      BA[k] = batter(p);
      TN[k] = fbm(x * 0.14, z * 0.14, seed + 9, 2);
      SP[k] = speckle(x, z);
    }
  seal(G);

  // ---- the bushes on the treads, thinned out by setScar
  const R = rng(seed + 1);
  const bushes = [];
  for (let z = z0 + 2; z < z1 - 2; z += 1.8)
    for (let x = x0 + 2; x < x1 - 2; x += 1.8) {
      const bx = x + (R() - 0.5) * 1.3;
      const bz = z + (R() - 0.5) * 1.3;
      const p = -sdRoundRect(bx, bz, A, B, rc);
      const deep = R() < 0.4;
      if (p < 1.2 || batter(p) > 0.25) continue;
      bushes.push({x: bx, z: bz, y: heightAt(bx, bz), s: 0.17 + R() * 0.26, ry: R() * 6, p, deep});
    }
  const bushLit = inst(sphG(1), M.green, bushes.length);
  const bushDeep = inst(sphG(1), M.greenDeep, bushes.length);

  const group = new THREE.Group();
  group.name = 'leach-hill';
  group.add(earthMesh(G.geo, M.clay, 'leach-hill-clay'), bushLit, bushDeep);

  const st = {wet: 0, scar: 0};
  const last = {wet: NaN, scar: NaN};
  function rebuild() {
    const frontY = lerp(H + 1.2, -0.6, st.wet); // the wet front creeps from above the crest to under the toe
    for (let k = 0; k < G.N; k++) {
      const y = G.pos[k * 3 + 1];
      const p = PA[k];
      const wet = p > 0.2 ? sstep((y - frontY) / 1.6) : 0;
      const veg = (1 - BA[k]) * sat(((1 - st.scar) * 0.95 - SP[k]) / 0.18) * sat((p - 0.8) / 1.5);
      tmpA.copy(C_CLAY).lerp(C_CUT, 0.85 * BA[k] + 0.1);
      if (veg > 0) tmpA.lerp(SP[k] > 0.42 ? C_VEG : C_VEGD, veg * 0.86);
      if (wet > 0) tmpA.lerp(tmpB.copy(C_CUT).multiplyScalar(0.52), wet * 0.8);
      const g = 1 + 0.045 * TN[k];
      G.col[k * 3] = tmpA.r * g;
      G.col[k * 3 + 1] = tmpA.g * g;
      G.col[k * 3 + 2] = tmpA.b * g;
    }
    G.geo.attributes.color.needsUpdate = true;
    bushes.forEach((b, i) => {
      const s = b.s * sstep(vegAt(b.x, b.z, st.scar, b.p) * 1.1);
      const live = s > 0.03 ? mat4(b.x, b.y + s * 0.42, b.z, 0, b.ry, 0, s, s * 0.78, s) : ZERO;
      bushLit.setMatrixAt(i, b.deep ? ZERO : live);
      bushDeep.setMatrixAt(i, b.deep ? live : ZERO);
    });
    bushLit.instanceMatrix.needsUpdate = true;
    bushDeep.instanceMatrix.needsUpdate = true;
  }
  const refresh = () => {
    if (last.wet === st.wet && last.scar === st.scar) return;
    last.wet = st.wet;
    last.scar = st.scar;
    rebuild();
  };
  refresh();

  return {
    group,
    setWet(k) {
      st.wet = sat(k);
      refresh();
    },
    setScar(k) {
      st.scar = sat(k);
      refresh();
    },
    heightAt,
    /** the tread height of bench i, counted 0 = lowest */
    benchY: (i) => clamp(Math.round(i) + 1, 1, n) * rise,
    /** a closed polyline [[x, z], ...] (last point = first) down the centre of bench i's tread */
    benchRing: (i, samples = 56) => rrContour(A, B, rc, clamp(Math.round(i), 0, n - 1) * (RUN + TREAD) + RUN + TREAD / 2, samples),
    /** the footprint outline at grade, for the toe road and the collection trench */
    toeRing: (samples = 56) => rrContour(A, B, rc, 0.2, samples),
    summitY: H,
    rise,
    tread: TREAD,
    run: RUN,
    benches: n,
    dims: {w, d, h: H},
    bounds: {x0, x1, z0, z1},
  };
}

// ================================================================ a single borehole
export function buildToyBorehole({depth = 7} = {}) {
  const M = mats();
  const group = new THREE.Group();
  group.name = 'borehole';
  const capR = 0.25; // 0.5 m across
  const capH = 0.4;
  const PR = 0.09; // the standpipe, 0.18 m across
  const PH = 1.6;
  const capTop = 0.14 + capH;
  const topY = capTop + PH;
  // the concrete collar in the clay, the blue cap on it, the standpipe out of the cap
  group.add(mesh(cylG(capR + 0.16, capR + 0.2, 0.18, 24), M.concreteDeep, 0, 0.05, 0));
  group.add(mesh(rb(2 * capR, capH, 2 * capR, 0.08), M.blue, 0, 0.14 + capH / 2, 0));
  group.add(mesh(rb(2 * capR + 0.1, 0.07, 2 * capR + 0.1, 0.03), M.blueDeep, 0, capTop, 0));
  group.add(mesh(cylG(PR, PR, PH, 16), M.white, 0, capTop + PH / 2, 0));
  group.add(mesh(cylG(PR + 0.045, PR + 0.045, 0.1, 16), M.blueLight, 0, topY - 0.3, 0));
  group.add(mesh(rb(0.2, 0.16, 0.2, 0.05), M.blueDeep, 0, topY + 0.02, 0));
  // the hose stub: an elbow off the head that turns down over the cap, so the jet lands inside it
  const JX = 0.18;
  group.add(pipeX(M.navy, 0.07, 0.3, JX / 2, topY - 0.14, 0));
  group.add(mesh(cylG(0.062, 0.062, 0.34, 14), M.navy, JX, topY - 0.3, 0));
  // the jet: a thin tapered cylinder down into the cap, its length set by setJet
  const jetTop = topY - 0.45;
  const jet = mesh(cylG(0.05, 0.022, 1, 12), M.raw, JX, jetTop, 0);
  jet.castShadow = false;
  group.add(jet);

  const setJet = (k) => {
    const len = (jetTop - capTop + 0.02) * sat(k);
    jet.visible = len > 0.02;
    jet.scale.y = Math.max(len, 1e-3);
    jet.position.set(JX, jetTop - len / 2, 0);
  };
  setJet(0);
  return {group, setJet, topY, capR, depth};
}

// ================================================================ the injection field
export function buildToyInjectionField({ring = null, n = 9, seed = 2} = {}) {
  const M = mats();
  const RING = ring && ring.length > 1 ? ring : [[-9, 0], [9, 0]];
  const line = polyline(RING);
  const N = Math.max(1, Math.round(n));
  const DIA = 0.35;
  const TRES = 0.6;
  const PIPE_Y = TRES + DIA / 2 + 0.06;
  const group = new THREE.Group();
  group.name = 'injection-field';

  // ---- the boreholes, evenly spaced along the ring, each set 0.9 m to the ring's left (the uphill side)
  const SET = 1.7; // how far off the ring the collars stand, on its left (the uphill side of a bench ring)
  const holes = [];
  for (let i = 0; i < N; i++) {
    const s = line.closed ? (line.total * i) / N : N === 1 ? line.total / 2 : 1.0 + ((line.total - 2.0) * i) / (N - 1);
    const p = line.at(s);
    // the collar faces the header: its local +x points back at the ring, so its hose stub runs that way
    holes.push({s, x: p.x - SET * p.dz, z: p.z + SET * p.dx, ry: Math.atan2(p.dx, p.dz), hx: p.x, hz: p.z});
  }
  const boreholes = holes.map((hl) => {
    const b = buildToyBorehole({depth: 7});
    b.group.position.set(hl.x, 0, hl.z);
    b.group.rotation.y = hl.ry;
    group.add(b.group);
    return b;
  });

  // ---- the header pipe on trestles, following the ring, with flanges at the joints
  const steps = Math.max(2, Math.round(line.total / 1.4));
  const samples = [];
  for (let i = 0; i <= steps; i++) samples.push(line.at((line.total * i) / steps));
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    group.add(rod(M.blueLight, [a.x, PIPE_Y, a.z], [b.x, PIPE_Y, b.z], DIA / 2, 16));
  }
  for (let i = 0; i < samples.length; i += 3) {
    const a = samples[i];
    group.add(pipeX(M.white, DIA / 2 + 0.07, 0.1, a.x, PIPE_Y, a.z, a.a, 20));
  }
  for (let s = 0.8; s <= line.total - 0.4; s += 3.0) {
    const a = line.at(s);
    for (const sgn of [-1, 1]) group.add(mesh(rb(0.14, TRES, 0.14, 0.04), M.steel, a.x + sgn * 0.3 * -a.dz, TRES / 2, a.z + sgn * 0.3 * a.dx));
    const sad = mesh(rb(0.26, 0.12, 0.9, 0.05), M.steel, a.x, TRES + 0.06, a.z);
    sad.rotation.y = a.a;
    group.add(sad);
  }
  // a hose from the header down to each collar's head
  for (const hl of holes) {
    const head = boreholes[0].topY - 0.14;
    group.add(rod(M.navy, [hl.hx, PIPE_Y - 0.08, hl.hz], [hl.x + 0.3 * (hl.hx - hl.x) / SET, head, hl.z + 0.3 * (hl.hz - hl.z) / SET], 0.055, 10));
  }

  // ---- the valve manifold at the start of the ring
  const m0 = line.at(0);
  const man = new THREE.Group();
  man.position.set(m0.x, 0, m0.z);
  man.rotation.y = -m0.a;
  group.add(man);
  man.add(mesh(rb(2.0, 0.2, 1.4, 0.06), M.concrete, -0.5, 0.1, 0));
  man.add(mesh(rb(1.4, 0.18, 1.0, 0.05), M.blue, -0.5, 0.92, 0));
  for (const sx of [-1.05, 0.05]) for (const sz of [-0.38, 0.38]) man.add(mesh(rb(0.12, 0.72, 0.12, 0.04), M.steel, sx, 0.56, sz));
  for (let i = 0; i < 3; i++) {
    const x = -1.05 + i * 0.55;
    man.add(mesh(cylG(0.09, 0.09, 0.5, 14), M.white, x, 1.26, 0));
    man.add(mesh(rb(0.16, 0.14, 0.16, 0.04), M.blueDeep, x, 1.42, 0));
    man.add(mesh(torusG(0.18, 0.045, 18), M.yellow, x, 1.56, 0));
  }
  man.add(print(labelMat('INJ', {color: TOY.white, font: '800 150px Inter, system-ui, sans-serif'}), 0.3, -0.5, 1.015, 0.2, 0, -PI / 2));
  const manifoldAt = V3(m0.x, 1.0, m0.z);

  // ---- the header's level stripe: a band on the pipe's crown that grows out of the manifold
  const bands = [];
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    const len = Math.max(Math.hypot(b.x - a.x, b.z - a.z), 1e-3);
    const m = mesh(rb(len, 0.06, DIA * 0.5, 0.02), M.raw, (a.x + b.x) / 2, PIPE_Y + DIA / 2 - 0.01, (a.z + b.z) / 2);
    m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    m.castShadow = false;
    group.add(m);
    bands.push({m, s0: (line.total * i) / steps, len});
  }

  const setFlow = (k) => {
    const front = sat(k) * (line.total + 2);
    for (const b of bands) {
      const f = sat((front - b.s0) / b.len);
      b.m.visible = f > 0.02;
      b.m.scale.x = Math.max(f, 1e-3);
      const a = line.at(b.s0 + (b.len * f) / 2);
      b.m.position.x = a.x;
      b.m.position.z = a.z;
    }
    boreholes.forEach((bh, i) => bh.setJet(sat(front - holes[i].s - 0.6)));
  };
  setFlow(0);
  return {group, setFlow, holes: holes.map((hl) => ({x: hl.x, z: hl.z})), header: {y: PIPE_Y, dia: DIA}, manifoldAt, ring: RING};
}

// ================================================================ the collection trench
export function buildToyCollectionTrench({length = 24, depth = 1.2} = {}) {
  const M = mats();
  const L = Math.max(4, length);
  const D = clamp(depth, 0.5, 3);
  const INNER = 1.6;
  const WALL = 0.3;
  const RIM = 0.35; // the wall tops stand this far above grade
  const half = INNER / 2;
  const group = new THREE.Group();
  group.name = 'collection-trench';

  // the weir box at the low end (+x), and the ground: clay either side and across both ends, so the trench
  // reads as a channel cut into it rather than a trough standing on nothing
  const wx = L / 2 + 1.1;
  const OUTER = half + WALL + 0.15;
  const AW = 3.0;
  const X0 = -L / 2 - 1.1;
  const X1 = wx + 2.3;
  for (const sz of [-1, 1]) group.add(mesh(rb(X1 - X0, 0.5, AW, 0.12), M.clayFlat, (X0 + X1) / 2, -0.25, sz * (OUTER + AW / 2)));
  group.add(mesh(rb(1.1, 0.5, 2 * (OUTER + AW), 0.12), M.clayFlat, X0 + 0.55, -0.25, 0));
  group.add(mesh(rb(1.2, 0.5, 2 * (OUTER + AW), 0.12), M.clayFlat, X1 - 0.6, -0.25, 0));
  // the two walls, the floor slab and the head wall that closes the upstream end
  for (const sz of [-1, 1]) {
    group.add(mesh(rb(L, D + RIM + 0.25, WALL, 0.07), M.concreteDeep, 0, RIM - (D + RIM + 0.25) / 2, sz * (half + WALL / 2)));
    group.add(mesh(rb(L, 0.08, WALL + 0.06, 0.03), M.blueLight, 0, RIM + 0.02, sz * (half + WALL / 2)));
  }
  group.add(mesh(rb(L, 0.25, INNER + 2 * WALL, 0.06), M.concreteDeep, 0, -D - 0.125, 0));
  group.add(mesh(rb(0.5, D + RIM + 0.25, INNER + 2 * WALL, 0.07), M.concreteDeep, -L / 2 - 0.25, RIM - (D + RIM + 0.25) / 2, 0));
  // the liner: navy over the floor and the lower part of the two inner faces
  const LH = D * 0.65; // the liner stops well below grade, so the channel does not read as one black band
  group.add(mesh(rb(L - 0.06, 0.05, INNER - 0.02, 0.02), M.liner, 0, -D + 0.025, 0));
  for (const sz of [-1, 1]) group.add(mesh(rb(L - 0.06, LH, 0.05, 0.02), M.liner, 0, -D + LH / 2, sz * (half - 0.025)));
  group.add(mesh(rb(2.0, D + 0.95, 2.2, 0.1), M.concrete, wx, 0.3 - (D + 0.95) / 2, 0));
  group.add(mesh(rb(2.3, 0.16, 2.5, 0.06), M.concreteDeep, wx, 0.38, 0));
  group.add(mesh(rb(1.5, D + 0.5, 1.7, 0.07), M.liner, wx, 0.1 - (D + 0.5) / 2, 0));
  group.add(mesh(rb(0.1, 0.85, 1.7, 0.03), M.steel, wx - 0.55, 0.02, 0));
  group.add(mesh(rb(0.14, 0.24, 0.5, 0.05), M.white, wx - 0.55, 0.42, 0));
  group.add(pipeX(M.blueLight, 0.17, 1.2, wx + 1.5, -D + 0.5, 0));
  group.add(print(labelMat('WEIR', {color: TOY.blue, font: '800 140px Inter, system-ui, sans-serif'}), 0.3, wx + 0.35, 0.47, 0.75, 0, -PI / 2));

  // ---- the solution in the trench and in the sump
  const yLow = -D + 0.08;
  const yHigh = -0.22; // always clear of the rim at +0.35
  const water = mesh(rb(L - 0.1, 0.07, INNER - 0.08, 0.02), M.loaded, 0, yLow, 0);
  const wsump = mesh(rb(1.4, 0.07, 1.6, 0.02), M.loaded, wx, yLow, 0);
  for (const m of [water, wsump]) {
    m.castShadow = false;
    group.add(m);
  }

  // ---- the seepage stains on the uphill (-z) inner face: slivers that grow downward
  const R = rng(5);
  const SN = 16;
  const seeps = [];
  for (let i = 0; i < SN; i++)
    seeps.push({x: lerp(-L / 2 + 0.5, L / 2 - 0.5, (i + 0.5) / SN) + (R() - 0.5) * 0.5, w: 0.12 + R() * 0.2, lag: R() * 0.45, len: 0.55 + R() * 0.45});
  const seepMesh = inst(rb(1, 1, 0.05, 0.02), M.stain, SN, false);
  group.add(seepMesh);

  const st = {level: 0, seep: 0};
  const last = {level: NaN, seep: NaN};
  function rebuild() {
    const y = lerp(yLow, yHigh, st.level);
    water.position.y = y;
    wsump.position.y = y;
    water.visible = wsump.visible = st.level > 0.004;
    seeps.forEach((sp, i) => {
      const f = sat((st.seep - sp.lag) / Math.max(1 - sp.lag, 1e-3));
      const len = (D + RIM - 0.1) * sp.len * f;
      seepMesh.setMatrixAt(i, len < 0.05 ? ZERO : mat4(sp.x, RIM - 0.08 - len / 2, -(half - 0.075), 0, 0, 0, sp.w, len, 1));
    });
    seepMesh.instanceMatrix.needsUpdate = true;
  }
  const refresh = () => {
    if (last.level === st.level && last.seep === st.seep) return;
    last.level = st.level;
    last.seep = st.seep;
    rebuild();
  };
  refresh();
  return {
    group,
    setLevel(k) {
      st.level = sat(k);
      refresh();
    },
    setSeep(k) {
      st.seep = sat(k);
      refresh();
    },
    length: L,
    depth: D,
    innerW: INNER,
    weirAt: V3(wx, 0.38, 0),
    uphill: '-z',
    fallTo: '+x',
  };
}

// ================================================================ a pond
export function buildToyPond({w = 16, d = 12, depth = 2, lined = true, seed = 4} = {}) {
  const M = mats();
  const A = w / 2;
  const B = d / 2;
  const D = clamp(depth, 0.6, 4);
  const CREST = 1.2; // freeboard above grade
  const rc = Math.min(A, B) * 0.42;
  const BATT = 1.5; // a 1 : 1.5 inner batter
  const res = 0.3;
  const OUT = D * BATT + 6.0;

  // the cross-profile as a function of s, the signed distance to the water outline at grade (negative inside)
  const fray = lined ? 0.1 : 0.2; // an unlined pond's edge is frayed
  const sAt = (x, z) => sdRoundRect(x, z, A, B, rc) + fray * fbm(x * 0.55, z * 0.55, seed, 2);
  const prof = (s) => -D + D * sstep((s + D * BATT) / (D * BATT)) + CREST * sstep(s / 1.0) - CREST * sstep((s - 3.0) / 1.8);
  // the exact shoreline: the s at which the basin stands at height y, so the water plane meets the bank
  const shoreAt = (y) => {
    let lo = -D * BATT - 0.5;
    let hi = 1.0;
    for (let i = 0; i < 28; i++) {
      const m = (lo + hi) / 2;
      if (prof(m) < y) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };

  const x0 = -A - OUT;
  const x1 = A + OUT;
  const z0 = -B - OUT;
  const z1 = B + OUT;
  const nu = Math.round((x1 - x0) / res) + 1;
  const nv = Math.round((z1 - z0) / res) + 1;
  const G = gridGeo(nu, nv);
  const SA = new Float32Array(G.N);
  const TN = new Float32Array(G.N);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i;
      const x = lerp(x0, x1, i / (nu - 1));
      const z = lerp(z0, z1, j / (nv - 1));
      const s = sAt(x, z);
      G.pos[k * 3] = x;
      G.pos[k * 3 + 1] = prof(s) + (lined ? 0 : 0.05 * fbm(x * 0.9, z * 0.9, seed + 4, 2) * sat((s + 1) / 2));
      G.pos[k * 3 + 2] = z;
      SA[k] = s;
      TN[k] = fbm(x * 0.18, z * 0.18, seed + 9, 2);
    }
  seal(G);
  const group = new THREE.Group();
  group.name = lined ? 'pond-lined' : 'pond-unlined';
  group.add(earthMesh(G.geo, M.clay, 'pond-clay'));

  // ---- the water: the outline at grade, scaled in to the current level's own shoreline
  const waterY = (k) => lerp(-D + 0.12, -0.18, sat(k));
  const wgeo = cg(`pondw|${A}|${B}|${rc}`, () => new THREE.ShapeGeometry(rrShape(A, B, rc), 12).rotateX(-PI / 2));
  const water = new THREE.Mesh(wgeo, M.raw);
  water.receiveShadow = true;
  water.castShadow = false;
  group.add(water);

  // ---- the inlet on -x: a pipe over the crest on a plinth, with the ripple rings under it
  const DX = -(A - 2.4); // the discharge, out over the water
  group.add(mesh(rb(0.6, CREST + 0.6, 0.6, 0.12), M.concreteDeep, -(A + 3.6), (CREST + 0.6) / 2 - 0.3, 0));
  group.add(pipeX(M.blueLight, 0.18, A + 4.5 + DX, (DX - (A + 4.5)) / 2, CREST + 0.5, 0));
  group.add(pipeX(M.white, 0.24, 0.1, -(A + 1.6), CREST + 0.5, 0));
  group.add(mesh(cylG(0.18, 0.18, 0.8, 16), M.blueLight, DX, CREST + 0.12, 0));
  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const r = mesh(torusG(0.6 + i * 0.5, 0.07, 28), M.raw, DX, 0, 0);
    r.castShadow = false;
    group.add(r);
    ripples.push(r);
  }
  // ---- the outlet weir on +x: a notched box set in the crest with the pipe out of its back
  const OX = A + 1.3;
  group.add(mesh(rb(2.0, CREST + 1.7, 2.2, 0.1), M.concrete, OX, CREST + 0.15 - (CREST + 1.7) / 2, 0));
  group.add(mesh(rb(2.3, 0.18, 2.5, 0.06), M.concreteDeep, OX, CREST + 0.24, 0));
  // the notch: two cheeks with the sill between them, looking back over the water on -x
  for (const sz of [-1, 1]) group.add(mesh(rb(0.32, 0.52, 0.8, 0.08), M.blue, OX - 1.0, CREST + 0.56, sz * 0.66));
  group.add(mesh(rb(0.32, 0.2, 0.52, 0.06), M.blueDeep, OX - 1.0, CREST + 0.4, 0));
  group.add(pipeX(M.blueLight, 0.17, 1.5, OX + 1.9, 0.5, 0));

  const st = {level: 0.5, ripple: 0, tint: LIQ.raw};
  const last = {level: NaN, ripple: NaN, tint: ''};
  function rebuild() {
    const y = waterY(st.level);
    const sh = shoreAt(y) - 0.12; // 0.12 m of it tucked under the bank
    water.position.y = y;
    water.scale.set(Math.max((A + sh) / A, 0.05), 1, Math.max((B + sh) / B, 0.05));
    water.material = liqMat(st.tint);
    tmpT.set(st.tint);
    for (let k = 0; k < G.N; k++) {
      const s = SA[k];
      const y0 = G.pos[k * 3 + 1];
      const basin = sstep((1.0 - s) / 0.6); // inside the bund's inner toe
      tmpA.copy(C_CLAY).lerp(C_CUT, 0.25 + 0.35 * sstep((s - 3.2) / 2));
      if (lined) tmpA.lerp(C_LINER, basin * 0.9);
      else {
        // an unlined pond leaks: a stain down the outside of the downhill (-z) batter
        const dn = sstep((-G.pos[k * 3 + 2] - B - 1.0) / 2.5) * sstep((s - 2.6) / 2.2) * sstep((7.0 - s) / 2);
        tmpA.lerp(C_LOADED, dn * 0.5);
      }
      const sub = sstep((y - y0) / 0.25); // under the water
      const mark = sstep((y + 0.5 - y0) / 0.55) * (1 - sub); // the wet mark on the bank above it
      if (sub > 0) tmpA.lerp(tmpT, sub * 0.33);
      if (mark > 0) tmpA.lerp(tmpB.copy(tmpT).multiplyScalar(0.6), mark * 0.5);
      const g = 1 + 0.04 * TN[k] - 0.1 * sub;
      G.col[k * 3] = tmpA.r * g;
      G.col[k * 3 + 1] = tmpA.g * g;
      G.col[k * 3 + 2] = tmpA.b * g;
    }
    G.geo.attributes.color.needsUpdate = true;
    const rm = liqMat(st.tint);
    ripples.forEach((r, i) => {
      const f = sat(st.ripple * 1.5 - i * 0.3);
      r.visible = f > 0.03;
      r.position.y = y + 0.05;
      const s2 = 0.3 + 0.9 * f;
      r.scale.set(s2, Math.max(0.35 + 0.65 * f, 0.1), s2);
      r.material = rm;
    });
  }
  const refresh = () => {
    if (last.level === st.level && last.ripple === st.ripple && last.tint === st.tint) return;
    last.level = st.level;
    last.ripple = st.ripple;
    last.tint = st.tint;
    rebuild();
  };
  refresh();
  return {
    group,
    setLevel(k) {
      st.level = sat(k);
      refresh();
    },
    /** one of the LIQ values; the water, the ripple rings and the wet mark all follow it */
    setTint(colour) {
      st.tint = colour || LIQ.raw;
      refresh();
    },
    setRipple(k) {
      st.ripple = sat(k);
      refresh();
    },
    waterY,
    inletAt: V3(DX, CREST + 0.5, 0),
    outletAt: V3(OX + 2.65, 0.5, 0),
    crestY: CREST,
    lined,
    dims: {w, d, depth: D},
    bounds: {x0, x1, z0, z1},
  };
}

// ================================================================ the stream
export function buildToyStream({points = null, width = 3} = {}) {
  const M = mats();
  const PTS = points && points.length > 1 ? points : [[-18, 0], [-9, 2.6], [0, 0.4], [9, -2.4], [18, -0.6]];
  const line = polyline(PTS);
  const W = Math.max(1, width);
  const hw = W / 2;
  const group = new THREE.Group();
  group.name = 'stream';

  // ---- the bed and the banks: one ribbon with a channel cross-profile, built once
  const along = Math.max(8, Math.round(line.total / 0.7));
  // the cross runs right to left so the ribbon's winding faces up, the same way round as every other grid here
  const CROSS = [hw + 1.7, hw + 0.9, hw, hw - 0.45, -hw + 0.45, -hw, -(hw + 0.9), -(hw + 1.7)];
  const CY = [0.06, 0.35, 0.0, -0.3, -0.3, 0.0, 0.35, 0.06];
  const nu = CROSS.length;
  const nv = along + 1;
  const G = gridGeo(nu, nv);
  const SS = new Float32Array(G.N);
  const TN = new Float32Array(G.N);
  const EDGE = new Float32Array(G.N);
  for (let j = 0; j < nv; j++) {
    const s = (line.total * j) / along;
    const p = line.at(s);
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i;
      const u = CROSS[i];
      const x = p.x - u * p.dz;
      const z = p.z + u * p.dx;
      G.pos[k * 3] = x;
      G.pos[k * 3 + 1] = CY[i] + 0.06 * fbm(x * 0.6, z * 0.6, 12, 2) * (i === 0 || i === nu - 1 ? 0.3 : 1);
      G.pos[k * 3 + 2] = z;
      SS[k] = s;
      TN[k] = fbm(x * 0.2, z * 0.2, 19, 2);
      EDGE[k] = sat((Math.abs(u) - hw + 0.45) / 0.9); // 0 in the channel, 1 up the bank
    }
  }
  seal(G);
  group.add(earthMesh(G.geo, M.clay, 'stream-bed'));

  // ---- the water ribbon on its own grid, vertex-coloured from clean to tainted
  const WU = 5;
  const WG = gridGeo(WU, nv);
  const WS = new Float32Array(WG.N);
  for (let j = 0; j < nv; j++) {
    const s = (line.total * j) / along;
    const p = line.at(s);
    for (let i = 0; i < WU; i++) {
      const k = j * WU + i;
      const u = lerp(hw - 0.05, -hw + 0.05, i / (WU - 1));
      WG.pos[k * 3] = p.x - u * p.dz;
      WG.pos[k * 3 + 1] = 0;
      WG.pos[k * 3 + 2] = p.z + u * p.dx;
      WG.nor[k * 3 + 1] = 1;
      WS[k] = s;
    }
  }
  WG.geo.computeBoundingSphere();
  WG.geo.computeBoundingBox();
  const water = new THREE.Mesh(WG.geo, M.water);
  water.receiveShadow = true;
  water.castShadow = false;
  group.add(water);

  // ---- the foam flecks where the seepage comes in, over the first third of the run
  const R = rng(8);
  const FN = 22;
  const flecks = [];
  for (let i = 0; i < FN; i++) {
    const s = R() * Math.min(9, line.total * 0.35);
    const p = line.at(s);
    const u = (R() - 0.5) * (W - 0.6);
    flecks.push({x: p.x - u * p.dz, z: p.z + u * p.dx, s: 0.1 + R() * 0.16, ry: R() * 6, lag: R() * 0.6});
  }
  const foam = inst(rb(1, 0.5, 1, 0.3), M.foam, FN, false);
  group.add(foam);

  const st = {taint: 0, foam: 0};
  const last = {taint: NaN, foam: NaN};
  const GRAD = 12; // the front is a smooth gradient about 12 m long
  function rebuild() {
    const front = lerp(-GRAD * 0.5, line.total + GRAD, st.taint);
    for (let k = 0; k < WG.N; k++) {
      tmpA.copy(C_CLEAN).lerp(C_TAINT, sstep((front - WS[k]) / GRAD));
      WG.col[k * 3] = tmpA.r;
      WG.col[k * 3 + 1] = tmpA.g;
      WG.col[k * 3 + 2] = tmpA.b;
    }
    WG.geo.attributes.color.needsUpdate = true;
    for (let k = 0; k < G.N; k++) {
      const t = sstep((front - SS[k]) / GRAD);
      tmpA.copy(C_CLAY).lerp(C_CUT, 0.3 + 0.4 * (1 - EDGE[k]));
      if (EDGE[k] < 0.8) tmpA.lerp(C_TAINT, t * 0.45 * (1 - EDGE[k]));
      const g = 1 + 0.04 * TN[k];
      G.col[k * 3] = tmpA.r * g;
      G.col[k * 3 + 1] = tmpA.g * g;
      G.col[k * 3 + 2] = tmpA.b * g;
    }
    G.geo.attributes.color.needsUpdate = true;
    flecks.forEach((f, i) => {
      const s = f.s * sstep(sat((st.foam - f.lag) / Math.max(1 - f.lag, 1e-3)));
      foam.setMatrixAt(i, s > 0.015 ? mat4(f.x, 0.035, f.z, 0, f.ry, 0, s, s, s) : ZERO);
    });
    foam.instanceMatrix.needsUpdate = true;
  }
  const refresh = () => {
    if (last.taint === st.taint && last.foam === st.foam) return;
    last.taint = st.taint;
    last.foam = st.foam;
    rebuild();
  };
  refresh();
  const headAt = line.at(0);
  const tailAt = line.at(line.total);
  return {
    group,
    setTaint(k) {
      st.taint = sat(k);
      refresh();
    },
    setFoam(k) {
      st.foam = sat(k);
      refresh();
    },
    length: line.total,
    width: W,
    /** position, direction and heading at arc length s, metres from the head */
    pointAt: (s) => line.at(s),
    headAt: V3(headAt.x, 0, headAt.z),
    tailAt: V3(tailAt.x, 0, tailAt.z),
  };
}

// ================================================================ a pipe run on trestles
export function buildToyPipeRun({points = null, dia = 0.35, trestle = 0.6} = {}) {
  const M = mats();
  const PTS = points && points.length > 1 ? points : [[-11, 0], [11, 0]];
  const line = polyline(PTS);
  const DIA = clamp(dia, 0.08, 1.2);
  const TRES = clamp(trestle, 0.2, 3);
  const PIPE_Y = TRES + DIA / 2 + 0.06;
  const group = new THREE.Group();
  group.name = 'pipe-run';

  for (let i = 0; i < line.pts.length - 1; i++) {
    const a = line.pts[i];
    const b = line.pts[i + 1];
    group.add(rod(M.blueLight, [a[0], PIPE_Y, a[1]], [b[0], PIPE_Y, b[1]], DIA / 2, 18));
  }
  for (let i = 0; i < line.pts.length; i++) {
    const p = line.at(line.cum[i]);
    group.add(pipeX(M.white, DIA / 2 + 0.07, 0.11, line.pts[i][0], PIPE_Y, line.pts[i][1], p.a, 20));
  }
  for (let s = 0.6; s <= line.total - 0.3; s += 3.0) {
    const a = line.at(s);
    for (const sgn of [-1, 1]) group.add(mesh(rb(0.13, TRES, 0.13, 0.04), M.steel, a.x + sgn * 0.32 * -a.dz, TRES / 2, a.z + sgn * 0.32 * a.dx));
    const sad = mesh(rb(0.26, 0.12, 0.95, 0.05), M.steel, a.x, TRES + 0.06, a.z);
    sad.rotation.y = a.a;
    group.add(sad);
  }

  // the flow band: three sleeves of a lighter tint, placed along the run purely from k
  const sleeves = [];
  for (let i = 0; i < 3; i++) {
    const m = pipeX(M.raw, DIA * 0.56, 1.3, 0, PIPE_Y, 0);
    m.castShadow = false;
    group.add(m);
    sleeves.push(m);
  }
  const setFlow = (k) => {
    const ph = ((k % 1) + 1) % 1;
    sleeves.forEach((m, i) => {
      const s = ((ph + i / 3) % 1) * (line.total + 2.6) - 1.3;
      m.visible = s > -0.6 && s < line.total + 0.6;
      if (!m.visible) return;
      const a = line.at(clamp(s, 0, line.total));
      m.position.set(a.x, PIPE_Y, a.z);
      m.rotation.set(0, a.a, PI / 2);
    });
  };
  setFlow(0);
  return {
    group,
    setFlow,
    length: line.total,
    pipeY: PIPE_Y,
    dia: DIA,
    pointAt: (s) => line.at(s),
    ends: [V3(line.pts[0][0], PIPE_Y, line.pts[0][1]), V3(line.pts[line.pts.length - 1][0], PIPE_Y, line.pts[line.pts.length - 1][1])],
  };
}

// ================================================================ a seepage face
export function buildToySeepFace({w = 10, h = 3} = {}) {
  const M = mats();
  const W = Math.max(2, w);
  const H = clamp(h, 1, 8);
  const RUN = H / Math.tan((70 * PI) / 180); // a 70 deg cut face
  const BACK = 3.0;
  const APRON = 2.6;
  const group = new THREE.Group();
  group.name = 'seep-face';

  // the cross-section, back to front: the top platform, the cut face, the toe apron
  const CS = [
    [-(RUN + BACK), H],
    [-(RUN + 0.35), H],
    [-RUN, H - 0.05],
    [-RUN * 0.5, H * 0.5],
    [-0.1, 0.12],
    [0.45, 0.0],
    [APRON, -0.02],
  ];
  const nu = Math.max(10, Math.round(W / 0.45) + 1);
  const nv = CS.length;
  const G = gridGeo(nu, nv);
  const TN = new Float32Array(G.N);
  const FACE = new Float32Array(G.N);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i;
      const x = lerp(-W / 2, W / 2, i / (nu - 1));
      G.pos[k * 3] = x;
      G.pos[k * 3 + 1] = CS[j][1] + 0.07 * fbm(x * 0.7, CS[j][0] * 0.7, 21, 2) * (j === 0 || j === nv - 1 ? 0.2 : 1);
      G.pos[k * 3 + 2] = CS[j][0];
      TN[k] = fbm(x * 0.25, CS[j][0] * 0.25, 23, 2);
      FACE[k] = j >= 2 && j <= 4 ? 1 : 0;
    }
  seal(G);
  group.add(earthMesh(G.geo, M.clay, 'seep-face-clay'));
  // the two ends, so the cut reads as a solid block of clay; they stop at the toe and leave the apron open
  const capD = RUN + BACK + 0.25;
  for (const sx of [-1, 1])
    group.add(mesh(rb(0.2, H + 0.3, capD, 0.05), M.clayCut, sx * (W / 2 + 0.07), H / 2 - 0.15, 0.25 - capD / 2));

  // the seepage lines: slivers lying on the face, growing downslope. The frame's local -y is the downslope
  // direction and its local +z the face's outward normal, so a sliver is placed with a scale and nothing else.
  const faceFrame = new THREE.Group();
  faceFrame.position.set(0, H - 0.02, -RUN + 0.02);
  faceFrame.rotation.x = -Math.atan2(RUN, H);
  group.add(faceFrame);
  const FLEN = Math.hypot(RUN, H);
  const R = rng(13);
  const SN = 18;
  const seeps = [];
  for (let i = 0; i < SN; i++)
    seeps.push({
      x: lerp(-W / 2 + 0.4, W / 2 - 0.4, (i + 0.5) / SN) + (R() - 0.5) * 0.55,
      w: 0.07 + R() * 0.2,
      lag: R() * 0.5,
      len: 0.45 + R() * 0.55,
      top: R() * 0.3,
      rz: (R() - 0.5) * 0.14,
    });
  const seepMesh = inst(rb(1, 1, 0.06, 0.02), M.stain, SN, false);
  faceFrame.add(seepMesh);
  // the wet apron at the toe
  const pool = mesh(rb(W - 0.6, 0.06, 1.1, 0.03), M.loaded, 0, 0.04, 0.72);
  pool.castShadow = false;
  group.add(pool);

  const st = {seep: 0};
  let last = NaN;
  function rebuild() {
    seeps.forEach((sp, i) => {
      const f = sat((st.seep - sp.lag) / Math.max(1 - sp.lag, 1e-3));
      const len = FLEN * sp.len * f;
      const y0 = -0.06 - FLEN * sp.top;
      seepMesh.setMatrixAt(i, len < 0.06 ? ZERO : mat4(sp.x, y0 - len / 2, 0.035, 0, 0, sp.rz, sp.w, len, 1));
    });
    seepMesh.instanceMatrix.needsUpdate = true;
    const p = sstep(st.seep * 1.4 - 0.25);
    pool.visible = p > 0.02;
    pool.scale.set(0.3 + 0.7 * p, 1, 0.35 + 0.65 * p);
    for (let k = 0; k < G.N; k++) {
      tmpA.copy(C_CLAY).lerp(C_CUT, 0.3 + 0.55 * FACE[k]);
      if (FACE[k] > 0) tmpA.lerp(tmpB.copy(C_CUT).multiplyScalar(0.55), st.seep * 0.55 * FACE[k]);
      const g = 1 + 0.05 * TN[k];
      G.col[k * 3] = tmpA.r * g;
      G.col[k * 3 + 1] = tmpA.g * g;
      G.col[k * 3 + 2] = tmpA.b * g;
    }
    G.geo.attributes.color.needsUpdate = true;
  }
  const refresh = () => {
    if (last === st.seep) return;
    last = st.seep;
    rebuild();
  };
  refresh();
  return {
    group,
    setSeep(k) {
      st.seep = sat(k);
      refresh();
    },
    w: W,
    h: H,
    faceTopZ: -RUN,
    toeZ: 0,
  };
}
