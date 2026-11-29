# Leachline — a toy ion-adsorption-clay rare earth mine

One hillside in Kachin/Shan State, Myanmar, rebuilt as a toy. We are **not** inventing a look: everything reuses the
toy airport's palette, materials, stage and proportions. Read `sims/airport-shared/style.js` first and import from it.
Study `sims/site-shared/site.js` and `machines.js` for how a builder is written — same conventions, no exceptions.

## The system, in one paragraph

Rare earths in this deposit are not locked in rock. They sit loosely adsorbed on clay on a hillside. You dissolve them
out where they lie: drill a grid of boreholes into the hill, pump ammonium sulphate solution down them, and the NH₄⁺
swaps places with the rare earth ions. The loaded solution seeps downhill through the clay for days, is caught in a
trench at the foot, and runs to ponds. There it is precipitated with oxalic acid, filtered, and calcined into a mixed
oxide powder that is bagged and trucked to the border. What stays behind is a hill full of ammonium, sulphate, and the
arsenic that the chemistry has unlocked, draining into the stream below.

## Hard rules

- `import * as THREE from 'three'` and `import {TOY, toyMat, rbox, mesh, labelTexture} from '../airport-shared/style.js'`.
  Colours come from `TOY` only. No new hex anywhere except the four liquid colours listed below.
- Every builder is `export function buildToyX({...} = {})` returning `{group, ...setters}`.
- **Setters are pure.** `setLevel(0.4)` must give the same result whether called once or a thousand times, in any
  order. No state carried between frames, no timers, no randomness that is not seeded.
- Use `mesh(geo, mat, x, y, z)` so everything casts and receives shadows. Use `rbox(...)` for boxes — the toy look
  lives in the bevels. Cache geometry; do not build new geometry inside a setter.
- `group` sits at the origin with +y up. The world places and rotates it.
- Anything that moves or fills gets a named setter. Anything static needs none.

## Scale contract — both kits must agree

1 unit = 1 metre. Measured against the kit's existing dump truck and site cabin.

| Thing | Size |
|---|---|
| Hill bench height / width | 3.0 m / 6.0 m |
| Borehole cap | 0.5 m across, 0.4 m tall |
| Standpipe | 1.6 m tall, 0.18 m across |
| Header pipe | 0.35 m across, on 0.6 m trestles |
| Pond freeboard wall | 1.2 m above grade |
| Tank | 4.0 m tall, 3.6 m across, walkway at 4.2 m with a 1.0 m rail |
| Shed eaves / ridge | 5.0 m / 7.0 m |
| Stack | 9.0 m — the tallest thing you may build |
| Bulk bag | 1.0 × 1.0 × 1.2 m |

**Nothing above 9 m.** The camera sits at 36° and tall frames hide the work.

## The four liquid colours (the only new hex)

```js
export const LIQ = {
  raw:    '#9fd8e8', // fresh ammonium sulphate solution — pale, clean
  loaded: '#c8a85e', // pregnant leach solution — amber, it has the rare earths in it
  milk:   '#e8e3d2', // oxalate slurry in the precipitation tanks
  taint:  '#a8b27a', // the contaminated stream — sickly green-grey
};
```

Water surfaces: `toyMat(colour, {rough: 0.18, metal: 0.1})`, and give the moving ones a gentle scrolling normal via
a vertex-shader `onBeforeCompile` only if you can keep it a pure function of a `uTime` uniform the world sets.
Simpler and safer: a flat tinted plane plus a few bevelled ripple rings whose scale you drive from a setter.

---

# Subagent A — `terrain.js` (the hill, the pipes, the water)

```js
buildToyLeachHill({w, d, h, benches, seed})
```
A terraced hill. `benches` flat steps cut into it, each 3 m high and 6 m wide, with the batters between them at about
34°. Return `heightAt(x, z)` (world-flat local coords) so the world can stand vehicles and set pipe heights on it, plus
`benchY(i)` and `benchRing(i)` (a polyline round bench i, for placing boreholes and pipe runs).
- `setWet(k)` 0→1 drives a **wet front** creeping down the hill: the clay darkens from the crest downward, reaching
  the toe at k = 1. Do it by tinting vertex colours from a height threshold, not by swapping materials.
- `setScar(k)` 0→1 strips vegetation from the benches as the mine ages — green speckle at 0, bare clay at 1.

```js
buildToyBorehole({depth})         // cap, collar, a short standpipe, a hose stub
buildToyInjectionField({ring, n, seed})
```
`n` boreholes spaced along the `ring` polyline, a header pipe on trestles linking them, and a valve manifold at one
end. `setFlow(k)` 0→1: at 0 nothing, at 1 every standpipe shows a short `LIQ.raw` jet going down into its cap and the
header reads full. Keep the jets as thin tapered cylinders whose length you set — no particles.

```js
buildToyCollectionTrench({length, depth})
```
The lined trench at the toe of the hill with a weir box at the low end. `setLevel(k)` fills it with `LIQ.loaded`;
`setSeep(k)` shows seepage stains running into it from the uphill wall.

```js
buildToyPond({w, d, depth, lined})
```
A pond: shaped bund wall, a liner if `lined`, an inlet pipe stub and an outlet weir.
- `setLevel(k)` 0→1 raises the water plane and shows the wet mark on the bund above it.
- `setTint(colour)` takes one of the `LIQ` values so the same builder serves the raw-solution pond, the pregnant
  pond, and the settling pond.
- `setRipple(k)` for the inlet disturbance.
An **unlined** pond must look unlined: earth walls, a frayed edge, a seepage stain on the downhill side.

```js
buildToyStream({points, width})
```
A stream along a polyline, from clean at the head to tainted at the tail.
- `setTaint(k)` 0→1 advances a plume down the stream: the colour crosses from `TOY.blueLight` to `LIQ.taint` at a
  front that travels with k. The front must be a smooth gradient over about 12 m, not a hard edge.
- `setFoam(k)` adds foam flecks where the seepage enters.

```js
buildToyPipeRun({points, dia, trestle})
```
A pipe along a polyline on trestles, with flanges at the joints. `setFlow(k)` is optional — if you do it, a slow
travelling band of slightly lighter tint along the pipe, driven purely by a `k` the world sets from time.

```js
buildToySeepFace({w, h})   // a cut face with seepage lines; setSeep(k)
```

---

# Subagent B — `plant.js` (the process plant, the bagging, the border)

```js
buildToyDoseTank({label})
```
The ammonium sulphate mixing and dosing tank: vertical tank on a plinth, a hopper on top, a ladder, a bund round the
base, a pipe stub out. `setLevel(k)` shows through a sight glass stripe. `setFeed(k)` runs a thin `LIQ.raw` stream
from the hopper.

```js
buildToyPrecipTank({number})
```
A precipitation tank: 4 m tall, open top, a bridge across the rim carrying an agitator drive, a rim walkway with a
rail, an oxalic acid dosing line coming in over the rim.
- `setLevel(k)` the `LIQ.milk` slurry level.
- `setAgitator(phase)` rotates the impeller shaft and drives a **pure-function** swirl: a few concentric rings on the
  surface whose rotation comes only from `phase`.
- `setDose(k)` the acid stream over the rim.

```js
buildToyTankRow({n, spacing})       // n precip tanks on a plinth with a shared walkway and a pipe gallery
buildToyFilterPress({})             // plate-and-frame press; setCake(k) cake thickness, setOpen(k) plates part
buildToyThickener({dia})            // a thickener with a rotating rake; setRake(phase), setLevel(k)
```

```js
buildToyCalcineShed({w, d})
```
The drying and calcining shed: open-sided, a rotary kiln drum on rollers inside, a stack to 9 m, a feed hopper, a
discharge chute.
- `setKiln(phase)` rotates the drum.
- `setHeat(k)` a heat haze above the stack — a thin cone of low-opacity mesh whose scale you set, nothing animated
  on its own.
- `setOut(k)` powder falling from the discharge chute.

```js
buildToyBagStack({rows, cols, filled, seed})   // bulk bags on pallets; setFilled(n) reveals n bags
buildToyBagger({})                             // a filling station; setFill(k) the bag swelling, setChute(k)
buildToyWeighbridge({})                        // a deck, a kiosk, a display board; setPlate(text)
buildToyBorderPost({})
```
The checkpoint: a canopy over two lanes, a barrier arm, a small office, a flagpole, a queue line painted on the
ground, a sign gantry. `setBarrier(k)` 0 = down, 1 = up. Keep the canopy under 6 m.

```js
buildToyMonitorStation({})   // a stream monitoring hut: a stilted box over the water, a staff gauge, a solar panel,
                             // a sampling arm. setArm(k) lowers the sampler into the stream.
```

---

## Before you hand back

1. `cd <skill dir> && node sims/build.mjs ree-bench-<your letter>` builds clean with no console errors.
   Create that bench folder yourself: a `main.js` that lays every one of your builders out on a grid with labels,
   so the models can be looked at side by side.
2. Sweep each setter over 0 → 1 in 11 steps and confirm nothing throws and nothing accumulates.
3. Confirm your tallest point against the table above.
4. Hand back the list of exported builders with their setters, and one line per builder on anything the world must
   know (origin, which way it faces, what `heightAt` expects).
