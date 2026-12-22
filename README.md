# Trikk i Hønefoss

Hønefoss i 3D, i målestokk 1:1, med byen i dag og med det foreslåtte trikkenettet i fire faser.

## Kjøre

    npm install
    npm run dev        # utviklingsserver
    npm run build      # ferdig side i dist/, kan ligge på en hvilken som helst statisk webtjener
    npm test           # rutetider, trafikksikkerhet, reisende, klaring mot hus og terreng

Kartdataene ligger ferdig i `public/data`, så siden trenger ingen nøkler eller tjenester utenfra.

## Oppbygging

- `src/sim` – trikker, tog, holdeplasser og reisende. Vet ingenting om tegning. `timetable.ts` lager rutetidene av frekvensene, `rail.ts` er toget til Oslo, `commute.ts` og `walk.ts` finner reiser fra dør til dør.
- `src/world` – terreng, vann, hus, veier, skinner, trær og himmel.
- `src/actors` – trikkene, menneskene og bilene slik de tegnes.
- `src/ui/trip.ts` – «Din reise». `src/ui/freq.ts` – undersiden `#frekvens`.
- `src/ui`, `src/camera.ts`, `src/main.ts` – kart, tekster, kamera og bildeløkka.
- `pipeline` – Python som lager `public/data` på nytt fra åpne kartdata (`npm run data`, krever `.venv`, se importene).

Tekstene står i `src/ui/text.ts` på bokmål og engelsk. Holdeplasser og traseer ligger i `pipeline/routes.py`, Ringeriksbanen i `pipeline/rail.py`.

Lenker: `?t=7.5` velger klokkeslett, `?fase=2` velger fase.

## Kilder

Terreng- og overflatemodell: © Kartverket. Bygninger, veier, jernbane, vann og arealbruk: © OpenStreetMap contributors (ODbL).
