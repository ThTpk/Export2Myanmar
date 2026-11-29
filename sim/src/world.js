// Leachline's world: a terraced knoll of ion-adsorption clay with its well field, the collection trench and
// pond row along its southern toe, the process plant on the flat east of that, the bagging pad and the border
// post, and the stream south of everything that takes what leaks. The whole day is a pure function of the
// film clock T; see film.js for the cut.
//   0.6-6.2   TK-12 reverses to dose tank D1 and discharges ammonium sulphate
//   6.0-10.5  the pumps fill the header; 8.0-14.0 the 48 wells open on benches 2 and 3
//   9.0-21.0  the wet front creeps down the terraces
//  15.0-23.0  trench T1 fills along the toe; 18.5-28 pregnant pond P2 fills behind it
//  20.0-30.0  the unlined settling pond P3 seeps; 21-34 the plume runs down the stream
//  24.0-33.0  precipitation with oxalic acid in PT1-4; 28-36 thickener; 30.5-37 filter press
//  33.0-41.0  kiln K1 calcines the oxalate to mixed oxide
//  37.0-41.5  bag REO-048 fills; 41-43.6 FL-02 carries it to FB-07; 43-46 the haul; 45 the barrier lifts
import * as THREE from 'three';
import {TOY, toyMat} from '../airport-shared/style.js';
import {buildToyTrees} from '../airport-shared/airside.js';
import {buildToyForklift, buildToyBoxTruck} from '../airport-shared/gse.js';
import {buildToySiteCabin, buildToySiteFence, buildToyGate, buildToyConeRow, buildToyMaterialStack, buildToySoilHeap} from '../site-shared/site.js';
import {buildToyMixer, buildToyExcavator, buildToyDumpTruck, buildToyFlatbed} from '../site-shared/machines.js';
import {LIQ, buildToyLeachHill, buildToyInjectionField, buildToyCollectionTrench, buildToyPond, buildToyStream, buildToyPipeRun, buildToySeepFace} from './terrain.js';
import {buildToyDoseTank, buildToyTankRow, buildToyFilterPress, buildToyThickener, buildToyCalcineShed, buildToyBagStack, buildToyBagger, buildToyWeighbridge, buildToyBorderPost, buildToyMonitorStation} from './plant.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x) => {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
};
const ss = (a, b, t) => sm((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const yawOf = (t) => Math.atan2(-t.z, t.x);

export const DUR = 46.5;
export const T = {
  deliver: [0.6, 6.2],
  dose: [2.4, 7.4],
  pump: [6.0, 10.5],
  inject: [8.0, 14.0],
  wet: [9.0, 21.0],
  scar: [-6, 38],
  trench: [15.0, 23.0],
  pond: [18.5, 28.0],
  seep: [20.0, 30.0],
  taint: [21.0, 34.0],
  precip: [24.0, 33.0],
  thick: [28.0, 36.0],
  press: [30.5, 37.0],
  kiln: [33.0, 41.0],
  bag: [37.0, 41.5],
  carry: [41.0, 43.6],
  haul: [43.0, 46.0],
  barrier: [44.8, 46.0],
};

// ---- the site plan, in metres. One spine runs west to east along z = 44.
const HILL = {x: -72, z: -8, w: 84, d: 64, h: 7, benches: 3};
const TOE_Z = 30;          // trench, ponds and the plant all sit on this line
const ROAD_Z = 12;
const STREAM_Z = 68;

function makePath(pts) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal');
  const L = c.getLength();
  const at = (s) => {
    if (s <= 0) return {p: c.getPointAt(0).addScaledVector(c.getTangentAt(0), s), t: c.getTangentAt(0)};
    if (s >= L) return {p: c.getPointAt(1).addScaledVector(c.getTangentAt(1), s - L), t: c.getTangentAt(1)};
    return {p: c.getPointAt(s / L), t: c.getTangentAt(s / L)};
  };
  return {L, at, points: (s0, s1, n = 40) => Array.from({length: n + 1}, (_, i) => at(lerp(s0, s1, i / n)).p)};
}

export function buildWorld() {
  const root = new THREE.Group();
  const add = (o, x = 0, z = 0, ry = 0, y = 0) => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    root.add(o);
    return o;
  };
  const flat = (w, d, color, x, z, y = 0.006) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), toyMat(color, {rough: 0.95}));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // ---------------------------------------------------------------- the knoll and its well field
  const hill = buildToyLeachHill({w: HILL.w, d: HILL.d, h: HILL.h, benches: HILL.benches, seed: 7});
  add(hill.group, HILL.x, HILL.z);
  hill.group.updateMatrixWorld(true);
  const hillY = (x, z) => {
    const p = hill.group.worldToLocal(V(x, 0, z));
    const h = hill.heightAt(p.x, p.z);
    return Number.isFinite(h) ? h : 0;
  };
  // benchRing comes back in the hill's own flat frame; the fields take world coordinates
  const ringW = (i) => hill.benchRing(i).map(([x, z]) => [x + HILL.x, z + HILL.z]);
  const field2 = buildToyInjectionField({ring: ringW(1), n: 26, seed: 11});
  const field3 = buildToyInjectionField({ring: ringW(2), n: 22, seed: 12});
  root.add(field2.group);
  root.add(field3.group);

  // ---------------------------------------------------------------- the reagent pad, north-west of the knoll
  const dose = buildToyDoseTank({label: 'D1 · AMMONIUM SULPHATE'});
  add(dose.group, -116, -54);
  const pondRaw = buildToyPond({w: 20, d: 12, depth: 2, lined: true});
  add(pondRaw.group, -142, -50);
  pondRaw.setTint(LIQ.raw);
  const tk = buildToyMixer({number: '12'});
  root.add(tk.group);
  const tkPath = makePath([[-230, -62], [-186, -60], [-156, -58], [-134, -56], [-122, -54.4]]);
  add(buildToySiteCabin({label: 'REAGENT STORE'}), -128, -66);
  add(buildToyConeRow({n: 4, spacing: 1.8}), -106, -60);
  add(buildToyMaterialStack({kind: 'pallets', seed: 5}), -140, -66);
  // the header from the pad up to the two bench rings
  const r1 = ringW(1);
  const r2 = ringW(2);
  const feed2 = buildToyPipeRun({points: [[-138, -44], [-124, -36], [-110, -32], ...r1.slice(0, 3)], dia: 0.35, trestle: 0.6});
  const feed3 = buildToyPipeRun({points: [[-136, -46], [-120, -42], [-106, -36], ...r2.slice(0, 3)], dia: 0.35, trestle: 0.6});
  root.add(feed2.group);
  root.add(feed3.group);

  // ---------------------------------------------------------------- the toe: cut face, trench, ponds
  // the trench runs along +x and falls east to its weir; its -z wall is the one that faces the knoll
  const face = buildToySeepFace({w: 50, h: 2.6});
  add(face.group, -72, 25);
  const trench = buildToyCollectionTrench({length: 56, depth: 1.3});
  add(trench.group, -72, TOE_Z);
  const pondPreg = buildToyPond({w: 26, d: 18, depth: 2.4, lined: true});
  add(pondPreg.group, -20, TOE_Z);
  pondPreg.setTint(LIQ.loaded);
  const pondSettle = buildToyPond({w: 22, d: 16, depth: 2.0, lined: false});
  add(pondSettle.group, -54, 56, Math.PI); // turned so the unlined seepage stain faces the stream
  pondSettle.setTint(LIQ.loaded);
  const trunk = buildToyPipeRun({points: [[-6, TOE_Z], [2, TOE_Z + 1], [9, TOE_Z]], dia: 0.4, trestle: 0.6});
  root.add(trunk.group);

  // ---------------------------------------------------------------- the stream and its gauge
  const stream = buildToyStream({points: [[-200, STREAM_Z + 6], [-120, STREAM_Z + 3], [-50, STREAM_Z], [14, STREAM_Z + 2], [84, STREAM_Z - 2], [190, STREAM_Z - 6]], width: 5});
  add(stream.group, 0, 0, 0, -0.35);
  const mon = buildToyMonitorStation({});
  add(mon.group, 6, STREAM_Z + 2, Math.PI, -0.35);

  // ---------------------------------------------------------------- the process plant
  const tanks = buildToyTankRow({n: 4, spacing: 7});
  add(tanks.group, 22, TOE_Z);
  const thick = buildToyThickener({dia: 9});
  add(thick.group, 48, TOE_Z + 17);
  const press = buildToyFilterPress({plates: 14});
  add(press.group, 48, TOE_Z - 15, Math.PI / 2);
  const kiln = buildToyCalcineShed({w: 20, d: 8});
  add(kiln.group, 78, TOE_Z, Math.PI);
  const bagger = buildToyBagger({});
  add(bagger.group, 104, TOE_Z, Math.PI);
  const bags = buildToyBagStack({rows: 2, cols: 4, filled: 5, seed: 2});
  add(bags.group, 114, TOE_Z + 9);
  const bridge = buildToyWeighbridge({});
  add(bridge.group, 132, ROAD_Z + 2);
  const border = buildToyBorderPost({});
  add(border.group, 164, ROAD_Z + 2);

  // ---------------------------------------------------------------- vehicles and ground
  const fb = buildToyFlatbed({load: 'blocks', number: '07'});
  root.add(fb.group);
  const fbPath = makePath([[118, TOE_Z + 11], [124, TOE_Z + 3], [129, 20], [134, ROAD_Z + 2], [148, ROAD_Z + 2], [163, ROAD_Z + 2], [180, ROAD_Z + 2], [215, ROAD_Z + 2]]);
  const fl = buildToyForklift();
  root.add(fl.group);
  const ex = buildToyExcavator({number: '05'});
  const exAt = r2[Math.floor(r2.length * 0.62)] ?? [HILL.x, HILL.z];
  add(ex.group, exAt[0], exAt[1], Math.PI * 0.6, hillY(exAt[0], exAt[1]));
  const tp = buildToyDumpTruck({number: '09'});
  const tpAt = r1[Math.floor(r1.length * 0.58)] ?? [HILL.x + 20, HILL.z];
  add(tp.group, tpAt[0], tpAt[1], Math.PI * 0.6, hillY(tpAt[0], tpAt[1]));
  const bt = buildToyBoxTruck();
  add(bt.group, 190, ROAD_Z + 11, Math.PI * 0.5);

  flat(460, 11, TOY.road, 40, ROAD_Z, 0.004);
  for (let x = -180; x < 240; x += 9) flat(4.5, 0.32, TOY.lane, x, ROAD_Z, 0.012);
  flat(130, 42, TOY.road, 66, TOE_Z, 0.005);  // the plant pad
  flat(40, 24, TOY.road, 108, TOE_Z + 5, 0.005); // the bagging pad
  const heaps = [[-22, 6, 90, 1], [-10, 1, 70, 2]].map(([x, z, v, s]) => {
    const h = buildToySoilHeap({volume: v, seed: s});
    add(h.group, x, z, s * 0.6);
    return h;
  });
  add(buildToySiteCabin({label: 'PLANT OFFICE'}), 14, ROAD_Z + 7);
  add(buildToySiteCabin({label: 'LAB'}), 26, ROAD_Z + 7);
  const runFence = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    if (L < 0.5) return;
    add(buildToySiteFence({length: L}), (x0 + x1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
  };
  runFence(6, 4, 124, 4);
  runFence(6, 4, 6, 52);
  runFence(6, 52, 100, 52);
  const gate = buildToyGate({width: 8});
  add(gate.group, 124, 4, Math.PI / 2);
  const trees = [];
  for (let x = -200; x <= 220; x += 16) trees.push({x, z: STREAM_Z + 12, size: 1.1});
  for (const [x, z] of [[-166, -28], [-150, 14], [-28, -52], [40, -8], [116, -4], [152, 44], [192, 34], [86, 58]]) trees.push({x, z, size: 1.15});
  root.add(buildToyTrees(trees));

  // ---------------------------------------------------------------- the hero bag, placed from scratch every frame
  const heroBag = buildToyBagStack({rows: 1, cols: 1, filled: 1, seed: 9});
  root.add(heroBag.group);
  bagger.group.updateMatrixWorld(true);
  const BAG_AT = bagger.group.localToWorld(bagger.bagAt.clone());

  const pose = (t) => {
    // ---- the knoll
    hill.setWet(ss(...T.wet, t));
    hill.setScar(ss(...T.scar, t));
    face.setSeep(ss(T.wet[0] + 4, T.wet[1], t));
    // ---- the wells
    const inj = ss(...T.inject, t);
    field2.setFlow(clamp(inj * 1.35));
    field3.setFlow(clamp((inj - 0.28) / 0.72));
    feed2.setFlow(t * 0.09);
    feed3.setFlow(t * 0.09 + 0.33);
    // ---- the reagent pad
    dose.setLevel(ss(...T.dose, t) * (1 - 0.45 * ss(T.pump[0], T.inject[1], t)));
    dose.setFeed(ss(T.deliver[0] + 1.2, T.deliver[0] + 2.0, t) * (1 - ss(T.deliver[1] - 0.6, T.deliver[1], t)));
    pondRaw.setLevel(0.84 - 0.42 * ss(...T.inject, t));
    pondRaw.setRipple(ss(...T.pump, t));
    {
      const s = tkPath.L * ss(T.deliver[0], T.deliver[0] + 1.6, t);
      const {p, t: tg} = tkPath.at(s);
      tk.group.position.set(p.x, 0, p.z);
      tk.group.rotation.set(0, yawOf(tg), 0);
      tk.roll(s);
      tk.setDrum(t * 1.6);
      tk.setChute(ss(T.deliver[0] + 1.0, T.deliver[0] + 1.8, t), 0);
      tk.setPour(ss(T.deliver[0] + 1.3, T.deliver[0] + 1.9, t) * (1 - ss(T.deliver[1] - 0.7, T.deliver[1], t)), {toY: dose.topY - 0.6, t});
    }
    // ---- the toe
    trench.setLevel(ss(...T.trench, t));
    trench.setSeep(ss(T.trench[0] - 3, T.trench[1], t));
    pondPreg.setLevel(ss(...T.pond, t));
    pondPreg.setRipple(ss(T.pond[0], T.pond[0] + 1.5, t) * (1 - ss(T.pond[1] - 1, T.pond[1], t)));
    pondSettle.setLevel(0.32 + 0.5 * ss(...T.seep, t));
    trunk.setFlow(t * 0.09 + 0.66);
    // ---- the stream
    stream.setTaint(ss(...T.taint, t));
    stream.setFoam(ss(...T.seep, t));
    mon.setArm(ss(29.2, 30.4, t) * (1 - ss(32.4, 33.2, t)));
    // ---- the plant
    const pk = ss(...T.precip, t);
    for (let i = 0; i < 4; i++) {
      tanks.setLevel(i, clamp((pk - i * 0.07) * 1.28));
      tanks.setAgitator(i, t * 2.2 + i * 1.1);
      tanks.setDose(i, ss(T.precip[0] + i * 0.5, T.precip[0] + 1.4 + i * 0.5, t) * (1 - ss(T.precip[1] - 1.2, T.precip[1], t)));
    }
    thick.setLevel(ss(...T.thick, t));
    thick.setRake(t * 0.5);
    press.setCake(ss(...T.press, t));
    press.setOpen(ss(T.press[1] - 0.8, T.press[1] + 0.6, t));
    kiln.setKiln(t * 1.1);
    kiln.setHeat(ss(T.kiln[0] - 1.5, T.kiln[0] + 1.0, t));
    kiln.setOut(ss(T.kiln[0] + 1.5, T.kiln[0] + 2.5, t) * (1 - ss(T.kiln[1] - 0.8, T.kiln[1], t)));
    // ---- bagging and despatch
    const bk = ss(...T.bag, t);
    bagger.setFill(bk);
    bagger.setChute(ss(T.bag[0] - 0.6, T.bag[0] + 0.3, t) * (1 - ss(T.bag[1] - 0.4, T.bag[1], t)));
    bags.setFilled(5 + Math.floor(3 * ss(T.bag[1], DUR, t)));
    bridge.setPlate(t > T.haul[0] + 0.6 ? '1,024 kg' : '-- -- --');
    border.setBarrier(ss(...T.barrier, t));
    {
      const carry = ss(...T.carry, t);
      const fx = lerp(BAG_AT.x - 1.5, 113, carry);
      const fz = lerp(TOE_Z + 5, TOE_Z + 10, carry);
      fl.group.position.set(fx, 0, fz);
      fl.group.rotation.y = lerp(Math.PI * 0.5, Math.PI * 0.18, carry);
      fl.roll(fx + fz);
      fl.setForks(t < T.bag[1] ? 0.15 : lerp(0.15, 0.9, ss(T.bag[1], T.carry[0] + 0.6, t)));
      fl.group.updateMatrixWorld(true);
    }
    {
      const s = fbPath.L * ss(...T.haul, t);
      const {p, t: tg} = fbPath.at(s);
      fb.group.position.set(p.x, 0, p.z);
      fb.group.rotation.set(0, yawOf(tg), 0);
      if (fb.roll) fb.roll(s);
      fb.group.updateMatrixWorld(true);
    }
    {
      // REO-048 is wherever it is held right now: the bagger, the forks, then the deck
      const g = heroBag.group;
      g.visible = t > T.bag[0] + 0.3;
      if (t < T.carry[0]) {
        g.position.copy(BAG_AT);
        g.rotation.set(0, Math.PI, 0);
        g.scale.setScalar(lerp(0.4, 1, bk));
      } else if (t < T.haul[0]) {
        const k = ss(T.carry[0], T.carry[1], t);
        const p = fl.group.position;
        g.position.set(lerp(BAG_AT.x, p.x + 1.8, k), lerp(BAG_AT.y, 1.5, k), lerp(BAG_AT.z, p.z - 1.4, k));
        g.rotation.set(0, fl.group.rotation.y, 0);
        g.scale.setScalar(1);
      } else {
        const p = fb.group.localToWorld(V(-0.4, 1.35, 0));
        g.position.copy(p);
        g.rotation.set(0, fb.group.rotation.y, 0);
        g.scale.setScalar(1);
      }
    }
    // ---- background work on the next bench up
    {
      const c = (t % 9) / 9;
      ex.setPose({slew: 0.55 * Math.sin(c * Math.PI * 2), boom: 0.5 + 0.2 * Math.sin(c * Math.PI * 2), arm: -2.2 + 0.4 * Math.cos(c * Math.PI * 2), bucket: -1.8});
      ex.setLoad(c < 0.5 ? sm(c * 2) : 1 - sm((c - 0.5) * 2));
      tp.setLoad(0.3 + 0.5 * c);
    }
    gate.setOpen(ss(T.haul[0] - 1.2, T.haul[0] - 0.3, t));
    heaps.forEach((h, i) => h.setSize(0.8 + 0.2 * (i ? 0.7 : 1)));
  };
  pose(0);

  const at = (o, dy) => o.getWorldPosition(V()).add(V(0, dy, 0));
  const anchors = {
    tank: () => at(dose.group, dose.topY + 1.4),
    wells: () => {
      const m = r1[Math.floor(r1.length * 0.3)] ?? [HILL.x, HILL.z];
      return V(m[0], hillY(m[0], m[1]) + 3.2, m[1]);
    },
    hill: () => V(HILL.x, hill.summitY + 3.2, HILL.z),
    pond: () => V(-20, 3.4, TOE_Z),
    monitor: () => at(mon.group, mon.topY + 1.2),
    tanks: () => at(tanks.group, tanks.topY + 1.6),
    kiln: () => at(kiln.group, kiln.ridge + 2.2),
    bag: () => at(heroBag.group, 2.4),
    border: () => at(border.group, border.canopyY + 1.6),
  };
  const routes = {
    tk: (t) => (t < T.deliver[0] + 1.6 ? tkPath.points(tkPath.L * ss(T.deliver[0], T.deliver[0] + 1.6, t), tkPath.L) : null),
    bag: (t) => (t > T.carry[1] - 0.6 && t < T.haul[1] ? fbPath.points(fbPath.L * ss(...T.haul, t), fbPath.L, 26) : null),
  };
  const bodies = [
    {name: 'tk', g: tk.group}, {name: 'fb', g: fb.group}, {name: 'fl', g: fl.group},
    {name: 'ex', g: ex.group}, {name: 'tp', g: tp.group}, {name: 'bt', g: bt.group},
    {name: 'bag', g: heroBag.group},
    {name: 'dose', g: dose.group, kind: 'frame'}, {name: 'tanks', g: tanks.group, kind: 'frame'},
    {name: 'kiln', g: kiln.group, kind: 'frame'}, {name: 'border', g: border.group, kind: 'frame'},
    {name: 'bridge', g: bridge.group, kind: 'frame'}, {name: 'bagger', g: bagger.group, kind: 'frame'},
  ];
  return {
    root, pose, anchors, routes, bodies,
    objects: {hill, tk, fb, fl, ex, tp, dose, tanks, pt1: tanks, kiln, mon, bags, heroBag, border, pondPreg, pondSettle, trench, stream, bagger},
    hillY, ROAD_Z, TOE_Z, HILL,
  };
}
