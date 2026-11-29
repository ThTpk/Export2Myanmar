// Leachline: an ion-adsorption-clay rare earth mine, cut like the toy airport and the site.
// One camera at one angle (azimuth 38, elevation 36) that only pans and zooms.
//   0-6     TK-12 delivers ammonium sulphate to the dose tank
//   6-14    the pumps fill the header, the injection field opens on benches 2 and 3
//   9-21    the wet front creeps down the hill
//  15-28    the collection trench fills, then the pregnant pond
//  20-34    the unlined settling pond seeps and the plume runs down the stream
//  24-37    precipitation with oxalic acid, thickener, filter press
//  33-41    the rotary kiln calcines the oxalate to mixed oxide
//  37-46.5  bag REO-048 is filled, carried to the flatbed, weighed and cleared at the border
import * as THREE from 'three';
import {runSim} from '../kit/runtime.js';
import {TOY, createToyStage} from '../airport-shared/style.js';
import {createToyUI} from '../airport-shared/ui.js';
import {createSelection} from '../airport-shared/select.js';
import {thumb} from '../airport-shared/thumbs.js';
import {OPERATOR_AVATAR} from '../airport-shared/avatar.js';
import {DUR, T, buildWorld} from './world.js';
import {buildToyMixer, buildToyExcavator, buildToyDumpTruck, buildToyFlatbed} from '../site-shared/machines.js';
import {buildToyPrecipTank, buildToyCalcineShed, buildToyBagStack, buildToyBorderPost} from './plant.js';
import {buildToyPond} from './terrain.js';

const D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x) => {
  const u = clamp(x);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => sm((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pc = (t, [a, b]) => clamp((t - a) / (b - a));

export const UI_WORDS = {
  brand: 'Leachline',
  search: 'Search blocks, wells, ponds, batches...',
  user: ['Khin Myat', 'Site Supervisor'],
  avatar: OPERATOR_AVATAR,
  kpis: [
    {ic: 'cube', k: 'Oxide today', key: 'a', v: '0.0 t', d: '+0', s: 'Block B3 · 62% REO'},
    {ic: 'truck', k: 'Lixiviant pumped', key: 'b', v: '0 m³', d: '+0', s: '(NH₄)₂SO₄ · 2.4%'},
    {ic: 'clock', k: 'Stream NH₄-N', key: 'c', v: '0.4 mg/L', d: '', s: 'gauge MS-1 · downstream'},
  ],
};

const CLICKS = [
  {t: 1.6, at: 'tank', card: 'tank'},
  {t: 8.4, at: 'wells', card: 'wells'},
  {t: 15.9, at: 'hill', card: 'hill'},
  {t: 22.3, at: 'pond', card: 'pond'},
  {t: 27.1, ui: [1167, 37], drop: 'open'},
  {t: 28.4, ui: [930, 274], card: 'site'},
  {t: 30.6, at: 'monitor', card: 'monitor'},
  {t: 35.2, at: 'tanks', card: 'tanks'},
  {t: 40.1, at: 'kiln', card: 'kiln'},
  {t: 44.6, at: 'bag', card: 'bag'},
];
export const FILM_CLICKS = CLICKS.map((c) => c.t);

const AZ = 38;
const EL = 36;
const KEYS = [
  {t: 0, x: -112, z: -46, d: 96},
  {t: 6.0, x: -104, z: -40, d: 92},
  {t: 9.2, x: -86, z: -24, d: 104},
  {t: 14.6, x: -72, z: -10, d: 120},
  {t: 20.4, x: -70, z: 18, d: 104},
  {t: 25.8, x: -30, z: 28, d: 92},
  {t: 27.1, x: -30, z: 28, d: 92},
  {t: 30.6, x: -22, z: 56, d: 94},
  {t: 34.2, x: 24, z: 32, d: 84},
  {t: 39.0, x: 74, z: 31, d: 66},
  {t: 42.4, x: 104, z: 34, d: 76},
  {t: 45.0, x: 150, z: 16, d: 86},
  {t: DUR, x: -24, z: 14, d: 310},
];
const SITES = {
  B3: ['B3', 'Block B3 · leach field', '48 wells · 2 benches'],
  PD: ['PD', 'Pond field', '3 ponds · trench T1'],
  PL: ['PL', 'Process plant', '4 tanks · kiln K1'],
  ST: ['ST', 'Nam Kha stream', 'gauge MS-1 · downstream'],
  M: ['M', 'Leachline site', '1 block · 1 plant'],
};
const DROP = [
  ['B3', 'Block B3 · leach field', 'injecting · 48 wells', 62],
  ['PD', 'Pond field · trench T1', 'pregnant pond filling', 71],
  ['PL', 'Process plant', 'precip · kiln running', 54],
  ['ST', 'Nam Kha stream', 'gauge MS-1 · elevated', 18],
  ['M', 'Leachline site', '1 block active', 58],
];

export function runToyLeachFilm() {
  return runSim({duration: DUR, fps: 60, theme: 'light', hud: {enabled: false, title: 'leachline', subtitle: ''}, director: {enabled: false}, watermark: ''}, async ({canvas, capture}) => {
    const app = document.getElementById('app');
    const st = createToyStage(canvas, {fov: 28});
    const W = buildWorld();
    st.scene.add(W.root);
    const ui = createToyUI(app, UI_WORDS);
    const sel = createSelection(st.scene, st);
    const fit = () => (app.style.transform = `scale(${Math.min(innerWidth / 1600, innerHeight / 900)})`);
    const resize = () => {
      fit();
      st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    };
    resize();

    // ---- card thumbnails, rendered from the models themselves
    const TH = {
      tank: thumb(buildToyMixer({number: '12'}).group),
      wells: thumb((() => {
        const p = buildToyPond({w: 14, d: 10, depth: 2, lined: true});
        p.setLevel(0.7);
        return p.group;
      })(), {pad: 0.95}),
      hill: thumb(buildToyExcavator({number: '05'}).group),
      pond: thumb((() => {
        const p = buildToyPond({w: 16, d: 12, depth: 2.4, lined: true});
        p.setLevel(0.82);
        return p.group;
      })(), {pad: 0.95}),
      tanks: thumb(buildToyPrecipTank({number: '1'}).group, {pad: 0.95}),
      kiln: thumb(buildToyCalcineShed({w: 22, d: 14}).group, {pad: 0.95}),
      bag: thumb((() => {
        const b = buildToyBagStack({rows: 2, cols: 3, filled: 6});
        return b.group;
      })(), {pad: 0.95}),
      border: thumb(buildToyBorderPost().group, {pad: 0.95}),
      truck: thumb(buildToyFlatbed({load: 'blocks', number: '07'}).group),
      ex: thumb(buildToyDumpTruck({number: '09'}).group),
    };
    TH.monitor = TH.pond;
    TH.site = TH.hill;

    const P = (o) => o.getWorldPosition(new THREE.Vector3());
    const keyCam = (t) => {
      let i = 0;
      while (i < KEYS.length - 2 && KEYS[i + 1].t <= t) i++;
      const a = KEYS[i];
      const b = KEYS[i + 1];
      const k = ss(a.t, b.t, t);
      const far = Math.hypot(b.x - a.x, b.z - a.z);
      const arc = far > 50 ? 0.3 * Math.sin(Math.PI * k) : 0;
      return {x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), d: lerp(a.d, b.d, k) * (1 + arc)};
    };
    const camAt = (t) => {
      const c = keyCam(t);
      // ride the flatbed from the bagging pad to the border
      const w = ss(T.haul[0] + 0.3, T.haul[0] + 1.3, t) * (1 - ss(T.haul[1] - 0.6, T.haul[1] + 0.4, t));
      if (w > 0) {
        const p = P(W.objects.fb.group);
        c.x = lerp(c.x, p.x + 3, w);
        c.z = lerp(c.z, p.z + 5, w);
        c.d = lerp(c.d, 78, w);
      }
      return c;
    };

    // ---- numbers the cards and the UI share, all pure functions of t
    const pumped = (t) => 1240 * pc(t, T.pump) + 3860 * pc(t, T.inject);
    const wet = (t) => pc(t, T.wet);
    const pregnant = (t) => pc(t, T.pond);
    const taint = (t) => pc(t, T.taint);
    const oxide = (t) => 4.8 * pc(t, T.kiln);
    const nh4 = (t) => (0.4 + 23.6 * taint(t)).toFixed(1);
    const asppb = (t) => Math.round(2 + 46 * taint(t));

    const siteAt = (t) =>
      t < 14.6 ? 'B3' :
      t < 28.4 ? 'PD' :
      t < 33.0 ? 'ST' :
      t < 44.0 ? 'PL' : 'M';

    const cardAt = (t, kind, t0) => {
      const pop = ss(t0, t0 + 0.35, t);
      if (kind === 'tank') {
        const k = pc(t, T.dose);
        const done = t > T.deliver[1];
        return {pop, thumb: TH.tank, org: 'BLOCK B3 · LIXIVIANT', title: 'TK-12', sub: 'Tanker · 14 m³ (NH₄)₂SO₄', stat: done ? 'Discharged' : 'Discharging', statCls: done ? 'go' : 'in', statText: done ? 'Dose tank D1 · full' : 'Into dose tank D1', prog: k, progText: `${(14 * k).toFixed(1)} m³`, rows: [['Reagent', 'Ammonium sulphate'], ['Strength', '2.4% w/v'], ['Dose tank', 'D1 · 60 m³'], ['Use rate', '1–7 t per t REO'], ['Delivery', '#LX 3318']]};
      }
      if (kind === 'wells') {
        const open = Math.round(48 * pc(t, T.inject));
        return {pop, thumb: TH.wells, org: 'BLOCK B3 · INJECTION', title: 'Well field W-2/3', sub: '48 wells · benches 2 and 3', stat: open ? 'Injecting' : 'Priming', statCls: open ? 'go' : 'wait', statText: `${open} of 48 wells open`, prog: open / 48, progText: `${fmt(pumped(t))} m³`, rows: [['Bench 2', '26 wells · 1.8 m'], ['Bench 3', '22 wells · 1.8 m'], ['Head', '6.2 m'], ['Pumped', `${fmt(pumped(t))} m³`], ['Header', 'HDPE 355 mm']]};
      }
      if (kind === 'hill') {
        const k = wet(t);
        return {pop, thumb: TH.hill, org: 'BLOCK B3 · OREBODY', title: 'Hillside B3', sub: 'Ion-adsorption clay · 5 benches', stat: k < 1 ? 'Leaching' : 'Drained', statCls: k < 1 ? 'in' : 'go', statText: `wet front ${Math.round(100 * k)}% down the slope`, prog: k, progText: `${(18 * k).toFixed(1)} m`, rows: [['Grade', '0.08% REO'], ['HREE share', '62% of basket'], ['Clay', 'Kaolinite · halloysite'], ['Recovery', `${Math.round(92 * k)}%`], ['Residence', '5–9 days']]};
      }
      if (kind === 'pond') {
        const k = pregnant(t);
        return {pop, thumb: TH.pond, org: 'POND FIELD · TRENCH T1', title: 'Pregnant pond P2', sub: 'Lined · 26 × 18 × 2.4 m', stat: k < 1 ? 'Filling' : 'Holding', statCls: k < 1 ? 'in' : 'go', statText: `${Math.round(100 * k)}% · from trench T1`, prog: k, progText: `${fmt(1120 * k)} m³`, rows: [['Liner', 'HDPE 1.5 mm'], ['In', `${fmt(1120 * k)} m³`], ['RE in solution', '0.9 g/L'], ['pH', '4.6'], ['To', 'Precip tanks PT1–4']]};
      }
      if (kind === 'monitor') {
        const k = taint(t);
        const bad = k > 0.35;
        return {pop, thumb: TH.monitor, org: 'NAM KHA STREAM', title: 'Gauge MS-1', sub: '1.8 km downstream of the toe', stat: bad ? 'Above limit' : 'Watch', statCls: bad ? 'wait' : 'go', statText: bad ? 'NH₄-N and As both elevated' : 'rising since injection started', prog: k, progText: `${nh4(t)} mg/L`, rows: [['NH₄-N', `${nh4(t)} mg/L`], ['Arsenic', `${asppb(t)} µg/L`], ['Sulphate', `${fmt(40 + 410 * k)} mg/L`], ['pH', (7.2 - 0.6 * k).toFixed(1)], ['Sampled', 'every 4 h']]};
      }
      if (kind === 'tanks') {
        const k = pc(t, T.precip);
        return {pop, thumb: TH.tanks, org: 'PROCESS PLANT · PRECIP', title: 'Tanks PT1–4', sub: '4 × 40 m³ · oxalic acid', stat: k < 1 ? 'Precipitating' : 'Settling', statCls: k < 1 ? 'in' : 'go', statText: `batch B-204 · ${Math.round(100 * k)}%`, prog: k, progText: `${(9.4 * k).toFixed(1)} t`, rows: [['Reagent', 'Oxalic acid'], ['Dose', '1.6 × stoichiometric'], ['pH', '1.8'], ['Product', 'RE oxalate'], ['Next', 'Filter press FP-1']]};
      }
      if (kind === 'kiln') {
        const k = pc(t, T.kiln);
        return {pop, thumb: TH.kiln, org: 'PROCESS PLANT · CALCINE', title: 'Kiln K1', sub: 'Rotary · 850 °C', stat: k < 1 ? 'Calcining' : 'Discharging', statCls: 'go', statText: `oxalate → mixed oxide · ${Math.round(100 * k)}%`, prog: k, progText: `${oxide(t).toFixed(1)} t`, rows: [['Feed', 'RE oxalate · filter cake'], ['Temp', '850 °C'], ['Out', `${oxide(t).toFixed(1)} t REO`], ['Purity', '62% REO'], ['Off-gas', 'CO / CO₂ · scrubbed']]};
      }
      if (kind === 'bag') {
        const k = pc(t, T.bag);
        const moving = t > T.carry[0];
        return {pop, thumb: TH.bag, org: 'DESPATCH · BULK BAGS', title: 'REO-048', sub: 'Bulk bag · 1.0 t mixed oxide', stat: moving ? 'On the flatbed' : 'Filling', statCls: moving ? 'go' : 'in', statText: moving ? 'FB-07 · to the border post' : 'Bagger BG-1', prog: moving ? pc(t, T.haul) : k, progText: moving ? 'en route' : `${(1000 * k).toFixed(0)} kg`, rows: [['Batch', 'B-204'], ['Assay', '62.1% REO'], ['Gross', '1,024 kg'], ['Truck', 'FB-07 · 18 bags', 1], ['Clearance', 'border post · lane 1']]};
      }
      const site = siteAt(t);
      if (site === 'ST') return {pop, thumb: TH.monitor, org: 'NAM KHA STREAM', title: 'Nam Kha', sub: 'receiving water · 1 gauge', stat: taint(t) > 0.35 ? 'Above limit' : 'Watch', statCls: taint(t) > 0.35 ? 'wait' : 'go', statText: 'seepage from pond P3 and the toe', prog: taint(t), progText: `${nh4(t)} mg/L`, rows: [['Gauge', 'MS-1 · 1.8 km'], ['NH₄-N', `${nh4(t)} mg/L`], ['Arsenic', `${asppb(t)} µg/L`], ['Source', 'P3 unlined · toe seepage']]};
      if (site === 'PD') return {pop, thumb: TH.pond, org: 'POND FIELD', title: 'Ponds P1–P3', sub: 'trench T1 · 3 ponds', stat: 'Collecting', statCls: 'in', statText: 'pregnant pond filling from T1', prog: pregnant(t), progText: `${fmt(1120 * pregnant(t))} m³`, rows: [['P1 raw', 'lined · 860 m³'], ['P2 pregnant', `lined · ${fmt(1120 * pregnant(t))} m³`], ['P3 settling', 'unlined · seeping'], ['Trench T1', '60 m · weir box']]};
      if (site === 'PL') return {pop, thumb: TH.tanks, org: 'PROCESS PLANT', title: 'Plant PL-1', sub: 'precip · thickener · kiln', stat: 'Running', statCls: 'go', statText: `batch B-204 · ${oxide(t).toFixed(1)} t out`, prog: 0.54 + 0.3 * pc(t, T.kiln), progText: `${oxide(t).toFixed(1)} t`, rows: [['Tanks', '4 × 40 m³'], ['Thickener', '9 m · rake on'], ['Press', 'FP-1 · cake 32 mm'], ['Kiln', 'K1 · 850 °C']]};
      return {pop, thumb: TH.site, org: 'LEACHLINE SITE', title: 'Block B3', sub: '1 block · 1 plant · 1 stream', stat: 'Producing', statCls: 'go', statText: `${oxide(t).toFixed(1)} t REO today`, prog: 0.58, progText: '58%', rows: [['Oxide today', `${oxide(t).toFixed(1)} t`], ['Lixiviant', `${fmt(pumped(t))} m³`], ['Wells open', `${Math.round(48 * pc(t, T.inject))} / 48`], ['Stream NH₄-N', `${nh4(t)} mg/L`]]};
    };

    const selection = (t) => {
      let cur = {kind: 'site', t0: -1};
      for (const c of CLICKS) if (c.card && t >= c.t) cur = {kind: c.card, t0: c.t};
      return cur;
    };
    const SEL_OBJ = {tank: W.objects.tk.group, tanks: W.objects.pt1.group, kiln: W.objects.kiln.group, bag: W.objects.fb.group, monitor: W.objects.mon.group};
    const SEL_ANCHOR = {tank: 'tank', wells: 'wells', hill: 'hill', pond: 'pond', monitor: 'monitor', tanks: 'tanks', kiln: 'kiln', bag: 'bag'};
    const SEL_TEXT = (kind, t) => ({
      tank: ['TK-12', t > T.deliver[1] ? 'Discharged' : 'Discharging'],
      wells: ['Well field W-2/3', `${Math.round(48 * pc(t, T.inject))} wells open`],
      hill: ['Hillside B3', `${Math.round(100 * wet(t))}% leached`],
      pond: ['Pregnant pond P2', `${Math.round(100 * pregnant(t))}% full`],
      monitor: ['Gauge MS-1', `NH₄-N ${nh4(t)} mg/L`],
      tanks: ['Tanks PT1–4', `batch B-204 · ${Math.round(100 * pc(t, T.precip))}%`],
      kiln: ['Kiln K1', `${oxide(t).toFixed(1)} t REO`],
      bag: ['REO-048', t > T.carry[0] ? 'On FB-07' : 'Filling'],
    })[kind];
    const ROUTE = {tank: (t) => W.routes.tk(t), bag: (t) => W.routes.bag(t)};

    const proj = (v) => st.project(v);
    const targetOf = (c) => (c.ui ? c.ui : proj(W.anchors[c.at]()) ?? [800, 450]);
    const GLIDE = 1.0;
    const cursorAt = (t) => {
      let prev = [1050, 620];
      let hand = true;
      for (const c of CLICKS) {
        const target = targetOf(c);
        if (t < c.t - GLIDE) return {p: prev, hand};
        if (t < c.t) {
          const k = sm((t - (c.t - GLIDE)) / GLIDE);
          return {p: [lerp(prev[0], target[0], k), lerp(prev[1], target[1], k) - 16 * Math.sin(Math.PI * k)], hand: !c.ui};
        }
        prev = target;
        hand = !c.ui;
      }
      return {p: prev, hand};
    };
    const clickAt = (t) => {
      let v = 0;
      for (const c of CLICKS) if (t >= c.t && t < c.t + 0.7) v = Math.max(v, 1 - (t - c.t) / 0.7);
      return v;
    };
    const dropOpen = (t) => ss(27.1, 27.4, t) * (1 - ss(28.45, 28.7, t));
    const kpiFor = (t) => ({
      a: [`${oxide(t).toFixed(1)} t`, `+${oxide(t).toFixed(1)}`, 'Block B3 · 62% REO'],
      b: [`${fmt(pumped(t))} m³`, `+${fmt(pumped(t))}`, '(NH₄)₂SO₄ · 2.4%'],
      c: [`${nh4(t)} mg/L`, taint(t) > 0.35 ? 'over' : '', 'gauge MS-1 · downstream'],
    });
    const trackFor = (t) => {
      const stp = (a, b) => (t < a ? '' : t < b ? 'on' : 'done');
      const steps = [
        ['Inject', `${Math.round(48 * pc(t, T.inject))} wells`, 'truck', stp(T.inject[0], T.inject[1])],
        ['Leach', `${Math.round(100 * wet(t))}%`, 'load', stp(T.wet[0], T.wet[1])],
        ['Collect', `${fmt(1120 * pregnant(t))} m³`, 'box', stp(T.trench[0], T.pond[1])],
        ['Precip', `${Math.round(100 * pc(t, T.precip))}%`, 'box', stp(T.precip[0], T.press[1])],
        ['Calcine', `${oxide(t).toFixed(1)} t`, 'truck', stp(T.kiln[0], T.kiln[1])],
        ['Despatch', 'REO-048', 'check', stp(T.bag[0], DUR)],
      ];
      const fill = clamp(0.06 + 0.94 * (t / DUR));
      const [s, txt, cls] =
        t < T.inject[0] ? ['Priming', 'Dose tank D1', 'wait'] :
        t < T.wet[1] ? ['Leaching', 'Block B3 · benches 2–3', 'in'] :
        t < T.precip[0] ? ['Collecting', 'Trench T1 → pond P2', 'in'] :
        t < T.kiln[0] ? ['Precipitating', 'Tanks PT1–4 · batch B-204', 'in'] :
        t < T.bag[0] ? ['Calcining', 'Kiln K1 · 850 °C', 'go'] : ['Despatch', 'FB-07 → border post', 'go'];
      return {title: 'Batch Tracking', meta: 'Batch B-204 · mixed rare earth oxide', fill, steps, ship: {thumb: TH.bag, id: 'REO-048 · 1.0 t', to: 'To: border post · lane 1', stat: s, statCls: cls, meta: txt}};
    };
    const tableFor = (site, t) => {
      if (site === 'ST')
        return {tabs: [['Gauges', '1'], ['Alerts', taint(t) > 0.35 ? '2' : '0'], ['Sources', '2']], active: 0, site: 'Stream', rows: [
          {id: 'NH₄-N', org: 'Ammonium', dot: TOY.orange, where: 'MS-1', stat: taint(t) > 0.35 ? 'Over limit' : 'Rising', cls: taint(t) > 0.35 ? 'wait' : 'in', p: 100 * taint(t), pt: `${nh4(t)} mg/L`},
          {id: 'As', org: 'Arsenic', dot: TOY.red, where: 'MS-1', stat: taint(t) > 0.35 ? 'Over limit' : 'Rising', cls: taint(t) > 0.35 ? 'wait' : 'in', p: 100 * taint(t), pt: `${asppb(t)} µg/L`},
          {id: 'SO₄', org: 'Sulphate', dot: TOY.teal, where: 'MS-1', stat: 'Rising', cls: 'in', p: 100 * taint(t), pt: `${fmt(40 + 410 * taint(t))} mg/L`},
          {id: 'P3', org: 'Settling pond', dot: TOY.blue, where: 'Unlined', stat: 'Seeping', cls: 'wait', p: 100 * pc(t, T.seep), pt: 'to stream'},
        ]};
      if (site === 'PL')
        return {tabs: [['Units', '4'], ['Batch', '1'], ['Kiln', '1']], active: 0, site: 'Plant', rows: [
          {id: 'PT1–4', org: 'Precip', dot: TOY.blue, where: 'Tank row', stat: pc(t, T.precip) < 1 ? 'Dosing' : 'Settled', cls: pc(t, T.precip) < 1 ? 'in' : 'go', p: 100 * pc(t, T.precip), pt: `${(9.4 * pc(t, T.precip)).toFixed(1)} t`},
          {id: 'TK-9', org: 'Thickener', dot: TOY.teal, where: 'Rake on', stat: 'Thickening', cls: 'go', p: 100 * pc(t, T.thick), pt: 'underflow'},
          {id: 'FP-1', org: 'Filter press', dot: TOY.orange, where: '32 mm cake', stat: pc(t, T.press) < 1 ? 'Pressing' : 'Open', cls: 'in', p: 100 * pc(t, T.press), pt: 'cake'},
          {id: 'K1', org: 'Rotary kiln', dot: TOY.red, where: '850 °C', stat: pc(t, T.kiln) > 0 ? 'Calcining' : 'Heating', cls: 'go', p: 100 * pc(t, T.kiln), pt: `${oxide(t).toFixed(1)} t`},
        ]};
      if (site === 'PD')
        return {tabs: [['Ponds', '3'], ['Trench', '1'], ['Pumps', '2']], active: 0, site: 'Ponds', rows: [
          {id: 'T1', org: 'Trench', dot: TOY.blue, where: 'Toe of B3', stat: 'Collecting', cls: 'in', p: 100 * pc(t, T.trench), pt: 'weir box'},
          {id: 'P2', org: 'Pregnant', dot: TOY.blue, where: 'Lined', stat: pregnant(t) < 1 ? 'Filling' : 'Holding', cls: pregnant(t) < 1 ? 'in' : 'go', p: 100 * pregnant(t), pt: `${fmt(1120 * pregnant(t))} m³`},
          {id: 'P1', org: 'Raw', dot: TOY.teal, where: 'Lined', stat: 'Drawing', cls: 'go', p: 100 * (1 - 0.6 * pc(t, T.inject)), pt: '(NH₄)₂SO₄'},
          {id: 'P3', org: 'Settling', dot: TOY.orange, where: 'Unlined', stat: 'Seeping', cls: 'wait', p: 100 * pc(t, T.seep), pt: 'to stream'},
        ]};
      return {tabs: [['Wells', '48'], ['Benches', '2'], ['Machines', '3']], active: 0, site: 'Block B3', rows: [
        {id: 'W-2', org: 'Bench 2', dot: TOY.blue, where: '26 wells', stat: pc(t, T.inject) > 0 ? 'Injecting' : 'Priming', cls: pc(t, T.inject) > 0 ? 'go' : 'wait', p: 100 * pc(t, T.inject), pt: `${Math.round(26 * pc(t, T.inject))}/26`},
        {id: 'W-3', org: 'Bench 3', dot: TOY.blue, where: '22 wells', stat: pc(t, T.inject) > 0.3 ? 'Injecting' : 'Priming', cls: pc(t, T.inject) > 0.3 ? 'go' : 'wait', p: 100 * clamp((pc(t, T.inject) - 0.3) / 0.7), pt: `${Math.round(22 * clamp((pc(t, T.inject) - 0.3) / 0.7))}/22`},
        {id: 'TK-12', org: 'Tanker', dot: TOY.orange, where: 'Dose tank D1', stat: t > T.deliver[1] ? 'Empty' : 'Discharging', cls: t > T.deliver[1] ? 'go' : 'in', p: 100 * pc(t, T.dose), pt: `${(14 * pc(t, T.dose)).toFixed(1)} m³`},
        {id: 'EX-05', org: 'Excavator', dot: TOY.teal, where: 'Bench 4', stat: 'Cutting', cls: 'go', p: null, pt: 'next bench'},
      ]};
    };
    const underUI = ([x, y]) => (x > 1130 && y < 450) || (x > 1080 && y > 620) || (x < 1000 && y > 720) || (x < 780 && y < 185);
    const pinsAt = (t) => {
      const out = [];
      const pin = (v, a = 1) => {
        const s = proj(v);
        if (s && s[0] > 20 && s[0] < 1580 && s[1] > 80 && s[1] < 880 && !underUI(s)) out.push({kind: 'pin', x: s[0], y: s[1], a});
      };
      if (t < 1.6) pin(W.anchors.tank(), 1 - ss(1.3, 1.6, t));
      if (t > 29.0 && t < 30.6) pin(W.anchors.monitor(), ss(29.0, 29.4, t) * (1 - ss(30.2, 30.6, t)));
      return out;
    };

    window.TOYLEACH = {st, W, camAt};
    return {
      resize,
      render(t) {
        W.pose(t);
        const s = selection(t);
        const site = siteAt(t);
        const obj = SEL_OBJ[s.kind];
        const fadeIn = ss(s.t0, s.t0 + 0.3, t);
        sel.box(obj ?? null, fadeIn);
        const rf = ROUTE[s.kind];
        sel.route(rf ? rf(t) : null, ss(s.t0, s.t0 + 0.9, t), 1);
        sel.update();
        const c = camAt(t);
        st.frame({tx: c.x, ty: -1, tz: c.z, az: AZ * D2R, el: EL * D2R, d: c.d, fov: 28, sx: -110, sy: 26});
        const tags = pinsAt(t);
        const ak = SEL_ANCHOR[s.kind];
        if (ak) {
          const a = proj(W.anchors[ak]());
          const [txt, sub] = SEL_TEXT(s.kind, t);
          if (a && !underUI(a)) tags.push({kind: 'sel', x: a[0], y: a[1], text: txt, sub, a: fadeIn});
        }
        const cur = cursorAt(t);
        let tool = -1;
        for (const cl of CLICKS) if (cl.tool != null && t >= cl.t && t < cl.t + 0.6) tool = cl.tool;
        ui.update({
          clock: `09:${String(12 + Math.floor(t / 4)).padStart(2, '0')}`,
          site: SITES[site],
          kpi: kpiFor(t),
          card: cardAt(t, s.kind, s.t0),
          track: trackFor(t),
          table: tableFor(site, t),
          drop: {open: dropOpen(t), sites: DROP, on: t < 28.4 ? 0 : 3},
          tool,
          tags,
          cursor: cur.p,
          hand: cur.hand,
          click: clickAt(t),
        });
        return {};
      },
    };
  });
}
