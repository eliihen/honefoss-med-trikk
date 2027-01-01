# Trikk i Hønefoss

Hønefoss i 3D, i målestokk 1:1, med byen i dag og med det foreslåtte trikkenettet i fire faser.

## Kjøre

    npm install
    npm run dev        # utviklingsserver
    npm run build      # ferdig side i dist/, kan ligge på en hvilken som helst statisk webtjener
    npm test           # rutetider, trafikksikkerhet, reisende, klaring mot hus og terreng

Kartdataene ligger ferdig i `public/data`, så siden trenger ingen nøkler eller tjenester utenfra.

## Bidra

Vil du modellere et landemerke eller en stor framtidig utbygging, eller rette en feil? Av hensyn til ytelsen tar vi ikke imot modeller av andre bygninger. [CONTRIBUTING.md](CONTRIBUTING.md) (på engelsk) viser hvordan du bruker Claude med referansebilder og laserskanning, og hvordan du sender en pull request.

## Oppbygging

- `src/sim` – trikker, tog, holdeplasser og reisende. Vet ingenting om tegning. `timetable.ts` lager rutetidene av frekvensene, `rail.ts` er toget til Oslo, `commute.ts` og `walk.ts` finner reiser fra dør til dør.
- `src/world` – terreng, vann, hus, veier, skinner, trær og himmel.
- `src/actors` – trikkene, menneskene og bilene slik de tegnes.
- `src/sim/byplan.ts`, `src/world/byplan.ts` – sykkelveier, bruer, elvepromenader og torg fra Byplan 431. Kan slås av og på under «Tid og valg».
- `src/sim/eikli.ts`, `src/world/eikli.ts` – Eiklibrua, felles for trikk, gående og syklende (fra fase 2), og veiene fra holdeplassen i Schjongslunden.
- `src/sim/tangent.ts`, `src/world/tangent.ts` – tunnelen på Nordre tangent (B6), fra brua over Begna til Hønengata.
- `src/sim/weave.ts`, `src/world/weave.ts` – bruene til Petersøya og de to plassene, tegnet etter SAAHAs vinnerforslag «Å veve sammen».
- `src/sim/torget.ts`, `src/world/torv.ts` – Søndre torv etter kommunens skisse, med paviljongen og møblene som er planlagt til byjubileet i 2027 (fra fase 1)
- `src/ui/asks.ts`, `src/ui/bridges.ts`, `src/ui/places.ts`, `src/ui/sources.ts` – spørsmålstegnene over bruene, den nederlandske rundkjøringen, sykkelveien, stasjonen, Eikli, Elvelangs, gatetunet, Nordre torg og Søndre torv, og vinduene de åpner, med sitater fra byplanen og mobilitetsplanen, historie og bilder. Bildene ligger i `public/bruer/`; fotografene og lisensene står under hvert bilde. Spørsmålstegnene vises bare når avkryssingsboksen «Lær mer-bobler» er på; den er av fra start.
- `src/sim/roundabout.ts`, `src/world/roundabout.ts` – rundkjøringen ved Kvernbergsund bru etter nederlandsk mønster: sykkelvei rundt, trikken gjennom midtøya og et basseng med en elg etter Skule Waksviks «Elgen» på Søndre torv (`src/world/elk.ts`). Følger valget for byplanen.
- `src/sim/eikliSite.ts`, `src/world/eikliSite.ts` – boligene, gårdsrommet og trærne på Eikli etter illustrasjonsplanen i Byplan 431 (fra fase 2).
- `src/world/lloydsSquares.ts` – Tømmertorget og Pipeplassen ved Lloyds. Følger valget for den nye Lloyds-utbyggingen.
- `src/world/lloydsWay.ts`, `src/world/passage.ts` – Elvelangs fra Hønefoss bru, gjennom passasjen under Lloyds og over Pipeplassen. `src/world/loft.ts` er mursteinshuset ved plassen og `src/world/plaza.ts` bordene, kiosken og lysene der. Følger også valget for Lloyds.
- `src/ui/mixer.ts` – lydknappen og menyen under den, med volum for bylyd og musikk, og musikkspilleren.
- `src/actors/music.ts` – bakgrunnsmusikken, som er av til den slås på i menyen under lydknappen. Filene i `public/music` lages av `pipeline/music.sh`.
- `src/ui/trip.ts` – «Din reise». `src/ui/freq.ts` – undersiden `#frekvens`.
- `src/ui`, `src/camera.ts`, `src/main.ts` – kart, tekster, kamera og bildeløkka.
- `pipeline` – Python som lager `public/data` på nytt fra åpne kartdata (`npm run data`, krever `.venv`, se importene).

Tekstene står i `src/ui/text.ts` på bokmål og engelsk. Holdeplasser og traseer ligger i `pipeline/routes.py`, Ringeriksbanen i `pipeline/rail.py`.

Lenker: `?t=7.5` velger klokkeslett, `?fase=2` velger fase.

## Kilder

Terreng- og overflatemodell: © Kartverket. Bygninger, veier, jernbane, vann og arealbruk: © OpenStreetMap contributors (ODbL). Sør for byen også bygningsomriss fra Microsoft, via Overture Maps (ODbL). Sykkelveier, bruer og torg: tegnet etter kartene i Byplan 431 for Hønefoss. Tømmertorget og Pipeplassen: tegnet etter Snøhettas «Mulighetsstudie Lloyds marked», revisjon 2 (2019).

Musikk: [OpenMSX](https://github.com/OpenTTD/OpenMSX), © 2010–2021 OpenMSX Authors, GPL v2, spilt inn med lydbiblioteket FluidR3 (MIT). Låtliste, MIDI-kilder og lisenser ligger i `public/music/`.
