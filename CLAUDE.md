# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static Three.js site that shows Hønefoss in 3D at 1:1 scale, today and with a proposed tram network in three phases. It also includes Ringeriksbanen (Flirt trains to Oslo), simulated commuters, a "Din reise" (your trip) planner and a frequency subpage (`#frekvens`). UI text is Norwegian Bokmål plus English, in `src/ui/text.ts`. The README is in Norwegian.

## MUST: a tram in the opening picture

**The first picture a visitor sees, Hønefoss bru, MUST have a tram on the bridge.** This is a hard requirement from the owner. Never weaken it, and never loosen or skip its test to get a change through.

- **It holds for** phases 1–4, wide screens and phones held upright, match day, every tram model, and any timetable the visitor has saved from `#frekvens` (`plan` in localStorage), even with the blue line rare or off. The only exceptions are "I dag" (phase 0, no trams exist), a link with a set time (`?t=`), and a page that reloads itself and returns to where the visitor was.
- **How it works:** `toCrossing` in `src/sim/opening.ts` runs the sim on until a blue tram is on the bridge. If the timetable gives none within half an hour, `Sim.extra` sends one outside the timetable. The loader calls it in `src/load/jobs.ts` (`crossing`).
- **What can break it:** the opening camera (`OPENING`), the blue line's path, stops or timetable, saved settings, the loading order, or anything new that hides the bridge.
- **After touching any of these,** run `npx vitest run --dir tests tests/opening.test.ts` and look at the opening in the browser, also with the blue line off in a saved plan. The test does not see buildings or trees in front of the tram, so passing it is not enough. A new setting that affects trams needs its own case in that test.

## Commands

```bash
npm run dev                          # Vite dev server (.claude/launch.json: port 5173, --strictPort)
npm run build                        # tsc --noEmit + vite build -> dist/ (relative base, any static host)
npm test                             # vitest run, all files
npx vitest run tests/rail.test.ts    # a single test file
npx vitest run tests/sim.test.ts -t "name"   # a single test
npx tsc --noEmit -p .                # type check (tsconfig includes src and tests)
npm run data                         # rebuild public/data from open map data (needs .venv)
```

- **Slow tests:** each `rushN.test.ts` simulates two hours of rush for one phase (shared body in `tests/rush.ts`). Run test files in parallel, one vitest process per file, rather than one long serial run.
- **No linter** is configured.
- **Deployment:** pushing `main` deploys to GitHub Pages (`.github/workflows`, Node 22, `npm ci && npm run build`).
- **Required check:** `test.yml` runs the type check and all tests on each pull request and on `main`, with a 60-second limit per test. The check is called `Tests`; a pull request cannot be merged into `main` until it passes. Keep that name, because the ruleset on GitHub refers to it.
- **PR previews:** `preview.yml` builds each pull request, and `deploy-pages.yml` publishes `main` at the root plus every open PR from this repository in `pr-<number>/`, with the address in a comment on the PR. Forks are left out. Asset addresses must stay relative or use `import.meta.env.BASE_URL`, or they break in the subfolder.

## Data pipeline (Python, `pipeline/`)

- **Setup:** run from `pipeline/` with `../.venv/bin/python`. Dependencies are in `pipeline/requirements.txt`: numpy, scipy, rasterio, shapely, pyproj, pillow, osmium.
- **Order:** `fetch_osm.py` → `fetch_height.py` → `routes.py` → `rail.py` → `bake.py` → `south.py fetch` → `south.py` → `e16_south.py`.
  - Downloads are cached in `data/cache/`. After changing routes or rail you usually only rerun `routes.py` and onwards; `bake.py` is the slow step, about a minute.
  - `south.py` adds 8 rows of tiles (4 km) below what `bake.py` made, for Helgelandsmoen. It stops if they are there already. It also extends the walking network (`walk.bin`) from the old edge, so run it after `rail.py`. Map data is from Overture Maps (OpenStreetMap, and Microsoft's footprints, which get negative ids from west to east), so the ids change with the release in `RELEASE`.
  - The tiles are therefore no longer a square: `meta.json` has `ny` rows, `south` of them new. Pictures of tiles are named by the row counted from the old edge (`g_5_-3.webp`), the new rows have `ground_south.webp` in the distance, and 128 in a tree's code means that north is counted from the new edge (`north` in `world/nature.ts`).
- **What each script owns:**
  - Tram stops and alignments: `pipeline/routes.py`.
  - Ringeriksbanen alignment and height profile: `pipeline/rail.py`, using the planned tracks in `data/plan/ringeriksbanen.json`. It writes `rail.json`, including covered spans, bridges and moved roads.
  - `bake.py` writes the gzipped JSON and binaries in `public/data/` (`network.json`, `buildings.json`, `lines.json`, `meta.json`, terrain, water and ground tiles `g_i_j.webp`).
- **Committed output:** `public/data` is checked in, so the site needs no keys or outside services at runtime.

### Coordinates

| Where | Axes |
|---|---|
| Model | Local metres in EPSG:25832 around origin E 569786, N 6670830 (`pipeline/common.py`: `en()` / `ll()`) |
| Pipeline and `src/world/kit.ts` (`P2`/`P3`) | x = east, y = north (and height) |
| Three.js scene | x = east, y = height, **z = −north** |

- Mixing these up is the most common bug.
- `Ground.h(x, z)` takes scene z. `Centre` wraps it as `this.h(x, n)`.

## Architecture (`src/`)

- **`sim/`** has no rendering code.
  - `network.ts` holds the tram paths (dense xyz polylines) and platforms.
  - `cars.ts` lays the cars of the chosen tram model on the track: bodies stand on their bogies, and joints stay together. Both the drawing (`TramView.drawKit`) and the riders (`local` in `sim.ts`, by way of `FIT.cars`) must use it, or people stick out through the walls in curves (`tests/cars.test.ts`).
  - `timetable.ts` builds departures from line frequencies.
  - `sim.ts` steps trams, signals and riders.
  - `rail.ts` is the train to Oslo.
  - `commute.ts` and `walk.ts` find door-to-door trips.
  - `tests/` drive `Sim` directly through `tests/load.ts`.
- **`world/`** is static geometry.
  - `terrain`, `water`, `roads`, `buildings` (generic footprints from `buildings.json`), `tramway` (track, wires, stops, P+R garages, depot), `railway`, `sky`, `plants`.
  - `kit.ts` (`Kit`, `Paint`, `frame`) is the toolkit for hand-modelled buildings:
    - `K.wall` paints a canvas texture onto a wall polygon. Its outward normal is to the right of its direction, so walk footprints counter-clockwise. Paint y is height above the wall's lowest point.
    - `frame(o, d)` gives `(u, v, h)` coordinates with v to the left.
    - `g.e` is the emissive layer, which lights windows at night.
- **Things that never move** (`world/still.ts`): `baked()` turns off all matrix work for a group, so its parts must sit at the origin with their coordinates in the vertices or instance matrices. `still()` is for an object with a position; call it again after moving the object. Painted walls (`K.wall`) do not cast shadows themselves; `Kit.finish()` merges them into a few `ShadowCaster` meshes that are drawn in the shadow map only.
- **Cars** (`carGeometry` in `world/nature.ts`): one shape for all parked and moving cars. Every face must point outwards, or it is see-through (`tests/car.test.ts` looks at it from all sides). Draw it with `carPaint()`, where the colour of each car reaches only the white parts.
- **Hand-modelled landmarks:**
  - `world/centre.ts` holds the landmarks (bridges, the Lloyds factory gables, Gledeshuset, the church, the city hall, …).
  - Any OSM building id listed in `HERO` there is skipped by the generic building code.
  - Ground kept free of automatic trees and parked cars is defined by `heroClear` (and `developmentClear`), plus the `plots` list in `main.ts`.
- **Landmarks with their own file:** `twist`, `glassverk`, `verkevika`, `fengselet`, `hoka` and `ringkollen` in `world/`. Each has a gag: the timing is a pure, tested loop in `sim/gags.ts` or `sim/snow.ts`, drawn by a `Scene` in `actors/gags.ts` or `actors/snow.ts` (`at(t)` jumps to a moment).
- **The new Hønefoss station** exists only while Ringeriksbanen is shown (`railShown()` in `main.ts`, phase 2 and up).
  - `world/stationplan.ts` holds its outlines and levels (no drawing, tested in `tests/newstation.test.ts`) and `world/newstation.ts` draws it.
  - `world/cut.ts` leaves out the ground and roads where the square and the car park are dug in. Trees, parked cars (`stationMakesWay`) and sidings (`yardGone`, `roads.yard`) are hidden by the same switch, so today's station comes back unchanged.
  - `stationFrame` in `main.ts` does the switching. The train, two coupled sets (`SET`, `CARS_N`), stands at the 250 m island platform (`FRONT` in `sim/rail.ts`), and riders reach it from below (`up`, `down` and `hall` in `sim/sim.ts`).
  - It takes precedence over other models on the same ground. Byplan's station square (`stasjonstorg`, its buses, shelters, racks and label) is a kit of its own that `byplan.station(on)` hides; with Ringeriksbanen off it is back.
- **The new E16 junction at Styggedalen** (Heradsbygda) shows with Ringeriksbanen, by the same switch as the new station (`stationFrame` in `main.ts`). It is fetched and built in pieces after the first picture (`raiseJunction`); until then today's ground stays.
  - `sim/styggdalenData.ts` holds the lines, traced from the adopted plan map (Ringerike, sheets 13 to 18, March 2020, nyeveier.no), and heights. The plan map gives no heights: they are read from the project's 3D picture (plan description, figure 4-39) and the laser scan, good to about 1.5 m. In the north it joins today's road at n = 336. Not included: the service areas, signs, the new slip road at Veienkrysset, the access road to the train parking, and moving Randsfjordbanen and Bergensbanen.
  - The junction at Ve (sheets 18 to 21) replaces today's roundabout: rv. 7 (`R7`, ramps `RN`, `RS`, `L`, `RW`) leaves E16 at n = −900, and runs under it at Ve in a culvert, as does Bergensbanen (trenches `rv7` and `bergen`; `groundwork` lays a cover of earth over them). Sørumgata (`SG`) gets a new bridge and runs on to Ringveien, which keeps its ground (`RINGVEIEN`); today's bridge over E16 stays (`KEPT`, `KW`). Heights there are estimated from today's ground and the room each crossing needs.
  - South of n = −3530 E16 runs beside the railway to the edge of the map at Bymoen (n = −8190), after the plan maps for Ringerike (sheets 10 to 12, 42) and Hole (21 to 24, 30, 31). Levels are read from the long profiles in the plan description (figures 4-27, 4-32 and 4-36), whose metre counts match the traced line within about 40 m.
    - `SPANS` are the bridges, for both carriageways: Korsdalen, Mælingen, Storelva (no piers in the river), Gomnesveien and Jørgen Moes vei. `pipeline/e16_south.py` puts the railway's own in `bridges` and the fills between them in `banked`; the two must agree (tested).
    - Local roads: Busundveien on a bridge over both (`BU`), the lanes at Mælingen (`ML`, `MV`), the road round Helgelandsmoen (`HV`, `HW`), Svingerudveien (`SV`), Jørgen Moes vei (`JM`), and Gomnesveien with its path (`GV`, `GP`), lowered 2–3 m to get under. Their levels follow today's ground and are estimates. Not included: the flood channel at Mælingen and the low bridges over it, the footbridge at Bymoen, the banks and noise screens beside the road.
    - Trees under the long bridges go by `beneath`, since the ground there is not replaced. Regimentsveien 22 in the camp stands in the way and is hidden by `Moen.station`.
    - `mist` in `world/cut.ts` lets the road and the railway fade with the ground along the southern edge; cars stop showing at n = −7800.
  - `sim/styggdalen.ts` (no drawing, tested in `tests/styggdalen.test.ts`) works out fills, cuttings, walls and culverts on a 3 m grid (`groundwork`) in the town worker. The terrain is shared with phase 0 and never changed: `world/styggdalen.ts` draws the new ground with the terrain's own shader (`Terrain.earth`), and `uE16` with its mask in `world/cut.ts` leaves out today's ground and roads. Trees and parked cars there are `guest`s, like the station's. `G.h` is still today's ground, so use `soil` in `main.ts` for the camera and clicks.
  - Cars through it (`sim/styggdalenCars.ts`) follow from the time alone: each way has its second in a 36 s round, chosen so that nobody meets. After moving a road, run the test and find new seconds if it fails. Cars of `Traffic` are hidden where today's road is gone (`shut`).
  - `pipeline/styggdalen.py` lifts the railway there to the level of the road and removes the boxes for today's roads over it. `public/data/rail.json` was changed by running it alone, without the full pipeline. `pipeline/e16_south.py` then takes the line from where it used to end (`was`) to the new edge, from `data/plan/e16_south.json`, in the same way; run it again after `bake.py`. `bake.py` shapes the shared terrain after the line before the lift (`data/cache/rail.json`, written by `rail.py`) and lifts it when it writes the file. `banked` is where a fill carries the line.
- **The train parking at Tolpinrud** («Oppstillingsplass», `hensettingsanlegg` in the plans) exists only while Ringeriksbanen is shown, switched in `stationFrame`.
  - `sim/stabling.ts` holds tracks, bank, wash hall, road and which trains stand there when (no drawing, tested in `tests/stabling.test.ts`); `world/stabling.ts` draws it. `at(u, v)` = metres along the tracks from the buffer stops and out over the field.
  - Traced from two of the project's 3D pictures in Ringerikes Blad (16 June 2017 and 12 February 2018) by fitting their camera to today's houses and railway. The level (108 m), facades and lamps are estimates. The adopted plan of 2020 (planbeskrivelse, pp. 59–71, nyeveier.no) has the same 8 tracks for 16 sets and gives the wash hall, service building and noise screen their sizes, but no level. At most 10 sets are shown, since Ringerikes Blad reported that cut. The road on southwards along the main line is not included.
  - Three double trains come empty from Oslo after midnight and leave before the first train, on the arrival path in `sim/rail.ts`. They must never move while a passenger train is out.
  - `digLead` lowers the ground beside today's railway where the lead joins it, in every phase. The bank itself is laid on top of the ground. Trees on it make way through `stationMakesWay`.
- **Landmarks built on approach:** Riddergården, the schools, USN, Klækken, Follum, Eggemoen and the industrial halls by the railway (`gruva.ts`) are subclasses of `Place` (`world/place.ts`), listed in `world/places.ts` and built the first time the camera comes within about 5 km. Their gags are timed in `sim/pranks.ts` and drawn in `actors/pranks.ts` (the bitcoin mine in `actors/mine.ts`; the state budget as a brown cheese at Klækken in `sim/cheese.ts` and `actors/cheese.ts`, mimed on purpose: no speech bubbles or sound words), each on a `Stage` with its own axes (x left, z ahead). The Eggemoen runway and its paint are in the terrain shader (`world/terrain.ts`).
- **Ringerike sykehus** (`world/sykehus.ts`): a `Place` measured in the hospital's own axes, `uv(u, v)` = along the entrance front towards the south-west and into the building. Heights are from the laser scan; the chimney, the legevakt's height and the window layouts are estimated from photos. The car parks are ours to draw (`LOTS`, `BAYS`), and `sykehusClear` keeps automatic trees and cars off them. Its gag, the air ambulance whose wind runs off with a hospital bed, is timed in `sim/sykehus.ts` and drawn in `actors/sykehus.ts` on a stage centred on the helipad; `WAY` is the crew's path to the door (`BAY`), and `tests/sykehus.test.ts` checks that the two agree.
- **Haug kirke** (`world/haugkirke.ts`): a `Place` measured in the church's own axes, `haug(u, v)` = metres east along the south wall and north. `world/haugplan.ts` holds outlines and heights (no drawing, tested in `tests/haug.test.ts`).
  - Outlines are from the map; nave, sacristy and ground from the laser scan. The scan misses the thin spire, so the tower eaves (230 m) and the tip (246.5 m) are worked out from three photos and may be a metre or so off.
  - Nærstadkapellet, north of the nave, is not on the map and stands under a tree in the scan: its size is documented, and its place was worked out from the photo of 2002 and agrees with the one of 2019.
  - Its gag, the weather vane that takes off and the verger who puts it back, is timed in `sim/vane.ts` and drawn in `actors/vane.ts` on a stage outside the tower door. It is told without words on purpose (a test checks that there are no shouts or signs). The moving vane belongs to the scene; `calm` stands in for it when the scene is off.
  - Guesses: the south door of the tower (known from descriptions only), the north side of the tower, and where each headstone stands.
- **The terrace blocks** in Heradsbygda (`world/terraces.ts`): nine along Oppenåsen, the four north of the side road yellow and the five south of it red, and five yellow ones by Fjellveien, one `Place` without a gag (`quiet()`). `world/terraceplan.ts` holds outlines, heights, storeys and entrances (no drawing, tested in `tests/terraces.test.ts`).
  - Outlines are from the map and heights from the laser scan. Storeys, cladding, balconies and entrances in Oppenåsen are after three photos. Most of the roof there is one storey below the top, so `top` is the scan plus 2.7 m.
  - Not in any photo: the blocks by Fjellveien (same type assumed, garages where the map has a lane), and the colour of the two southernmost in Oppenåsen.
- **Thorbjørnrud Hotell** in Jevnaker (`world/thorbjornrud.ts`): the white villa, the hotel's low wings, and the garden with tents, greenhouse, jetty and breakwater, one `Place`. `world/thorbjornrudplan.ts` holds outlines and heights in the hotel's own axes, `at(u, v)` (no drawing, tested in `tests/thorbjornrud.test.ts`).
  - Each wing is a `SHEDS` entry, a plane fitted to the laser scan; `FLATS` are the glazed corridors. Only the stretches of wall that no neighbour hides get windows (`bare`). Photos are in the Commons category "Thorbjørnrud Hotel" and «TH Hotell.jpg».
  - The garden is placed from the aerial photo of 2025 (about a metre off). Not in any photo, so guessed: the bedroom windows towards the east, the south front of the restaurant wing, and the height of the cottage by the harbour. The vineyard is not drawn.
  - Its gag is about «Hver gang vi møtes», which TV 2 records there: an artist sings to three others on a sofa in a round wooden set, they cry until the sofa floats, and somebody pulls the plug. It is timed in `sim/tears.ts` and drawn in `actors/tears.ts` on a stage centred on `SET`, with z ahead towards the lake. Singer and guest change places after every song (`cast`), so it repeats after twelve. Mimed on purpose (a test checks that there are no shouts or signs), and the artists are made up: do not make them look like real participants.
- **Jevnaker rådhus** (`world/radhus.ts`): Jevnaker samfunnshus, Kirkegata 6, where the municipality has its offices, and the fire station built on to it, one `Place` without a gag and without a name on the map. `world/radhusplan.ts` holds outlines and levels in the building's own axes, `radhus(u, v)` = along the front towards the north-east and into the building (no drawing, tested in `tests/radhus.test.ts`).
  - Outlines are from the map and heights from the laser scan. The front (balcony, windows, sign, flagpole, birch) is measured in one photo in Ringerikes Blad, 31 March 2023, by fitting a camera to roof corners in the scan. The room behind the fire station is missing from the map but there in the scan.
  - Not in any photo, so estimated: the back, both ends, the yard, the entrance doors in the shade under the balcony and the doors of the fire station.
- **The grain silo** at Asbjørnsens gate 10 (`world/silo.ts`): the concrete silo with its mill and loading bay, the shop by the street and the three steel silos across the railway, one `Place`, shown in every phase, with no name on the map. `world/siloplan.ts` holds outlines and heights in the silo's own axes, `uv(u, v)` = along the railway and away from the street (no drawing, tested in `tests/silo.test.ts`).
  - Heights are from the laser scan. Windows, sign, stone baskets and gate are measured in one photo from the gate (2020), with the camera worked out from known corners.
  - No photo shows the railway side, the hall to the west or the steel silos up close; what is drawn there is marked `guess`.
  - Its gag, without words: the lever breaks off, grain buries the man under the spout, and a hen eats him free and grows, until she lays an egg to match. Timed in `sim/grain.ts` and drawn in `actors/grain.ts` on a stage below the end of the first conveyor (`SPOT`, `ARMS`); `DOOR` must stay in the wall of the first round silo (`tests/grain.test.ts`).
- **Randsfjord kirke** at Jevnaker (`world/randsfjord.ts`): the church of 1916, its chapel and the churchyard, one `Place` without a gag. `world/randsfjordplan.ts` holds outlines from the map, heights from the laser scan, paths and the fence (no drawing, tested in `tests/randsfjord.test.ts`).
  - Facades are after three photos on Wikimedia Commons. The 1 m scan loses the thin spires, so their tips are worked out from the photos.
  - Not in any photo or scan: the south-west end of the church, the far side of the chapel, the rows of gravestones (no names on them) and most of the fence's line.
- **Vang skole** in Haugsbygd (`world/vang.ts`): a `Place` without a gag, measured in the school's own axes, `uv(u, v)` = metres east from the front of the yellow house and north from its south end. `world/vangplan.ts` holds outlines and roof heights (no drawing, tested in `tests/vang.test.ts`), from the map and the laser scan. The front is after three photos from the municipality; the yard side and the backs are guesses.
  - Haugsbygd Arena (2023) replaced the gym and is missing from both the map and the scan. Its north front, 35 m wide and 8 m high, was measured in a photo; its place is from Sentinel-2 pictures, within about 5 m. The hall behind (31 × 51 m, 1.5 m lower than the front) was measured against the front in the builder's drone photo; its east side is a guess, and the ground around it is from before it was built. It stands over the map outline of the old gym, so the yard wing (`class`, `sunny`) ends at the hall (`ARENA.h0`).
  - The houses use `House` from `blockkit.ts`, which also takes an outline of its own instead of a key in `BLOCKS`.
- **Haugsbygd ungdomsskole** beside the tram stop (`world/ungdomsskole.ts`): a `Place` without a gag, measured in the school's own axes, `su(u, v)` = metres east from the western eave and north from the southern one. `world/ungdomsskoleplan.ts` holds outlines, roofs and floors (no drawing, tested in `tests/ungdomsskole.test.ts`).
  - The map outline is that of the eaves, as the laser scan shows, so the walls stand 0.9 m inside it. Three hipped wings share one roof (highest wins). The ground is a storey higher behind than at the stop.
  - After press photos of the south end, the yard and the side towards the pitch, and a street view of the side towards the stop. Guesses: the bank side to the north, the north end, the west side of the north wing and the doors towards the stop.
- **The old Hønefoss skole**, Hønengata 9, now Frivillighetens hus (`world/gamleskole.ts`): a `Place` without a gag, but the hands of the tower clock follow the time in the model. `world/gamleskoleplan.ts` holds outline, levels, window rows and fence (no drawing, tested in `tests/gamleskole.test.ts`) in the school's own axes, `at(u, v)` = north along Hønengata and in from the street.
  - Outline from the map, heights from the laser scan, facades after photos from 2023 on Wikimedia Commons. The north side, the end of the wing and the heights of the two outbuildings (`SHEDS`) are guesses.
  - The gymnasium of 1971 by the river (`GYM`) is left out: the scan has a grass slope there, although the map and a photo from July 2023 still show it.
- **Helgelandsmoen leir** in Hole (`world/moen.ts`), the army camp from 1868 that is now a business park: one `Place` of 52 houses in every phase, without a name on the map. `world/moenplan.ts` holds outlines, heights and looks (no drawing, tested in `tests/moen.test.ts`), each house in axes of its own, `inFrame(o, d)`.
  - Outlines are from the map, set right after the laser scan, and heights from the scan. Looks are after photos on Wikimedia Commons (categories Helgelandsmoen, Helgelandsmoen kapell and Regimentsveien, Hole). `guess` marks the houses no photo shows, among them most halls in the south and east. That `TENTS` is the listed tent store is also a guess, made from its size, as are the asphalt in `PAVED` and the exact place of the flagpole.
  - The gag is a camouflage drill on the lawn by General Hotell (`LAWN`), without words: the recruits are bushes with legs, and the one bush that will not fall in is a bush. It is timed in `sim/bushes.ts` and drawn in `actors/bushes.ts`.
- **Hvalsmoen leir** (`world/hval.ts`): a `Place` with the lower camp (barracks K–V in Leirgata, the magazines, the chapel, the halls and the riding hall), the school and the upper camp. `world/hvalplan.ts` holds outlines, heights, looks, containers, huts and asphalt (no drawing, tested in `tests/hval.test.ts`).
  - Outlines from the map, heights from the laser scan, facades after 66 photos from April 2020 on Wikimedia Commons ("Hvalsmoen leir 2020"). Where a wing in the map looked uneven in the scan it was trees, so check the scan before adding one.
  - Not in any photo: everything marked `guess`, the colours of the containers and the number of some magazines. `PAVED` is drawn by eye through the places the photos were taken from.
  - Its gag is wordless: army engineers lay a bridge over a puddle, let go and salute while the general crosses with dry boots, and a child in rubber boots runs straight through it. Timed in `sim/puddle.ts`, drawn in `actors/puddle.ts` on a stage at `YARD`, between the chapel and the red hall. `ROOM` is the space it needs, and water and people follow the ground, which slopes there; the bridge rests on one straight line (`rest`).
- **Norsk Samferdselshistorisk Senter** (`world/samferdsel.ts`): the old goods shed at Hønefoss station, a `Place` with the veteran train El 11 2085 and the gantry crane. `world/samferdselplan.ts` holds outlines, roof profiles, decks, siding and fence (no drawing, tested in `tests/samferdsel.test.ts`) in the shed's own axes, `at(u, v)` = along it towards the east and across it towards the tracks.
  - Heights are from the laser scan, the east end and the side towards the tracks from two photos on Wikimedia Commons, and the front under the deep roof (`DEEP`) from two photos on nshs.no. Of the south side only the first ten metres of that front and its east end are in a photo; the rest, and the goods on the long deck, are guesses.
  - The train stands by the gate, as in the photo from 2022. With Ringeriksbanen the drive to the car park crosses there, so `station(on)` (from `stationFrame`, passed on by `Places`) shows it further in and hides the fence.
  - The yard is paved here (`PAVED`), and `nshsPaved` in `load/jobs.ts` leaves out the map's service road, which would hide the wheels of the gag.
  - Its gag, a man mending a red Beetle that swallows him with the bonnet, is timed in `sim/beetle.ts` and drawn in `actors/beetle.ts`. It is wordless, like all new gags.
- **The dog walkers at Jevnaker** (`world/jevnaker.ts`): a `Place` with no building, a couple who walk seven pinschers round the park by the stop, in every phase, from 06 to 23. `sim/dogs.ts` holds the walk, the breaks and each dog's place, coat and lead (tested in `tests/dogs.test.ts`), and `actors/dogs.ts` draws them. The scene has no words.
- **The Gjermundbu helmet** (`world/hjelm.ts`): Thomas Klevjer's proposed 16 m steel helmet on Tanberghøgda, shown from phase 1. Position and size are estimated from his photo montage. `forge()` builds it as curved plates laid over one shape; Trees it replaces, and those that hide it from the streets (`sightline`), are in `treesToday`. Its gag, a crane lorry that puts horns on it, is timed in `sim/horns.ts` and drawn in `actors/horns.ts` on a stage centred on the helmet; `ROUTE` is the lorry's round trip through the woods.
- **The city centre blocks** (from Kongens gate to Telegrafalleen and, north of Askveien, the railway; from Bloms gate to the river): every building there has its own model, today's town in every phase. `tests/blocks.test.ts` fails if a generic one turns up inside the boundaries.
  - `world/blockplan.ts` holds the outlines by OSM id (a letter after the id where the scan shows separate roofs) and the address of each. It is worked out from `buildings.json` and straightened; `party` lists walls against a neighbour. The ids are added to `HERO` by themselves.
  - `world/blockkit.ts` is the toolkit: `House.raise` puts painted walls and roof wings (`gable`, `hip`, `mansard`, `flat`, `shed`) on an outline, with dormers, signs, awnings and balconies on wall `i`. Where wings overlap the highest roof wins, and `steps` closes the wall between two heights. The wings must cover the whole outline; the test looks for holes.
  - The houses are in `blocksTorv`, `blocksStabells`, `blocksStang` and `blocksVest`. Roof heights are from the laser scan, facades from photos on Wikimedia Commons (categories by street, photos named by address). What no photo or scan shows is marked `guess`.
  - Cirohjørnet, Storgata 8, is missing from the map data. Its outline and heights are from the laser scan (`storgata8a`–`e`) and it shows in every phase; the yard side is a guess. `blocksClear` keeps trees and cars off it, and `besideCiro` in `sim/network.ts` leads the map's footpaths round it.
  - The tram tracks curve round it with a radius of 18 m on the inside (`pipeline/ciro.py`, used by `routes.py`). `network.json` and the track stretches in `meta.json` were changed directly, without a full pipeline run, so a rebuild may give slightly different numbers. `tests/blocks.test.ts` checks clearance, radius and track height.
  - Ringerike videregående skole: `world/school.ts` draws the black building of 2020 and the raised square, `world/oldschool.ts` the older wings round the yard and the green glass hall in it (outline `1041637853` in `blockplan.ts`). `SCHOOL_PLAN` has the outlines. The south sides of the glass hall and of the south wing, and the link between the middle and south wings, are guesses. `tests/school.test.ts` fails if a free side is left without a painted wall.
    - Its gag, the russ who hoist the headteacher's moped up on the turret, is timed in `sim/russ.ts`, drawn in `actors/russ.ts` and put up by `world/schoolyard.ts`. It is pure mime: no speech bubbles, signs or sound words. Its axes are those of `oldschool.ts`, not of `school.ts`, so `BENCHES`, `RACKS` and the steps are converted; `tests/russ.test.ts` checks that nobody walks through them.
  - `digGarages` lowers the coarse ground in front of the garages at Telegrafalleen 2.
- **Alles kulturhus and Brutorget** (`world/alles.ts`, `world/brutorget.ts`): measured from the drawings of plan 488 (elevations, sections with levels, illustration plan), in `(u, v)` = metres north along Hønefoss bru and east from the house wall, `alles(u, v)`.
  - `Alles` builds into three kits: the glass wing always, the house of 2023 in phase 0, and the adopted project (white walls, golden Byscenen, screen wall, the deck of Sentrumspassasjen) from phase 1. The screen wall ends 2.9 m before the drawings do, to clear the trams (`BEND`).
  - The screen on the screen wall shows made-up advertisements that take turns, from phase 1. `sim/ads.ts` holds the order and timing, `world/adscreen.ts` draws them on one canvas (`DRAW`, one function per ad, 1320 × 730). They move only when the camera is near and the visitor has not asked for less motion. None may be for a real company, and today's banner (phase 0) is the real one.
  - Brutorget is built and shows in every phase. `digPassage` and `digPodium` cut the scanned ground where it has a slope instead of a wall (`Patch.dig`).
  - `tests/alles.test.ts` checks the outlines against the map, trams and cycle tracks.
- **The proposal for Tippen** (Kristine Petlund, Ringerikes Blad 14 August 2026): shown from phase 1 with its own checkbox, which is **off by default** (`tippen` in localStorage). `sim/tippen.ts` holds the outlines, canal, street and quay, traced from her isometric drawing, and `world/tippen.ts` draws them; it is fetched and built the first time it is shown (`raiseTippen` in `main.ts`).
  - `showTippen` in `main.ts` does the switching: today's Tippen (the `lot` kit in `Centre`), its trees (`treesTippen`, code 3) and parked cars (group `t`), and `uTippen` in `world/cut.ts`, which leaves out the ground in the canal and quay and the roads on the site.
  - The question mark over it (`ask` in `main.ts`) opens a window with the proposal, the two articles, the history of Tippen and the five illustrations (`ui/tippen.ts`, pictures in `public/tippen/`). Facts there have sources in the text; the articles are only readable by subscribers beyond their openings.
  - `student-bridge` hides part of Hønefoss bru in the opening picture, so when it is on the tram is further on (`TIPPEN_LATER`) and the view is turned (`TIPPEN_TURN`). `tests/opening.test.ts` checks the line of sight past the houses; `tests/tippen.test.ts` checks clearances.
- **Søndre torv** (`sim/torget.ts`, `world/torv.ts`): traced from the municipality's sketch in Ringerikes Blad, 25 December 2026. `px(x, y)` turns pixels in the sketch into metres; it was fitted to the house outlines. Grey things in the sketch are there today and go in the common kit; brown ones are new and go in `planned` (from phase 1, whatever the checkbox for the city plan says): the pavilion, Byterrassen with its lights, and tables. The pavilion's place and width are from the sketch; its height and details are ours, after AI-made illustrations, and the final design may differ.
  - `digSteps` cuts the scan down where the steps from the terrace are, in `groundOf`. Steps that lie under the street are simply hidden by the paving.
  - `tests/torget.test.ts` checks levels and clearances. When you change the square, take new pictures for its window (`so-modell`, `so-plan`, `so-kveld`). The newspaper's own pictures are not used.
- **Nordre torv** (`world/nordretorv.ts`): the houses round the square, along Hammerbrogate 1–9 and at the start of Strandgata and Torvgata, after photos on Wikimedia Commons from 2012 to 2025. `world/nordretorvplan.ts` holds outlines, heights from the laser scan and the map ids they replace (no drawing, tested in `tests/nordretorv.test.ts`).
  - The map data lacks three houses that are there in the scan and in photos: Nordre torv 2 (Kooperativen), Strandgata 1 and Strandgata 2 (`traced`). Anything laid out from the map alone may run through them.
  - The northbound track in Strandgata passes up to 3.5 m south of the street's centreline, to clear Strandgata 2 and its overhanging tower (`aside` in `pipeline/routes.py`). The data in `public/data/network.json` was moved directly, without a full pipeline run, so a rebuild may give slightly different numbers.
  - Not in any photo, so estimated: the backs, the yard side of Norsia, the front of Torvgata 4 and the north bar of Hammerbrogate 9A. The small outbuildings behind are still generic.
  - Colours are painted lighter and greyer than in the photos, because the light and the tone curve deepen them.
- **The stop at Haugsbygd ungdomsskole** is beside the road, between Fløytingen and the school, so that a tram at the stop is clear of the traffic. `pipeline/haug.py` holds the line, which leaves Hvalsveien in the junction with Harehaugveien and becomes one track, and the path that moves in behind the platform; `sim/haug.ts` has the same path for the drawing.
  - Today's path there shows until phase 3 (`roads.path`), the new one from phase 3.
  - `network.json` and the track stretches in `meta.json` were changed directly, without a full pipeline run. The ground was not levelled, so the track follows it as drawn; a rebuild levels it and may give slightly different numbers. `tests/haugstop.test.ts` checks clearances to the road, the school and the path.
- **Question marks over the plans:** one for each bridge in the plan, but only the long one at Petersøya, one over our Dutch roundabout (`rundkjoring`), whose window says it is not in the plans, and eight over places: the new E16 junction (`e16`, over the map name Styggedalskrysset; both show with Ringeriksbanen, whatever the checkbox for the city plan says), Søndre torv (not part of the city plan, so it does not follow the checkbox), the cycle route in Kongens gate, the station square, the housing at Eikli, Elvelangs, the shared street in Norderhovsgata and the square at Nordre torg. `PLAN_ASKS` in `ui/asks.ts` says which and when they show (tested: never in phase 0), `planAsks` in `main.ts` puts each one just above the name on the map.
  - The windows are in `ui/bridges.ts` and `ui/places.ts` (joined in `planInfo`), fetched when the first one is opened, with pictures in `public/bruer/`. `ui/sources.ts` has the documents, picture sizes and photo credits, and `ui/info.ts` the building blocks shared with Tippen. Both languages must have the same pictures and links (`tests/bridges.test.ts`).
  - Quotes from the plans are word for word, with the printed page number. Check a changed quote against the document itself; the test cannot. The city plan is from 2019, so look for newer sources before writing that something is not built.
  - The marks are small and quiet on purpose. `askFade` in `ui/asks.ts` fades them with the distance from the camera. Each sits 38 px above its name; closer, and it hides the name.
  - The checkbox «Lær mer-bobler» (`asks` in localStorage, **off by default**, not shown in phase 0) shows them all, the one over Tippen included. Until it is ticked none show.
  - A new mark must not cover the tram in the opening picture.
- **Byplan 431:** cycle tracks, river paths, bridges, squares and the bus street from the city plan.
  - S1 north of Nordre Torg, along Hønengata to Gummikrysset, is our own extension. It passes under the railway bridge, so there is no rail crossing there. Part kinds: `t` track, `x` tram crossing (cyclists wait for trams), `s` side street.
  - `sim/byplanData.ts` holds the traced lines, `sim/byplan.ts` the heights, the bridges (`SPANS`) and the cyclists.
  - `world/byplan.ts` draws it and `actors/cyclists.ts` draws the people on bikes.
  - Shown from phase 1 with its own checkbox. Buildings in `CLEARED` are hidden while it is on.
  - The bridges to Petersøya follow SAAHA's winning proposal «Å veve sammen», not the straight line of the city plan. `sim/weave.ts` holds the curve, levels and the two squares (Petersplassen and the one by Ole Thorkelsens vei), traced from their site plan after fitting it to our house outlines; `world/weave.ts` draws the railings, the bank and the squares. The bird tower is not included. When you change the bridges, take new pictures for their window (`pe-modell`, `pe-petersplassen`, `pe-torg`).
  - Eiklibrua (B4) is one bridge for trams and people, from phase 2 and independent of the checkbox. The track and the loop in Schjongslunden come from `EIKLI` in `pipeline/routes.py`, `sim/eikli.ts` holds the deck's cross-section and the paths, `world/tramway.ts` draws the deck and `world/eikli.ts` the path, railings and square. The deck axes in `routes.py` (`EK`) and `sim/eikli.ts` (`at`) must agree. The old school and a house (`EIKLI_CLEARED`) are hidden from phase 2.
  - Elvelangs between Petersøya and Schjongslunden is in the city plan but opened in autumn 2022, so it comes from the map data and is not in `WALKS`.
  - Nordre tangent (B6) continues from its bridge into a tunnel to Hønengata: `sim/tangent.ts` (line, depth, mouths) and `world/tangent.ts`. The terrain is not cut, since it is shared with phase 0; earth is laid over the mouths instead.
  - `sim/eikliSite.ts` and `world/eikliSite.ts` hold the housing, courtyard and trees on the Eikli side, plus the school's north wing, which stays. They come with the bridge.
  - The roundabout by Kvernbergsund bru (our own proposal) is rebuilt the Dutch way: `sim/roundabout.ts` holds the middle, radii, lanes, the one-way cycle track (`HALVES`, part of `plan.cycle`) and the cars' lines (`CARS`), and `world/roundabout.ts` draws it, with a pool and an artwork in the middle: an elk after Skule Waksvik's «Elgen» on Søndre torv (`world/elk.ts`). It follows the checkbox. While it shows, `hole` in `world/roads.ts` cuts today's roads and tram paving out inside it, `Tramway.swapped` masts are hidden, and `Traffic.rebuild` sends the cars around the new ring. The tram tracks are not moved: the island is placed around them. `tests/roundabout.test.ts` checks all this.
  - Nothing from the plan may show in phase 0 ("I dag"). Trees and parked cars the plan removes must be hidden by phase, not left out: see `treesToday` and `treesEikli` in `main.ts` and `first`/`second` in `Parked`. A tree code of 2 or more in `trees.bin` means today only.
  - `tests/byplan.test.ts` checks clearance to trams, buildings and water; run it after moving a line.
- **Phases:**
  - `Centre` has a `kit` shown in every phase, an `existing` kit shown only in phase 0 (today) and a `planned` kit shown from phase 1.
  - Planned developments (Øya, Lloyds) live in `world/developments.ts`. They are built into `planned`.
  - The Lloyds checkbox swaps two kits in `Centre`: `lloydsNew` and `lloydsNow` (the north wing, the rear of the factory and today's planting). `world/lloydsSquares.ts` draws the two squares in `lloydsNew` after Snøhetta's 2019 study: Tømmertorget between the gables and the street, and Pipeplassen round the chimney, with the green wall and the stair. `tests/lloydsSquares.test.ts` checks heights and clearances.
  - `PHASE_PATHS` in `tramway.ts` decides which tram paths exist in each phase.
- **Loading (`load/`)** must never hold up the page:
  - `jobs.ts` is the heavy work without any DOM: warming up the sim (`trams`), the terrain and roads (`ground`), and houses, trees and parked cars (`town`). It runs in three copies of `worker.ts`, or on the page in small pieces if workers are missing. Classes such as `Roads`, `Terrain`, `Trees`, `Parked` and `Buildings` only put up what the jobs return (`pack.ts`). `clear.ts` decides where trees and parked cars may not stand.
  - `sim/parcel.ts` moves a running `Sim` from the worker to the page. Its state must stay plain data; anything the page has its own copy of goes in `OWN`.
  - On the page, `await breathe()` (`crew.ts`) goes between two pieces of work. Long builders (`Centre`, `Tramway`, `Byplan`) are generators run with `steps()`: `yield` between buildings.
  - `warm.ts` compiles shaders and sends pictures and shapes to the graphics card behind the loading screen (`warmUp`), and the rest a little per frame afterwards (`trickle`). Load pictures with `picture()`, which unpacks them in the background.
  - `world/atlas.ts`: painted walls (`K.wall`) are packed onto shared pages. The drawing function runs later, from a queue (`paint(ms)`), so it must not depend on variables that change after the call. A kit built after loading is built while the queue is being painted; walls whose turn comes before `finish()` wait for their page (`ask`). The canvas is emptied once it is uploaded; `repaint` draws it again if the graphics context is lost.
  - Only walls in the opening picture are painted behind the loading screen. The rest, and kits hidden at the start, go on pages of their own (`opening()` in `atlas.ts`) that `behind()` paints a few milliseconds per frame afterwards, what is in view first and then the nearest. Until then they look like plain plaster. So the camera, the phase and the Lloyds and Tippen switches must be set before `Centre.build`. Each wall has its own random numbers, so its look does not depend on when it is painted.
  - `lean.ts`: phones and tablets reload a page that uses too much memory, so `lean` (also `?lean` on a computer) keeps the town small there: about 0.7 GB instead of 1.4 and growing. Measured in Chromium, not on a phone.
    - Terrain tiles close up are made around the camera (`tileSheet`) and removed again, facade pages have half the size, and `slim(group)` lets go of the page's copy of shapes once they are uploaded. Call `slim` on new static groups before they are first drawn. A slimmed attribute has `array === null`: anything read later (ray casting, bending) must be in `keep` or left out.
    - If the graphics context is lost, a lean page reloads itself and returns to the same place; others repaint.
    - On every device pictures are closed after upload (`picture`/`drop`/`refetch`), ground tiles far away are dropped, and `Mesher.geometry()`/`Foliage.geometry()` empty their lists, so they are called once.
  - `tests/load.test.ts` runs the jobs and checks that a sim from the worker goes on exactly like one made on the page.
- **`actors/`** draws trams, trains, people and traffic from the sim state.
  - `sound.ts` is the synthesised tram sound. `music.ts` plays tracks from OpenMSX (OpenTTD's free music set), always paused when the page opens (only the volume and shuffle are remembered, `musicVolume` and `musicShuffle` in localStorage): it must never start before the visitor presses play. Nothing is fetched before the player is used. `level.on` means playing. `seek` fetches the whole file if the server cannot send parts of it.
  - `ui/mixer.ts` is the sound button and its pulldown, with a slider for the town and one for the music (`Level` in `actors/volume.ts`), and the music player: timeline, shuffle (`Order` in `actors/music.ts`, off by default, `musicShuffle` in localStorage), previous, play/pause, next and the list of tracks. Mouse: hovering opens it, and a click switches between silence and only the town, never music (`quick`). Touch: a tap opens it, and all changes are made there.
  - The music is GPL v2: the MIDI sources, licence and credits in `public/music/` must be published with the MP3s. `pipeline/music.sh` renders them. A new track needs its MIDI file in `public/music/src/`, a line in `TRACKS` (with its length), `public/music/README.txt` and, if the composer is new, the about text (`tests/music.test.ts` checks).
- **`ui/`, `camera.ts`, `main.ts`:**
  - `ui/` holds the map, texts, the trip planner and the frequency page.
  - `ui/moves.ts` is the box at the bottom that shows how to move, turn and zoom with a mouse. It stays until closed (`moves` in localStorage) and must keep to the gap between the map and the time panel, clear of the bridge. Update it when the controls in `camera.ts` change.
  - `camera.ts` is the camera rig.
  - `ui/touch.ts` and the `touch-action`/`user-select` rules in `style.css` keep fingers from selecting text or zooming the page over the map and panels. Windows (`.veil`) and subpages (`.fq`) still allow both.
  - `main.ts` runs the frame loop and wiring, and exposes `window.app` (`G`, `rig`, `V`, `sim`, `setPhase`, `setTime`, …) for debugging in the browser.

## Useful URL parameters

| Parameter | Effect |
|---|---|
| `?fase=0..3` | Phase |
| `?t=7.5` | Time of day in hours |
| `?lean` | Uses the phone's memory-saving mode on a computer |
| `?fixed` | Disables automatic quality scaling; use it for consistent screenshots |
| `#frekvens` | Opens the frequency subpage |

## Checking visual changes

- Visual work is checked in the browser against reference images. `reference/` holds the network map and the tram illustration; `design-qa.md` is an earlier QA note.
- A repeatable view:
  - `app.rig.to(app.V(x, app.G.h(x, -n) + 3, -n), dist, pitch, yaw, .1)` sets an orbit view.
  - `app.rig.pose(app.V(e, y, -n), bearing, down, roll, hfov, ground)` sets an eye-level view. All its angles, `hfov` included, are in radians.
  - Hide `#ui` before taking screenshots.
