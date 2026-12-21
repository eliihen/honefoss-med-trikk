# Gledeshuset design QA

## Evidence

- Source truth: `/var/folders/f0/1_wdtb7n543bgwfpt3np8k100000gn/T/codex-clipboard-56ccb23f-5f21-48e1-925e-971362bdf061.png` (1400 × 790)
- Browser capture: `gledeshuset-implementation.png` (1191 × 799 CSS pixels, device scale factor 1)
- State: desktop river view, Phase 3, daytime, free camera facing the bridgehead
- Browser console: no warnings or errors

## Comparison

### Full view

The rebuilt riverfront follows the reference sequence and relative placement: the pale historic restaurant sits beside the bridge, Gledeshuset occupies the long central footprint, and the red-brick building continues the row to the east. The timber auditorium is visually dominant above a dark glazed foyer, with the bridge and riverbank providing the same orientation cues as the source.

### Focused landmark details

- Warm horizontal timber cladding wraps the cantilevered auditorium.
- A long, dark front ribbon window and irregular punched side windows match the reference character.
- The lower volume is a tall glazed foyer with mullions, balcony, entry, and a small `G` mark.
- The auditorium side tapers toward the rear stage tower and pale service core.
- The external steel stair and riverside stone terrace are represented.
- The western neighbor has three arched brick-floor windows, a cream upper story, and a dark hipped roof.
- The eastern neighbor has red brick, pale structural bands, two window rows, and a dark hipped roof.

## Required surfaces

- Fonts: not applicable to the building geometry; existing application typography is unchanged.
- Spacing/layout: all three custom models use their distinct OSM footprints. No generic building remains beneath them.
- Colors/materials: honey timber, dark steel/glass, pale plaster, red brick, stone, and dark roof tiles are consistent with the source.
- Image quality/assets: procedural materials render cleanly with no missing assets or texture artifacts.
- Copy: existing UI copy is unchanged; the only new building copy is the subtle `G` entrance mark.

## Iteration history

1. Initial pass incorrectly placed Gledeshuset on the western historic-building footprint (P1).
2. Corrected the landmark to footprint `1041658692`, restored and modeled the western building on `706934048`, and modeled the eastern red-brick building on `706934041`.
3. Post-fix browser capture confirms all three structures are distinct, correctly ordered, and free of visible overlap errors.

## Interaction and regression checks

- Orbit, pan, and zoom were exercised around the landmark.
- The normal application opening camera was restored after visual QA.
- `npm run build`: passed.
- `npm test`: 7 files and 15 tests passed.
- `git diff --check`: passed.

## Final result

Passed.
