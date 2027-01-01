# Contributing

Trikk i Hønefoss is a 1:1 model of a real town, and much of it was built by prompting [Claude Code](https://code.claude.com/docs/en/quickstart). This guide shows how to model a building the same way and send it as a pull request. You do not need to know Three.js, but you do need to look closely at the result: Claude is good at measuring and drawing, and you are the one who can tell whether it looks like Hønefoss.

> [!IMPORTANT]
> **Only landmarks and major future developments are accepted.** A new building must be one that people in Hønefoss would recognise as a landmark, or part of a major planned development in the city. Pull requests with ordinary houses will be turned down, however well they are made. This is for performance: every hand-made model makes the page slower to open and heavier to run, especially on phones.
>
> If you are not sure whether a building qualifies, [open an issue](https://github.com/eliihen/honefoss-med-trikk/issues) and ask before you start.

The short version:

1. Pick one landmark or major future development.
2. Have Claude collect photos and laser scan heights **before** it draws anything.
3. Compare the model with the photos in the browser, and correct it.
4. Send a pull request with pictures, sources and a list of what was guessed.

Technical details are in [`CLAUDE.md`](CLAUDE.md), which Claude Code reads by itself. Changes other than buildings are welcome too; [setup](#set-up), [checks](#check-the-result) and [pull requests](#send-the-pull-request) apply to them as well.

## Set up

You need Git, Node 22 and Claude Code. Fork the repository on GitHub, then:

```bash
git clone https://github.com/<your-username>/honefoss-med-trikk.git
cd honefoss-med-trikk
npm ci
git switch -c model-my-building      # a branch named after the building
npm run dev                       # prints a local address to open in the browser
```

Start `claude` in a second terminal in the same folder. The map data is already in the repository, so you do not need the Python pipeline to model a building. Claude may want a small Python environment for reading the laser scan; `pipeline/requirements.txt` lists the packages.

If you use [Claude Code in the cloud](https://code.claude.com/docs/en/claude-code-on-the-web) instead, allow these hosts in the environment's network settings: `wcs.geonorge.no`, `commons.wikimedia.org`, `upload.wikimedia.org` and `thumb.wikimedia.org`.

## Pick a building

- **Choose a landmark or a major future development.** Nothing else is accepted, for performance reasons. The detailed blocks of ordinary houses already in the city centre are not a precedent for more.
- **Check that it is still generic.** Generic buildings have plain walls and simple roofs. A building with a model of its own has its OpenStreetMap id in `HERO` in `src/world/centre.ts`, directly or through one of the lists there.
- **Name it exactly.** Give the street address and, if you can, the OpenStreetMap id. Click the building with the query tool on [openstreetmap.org](https://www.openstreetmap.org/#map=17/60.1680/10.2570); the id is the number in the address `/way/<id>`.
- **Keep it small.** One building is easy to review. Look through the [open pull requests](https://github.com/eliihen/honefoss-med-trikk/pulls) first, and open an issue before you start on a planned development or anything that moves a tram track.

## Prompt Claude

Start with research only. If Claude draws first, it tends to fill the gaps with a plausible house instead of the real one.

### 1. Research

```text
I want to model <address> in Hønefoss (OpenStreetMap id <id>) by hand.
Do the research first and do not write any code yet.

1. Find out whether it is generic today, and how similar buildings nearby are
   modelled in this repository.
2. Find reference photos, starting with Wikimedia Commons. Look at each one,
   and tell me its year, which side it shows, and the link.
3. Download Kartverket's laser scan for the site, both the surface (DOM) and
   the terrain (DTM) at 1 m. Measure the ground, eaves, ridge and roof shape.
4. Compare the map outline with the scan. Say if a part of the building, or a
   neighbour, is missing from the map.
5. Check the distance to tram tracks, cycle tracks and neighbouring houses.

Finish with a table of the measurements, a description of each facade (storeys,
windows, materials, colours, signs), and a list of what no source shows.
```

Read the answer before going on. Do you recognise the building? Are the photos of the right one, and recent? This is the cheapest moment to correct a mistake.

If you have your own photos, give them to Claude. Photos of the back and the yard side help most, because they are the hardest to find.

### 2. Model

```text
Model it from those measurements and photos.

- Use the existing toolkits (blockkit.ts for houses with ordinary walls and
  roofs, kit.ts for the rest) and follow how the neighbouring buildings are done.
- Take heights from the laser scan, not from the photos or from what is usual.
- Mark everything that no photo or scan shows with "guess" in the code.
- Add the id to the right list so that the generic building disappears, and keep
  automatic trees and parked cars out of it.
- Add or extend a test for the outline, the heights and the room for trams.
```

### 3. Compare and correct

```text
Open the site in a browser and take screenshots of the building from the same
places as the reference photos. Put each one beside its photo, list the
differences, and fix them. Repeat until only small ones are left. Then look at
it from above, from behind, and at night.
```

Then look for yourself, and be specific: "the ridge is too high compared with number 12" or "the ground floor windows are taller and there are five, not four" works far better than "make it more realistic".

## Reference photos

- **[Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:H%C3%B8nefoss) is the best source so far.** It is sorted by street, for example [Storgata](https://commons.wikimedia.org/wiki/Category:Storgata,_H%C3%B8nefoss) and [Stabells gate](https://commons.wikimedia.org/wiki/Category:Stabells_gate), and many photos are named by address. See also [Streets in Hønefoss](https://commons.wikimedia.org/wiki/Category:Streets_in_H%C3%B8nefoss) and [Buildings in Hønefoss](https://commons.wikimedia.org/wiki/Category:Buildings_in_H%C3%B8nefoss).
- **Get several sides and several years.** Shops, colours and signs change. Model the newest state you can document, and say which year it is.
- **Download slowly.** Commons limits how fast you can fetch. Ask Claude for 960 px versions, one at a time, with a pause if it is refused.
- **Photos are for looking at, not for copying in.** Facades are drawn in code. Do not commit a photo unless its licence allows it and the photographer and licence are credited, and do not commit pictures from newspapers, Google Street View or estate agents.
- **For planned buildings,** use the drawings in the zoning plan or the architect's material, and link to the document.
- **Colours** look deeper in the model than in a photo because of the light, so they usually have to be painted a little lighter and greyer.

## Heights from the laser scan

Kartverket publishes the scan openly, without a key. There are two layers: **DOM** is the surface with roofs and trees, and **DTM** is the bare ground. Claude can fetch a small square around the building directly:

```text
https://wcs.geonorge.no/skwms1/wcs.hoyde-dom-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=NHM_DOM_25832&CRS=EPSG:25832&BBOX=<E0>,<N0>,<E1>,<N1>&WIDTH=<metres>&HEIGHT=<metres>&FORMAT=GeoTIFF
```

For the ground, replace `dom` with `dtm` and `DOM` with `DTM`. `BBOX` is in EPSG:25832. Model coordinates are metres east and north of E 569786, N 6670830, so add those two numbers to a model position. `pipeline/common.py` converts from latitude and longitude.

What to watch for:

- **Do not take the single highest value as the ridge.** It may be a chimney, an aerial or a tree. Look at cross-sections of the roof, and ask for a height map as a picture if the shape is unclear.
- **The values are metres above sea level,** and the models use the same. The height of the house is DOM minus DTM.
- **Edges are blurred.** At 1 m, points along a wall are a mix of roof and ground. Measure eaves a metre or so inside the outline and follow the slope out.
- **Trees hide small houses, and new buildings may be missing.** If so, estimate from photos by counting storeys or comparing with a measured neighbour, and mark the height as a guess.
- **The map can be wrong.** Three whole houses at Nordre torv were in the scan and in photos but not in the map data. Heights in `buildings.json` are simplified, one eave and one ridge for each building, so they are a check and not a replacement for the scan.

## Rules for the model

- **There must always be a tram on Hønefoss bru in the opening picture.** Nothing may hide it. See the first section of [`CLAUDE.md`](CLAUDE.md), and never loosen its test.
- **"I dag" shows the town as it is.** Nothing that is only planned may appear there.
- **Real buildings are not moved or shrunk to make room for the plan.** If a house collides with a tram or cycle track, say so in an issue or in the pull request, so that it can be decided what gives way.
- **Guess openly.** An honest guess for a back yard is fine. A hidden one is not.
- **Follow the way things are done here:** outlines in a file without drawing code so they can be tested, coordinates counterclockwise, and UI text in both Norwegian Bokmål and English. `CLAUDE.md` explains the coordinate systems, which are the most common source of mistakes.
- **Keep the page quick to open.** Buildings well outside the centre should be a `Place` in `src/world/places.ts`, which is built only when the camera comes near.

## Check the result

Look at the building in the browser:

- from street level, from above, from behind and at night, with no holes, floating walls or buried doors
- in "I dag" and in the phases with trams (`?fase=0` to `?fase=4` in the address)
- with no trees or parked cars inside it
- **and look at the opening picture**, with the tram on the bridge

Then run the checks, or ask Claude to:

```bash
npx vitest run tests/opening.test.ts      # one file, while you work
npm test -- --testTimeout 60000           # everything, once at the end
npm run build                             # type check and build
```

GitHub runs the type check and all the tests on every pull request, and it cannot be merged until they pass.

The full test run is slow, because it simulates hours of traffic. Without the longer time limit, a few tests in `byplan` and `football` can time out on a slower computer. If a test fails for another reason, fix the cause; do not skip the test or change its limits.

## Send the pull request

Commit, push to your fork and open a pull request against `main`. You can ask Claude:

```text
Go through the whole change as a critical reviewer and fix what you find. Then
commit it, push the branch to my fork and open a pull request against main in
eliihen/honefoss-med-trikk. Follow "Send the pull request" in CONTRIBUTING.md.
```

Claude needs the [GitHub CLI](https://cli.github.com/) signed in (`gh auth login`) to open it. Otherwise, push the branch and use the button GitHub shows you.

Write the description so that someone who has not followed your work can judge it:

```markdown
What is modelled, where, and why it is a landmark or a major future development.

## Before and after
Pictures from the same spot. Add ?fixed to the address for even quality.

## Sources
Links to the photos, with years. Heights from Kartverket's laser scan (1 m).

## Guesses
What no photo or scan shows, and what you assumed.

## Checks
What you ran and looked at, the opening picture included, and what you did not test.
```

- **Pictures matter most.** Pull requests from forks do not get a preview address, so the pictures are what the reviewer sees first. Drag them into the description on GitHub instead of committing them.
- **Read the description before it goes out,** and check that it is true. Remove claims about checks that were not made.
- **Keep unrelated changes out,** also tidying Claude did along the way. Do not commit downloaded photos, scan files or a rebuilt `public/data` unless the change needs it.
- **Update `CLAUDE.md`** if you added a file or a rule that the next person needs to know about.
- **After you send it,** answer review comments by pushing to the same branch. If `main` has moved on, merge it into your branch and run the checks again. `HERO` and `heroClear` in `src/world/centre.ts` are the usual places for conflicts; keep both sides.

Merging to `main` publishes the site straight away, so the maintainer does the merging.

Map data is © OpenStreetMap contributors (ODbL), and the height data is © Kartverket. Only send material you have the right to share.
