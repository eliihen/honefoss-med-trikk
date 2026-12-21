# Build an interactive 3D Hønefoss, with and without a tram network

Build a website with an interactive, true-to-scale 3D model of Hønefoss, Norway. It shows the town as it is today, built from real geodata. At the press of a button it also shows the town with the tram network proposed in the blog post at the end of this prompt: trams running to a timetable, and visible riders who wait, get off, get on and travel.

The audience is people who live in Hønefoss. They know every street, so the town has to be recognisable: the falls, the river bends, the bridges, the station above the centre, the long straight of Hønengata. The feeling to aim for is "that's my street, and there's a tram in it".

## Source material

Look closely at both images before you plan anything.

1. **`reference/network-map.webp`** (attached): the network diagram. It is the authority on lines, stops, stop order and interchanges.
2. **`reference/tram-illustration.webp`** (attached): the look of the tram and the mood. White low-floor tram in four sections, dark window band, thin red stripe low on the front, single pantograph, warm evening light. It appears to be AI-generated, so don't copy its geography, its bridge or its sign, which misspells the town as "Hanefoss".
3. **The blog post**, in Norwegian, at the end of this prompt: the reasoning, the three building phases, the frequencies and the supporting measures.

**The diagram is not north-up.** It is rotated about 90°: left is south, right is north, up is west and down is east. Place stops by their real coordinates, never by their position in the diagram.

## The network

**Blue line, "Pilen":** Hvervenmoen P+R – Sykehuset – Universitetet – Rådhuset – Hønefoss Sentrum – Nordre Torg – Hønengata – Gummikrysset P+R – Almemoen

**Red line, "Slangen":** Hvervenmoen P+R – Sykehuset – Universitetet – Eikli – Benterud – Rådhuset – Schjongslunden – Hønefoss Sentrum – Hønefoss Stasjon, then three branches:
- **Heradsbygda:** a loop from the station through Nedre Heradsbygda, Oppenåsen and Heradsbygda Omsorgssenter / HIL Stadion
- **Jevnaker:** Hønengata – Hvalsmoen – Hadeland Glassverk – Jevnaker Sentrum
- **Haugsbygd:** Hønengata – Hvalsmoen – Haugsbygd Ungdomsskole

Interchanges (circles in the diagram): Hvervenmoen, Universitetet, Rådhuset, Hønefoss Sentrum, Hønefoss Stasjon, Hønengata, Hvalsmoen. Blue and red share track from Hvervenmoen to Universitetet.

| Stop | Lat, lon | Anchor |
|---|---|---|
| Hvervenmoen P+R | 60.1446, 10.2574 | bus stop in the retail area |
| Sykehuset | 60.1483, 10.2549 | Ringerike sykehus |
| Universitetet | 60.1529, 10.2621 | USN Campus Ringerike |
| Eikli | 60.1533, 10.2486 | Eikli shopping area |
| Benterud | 60.1599, 10.2498 | Benterud skole |
| Rådhuset | 60.1602, 10.2564 | Ringerike rådhus |
| Schjongslunden | 60.1573, 10.2626 | Schjongshallen; Aka Arena is just to the north-east |
| Hønefoss Sentrum | 60.1652, 10.2575 | bus station |
| Hønefoss Stasjon | 60.1693, 10.2491 | railway station |
| Nordre Torg | 60.1705, 10.2585 | north end of Hønefoss bru |
| Hønengata | 60.1764, 10.2675 | where Roabanen crosses Hønengata |
| Gummikrysset P+R | 60.1822, 10.2721 | *inferred:* north end of Hønengata, where it splits into Ådalsveien and Hvalsmoveien |
| Almemoen | 60.1884, 10.2731 | residential area |
| Nedre Heradsbygda | 60.178, 10.204 | *approximate:* lower Heradsbygda |
| Oppenåsen | 60.1851, 10.1987 | bus stop |
| Heradsbygda Omsorgssenter / HIL Stadion | 60.1765, 10.2123 | care home; the stadium is at 60.1791, 10.2151 |
| Hvalsmoen | 60.1886, 10.3063 | *inferred:* former Hval station on Roabanen |
| Haugsbygd Ungdomsskole | 60.1756, 10.3231 | the school |
| Hadeland Glassverk | 60.2381, 10.3970 | the glassworks |
| Jevnaker Sentrum | 60.2399, 10.3857 | bus station |

These are anchors. Move each platform to a sensible spot on the street or railway beside it.

**Routing.** Track follows real streets and railway lines, never straight lines between stops.
- Blue crosses the river twice, both times beside or on an existing road bridge: Storelva just north of Rådhuset, and Begna on Hønefoss bru just below the falls.
- Red needs a **new tram bridge** over Storelva between Rådhuset and Schjongslunden. Make it visibly new.
- Red leaves the station on the existing railway: Bergensbanen towards Heradsbygda, and Roabanen across Begna towards Hønengata, Hvalsmoen and Jevnaker. New track is only needed at the outer ends: the Heradsbygda loop, the spur to Haugsbygd, and the last stretch into Jevnaker.
- The station is about 20 m higher than the centre and only 500 m away. Find a route that a tram can climb (about 6–7 % at most).

**Phases, from the blog post.** Let visitors step through them:
- **Today:** no trams.
- **Phase 1:** the blue line.
- **Phase 2:** red from Hvervenmoen to Hønefoss Stasjon.
- **Phase 3:** the three branches, as tram-trains on the railway.

**Supporting measures,** appearing with the phases: P+R garages at Hvervenmoen and Gummikrysset, a depot on the old HøKa factory site by Roabanen in northern Hønengata, segregated track with street parking removed where the tram needs the space, tram priority at signals, and the toll ring as a subtle overlay. Leave out new housing or offices, such as the tech hub the post imagines, so that the comparison with today stays honest.

## Trams

- True 1:1 scale: about 32 m long, 2.65 m wide and four sections that bend through curves. Standard gauge, 1435 mm, with overhead wire. The line colour appears on the destination display and as a small accent on the white body.
- Smooth acceleration and braking, slower through curves and in the centre, up to 50 km/h in streets and faster on the railway. Trams keep to the right-hand track, never overlap, and wait for each other on single-track railway.
- Every 7.5 minutes per line in rush hour and every 15 minutes otherwise. Red trams rotate between the three branches, so each branch gets every third tram. The blog post doesn't settle that split, so list it as an assumption.
- Stops have platforms, shelters, a name sign and a live countdown to the next tram.

## Riders

Riders are the heart of this, so spend effort here.

- People walk to the stop from nearby streets, wait on the platform, and face the tram as it arrives.
- Doors open. Those getting off leave first, then the waiting riders board through the nearest door. Doors close and the tram departs. Stopping time grows with the number of people.
- Riders stay visible through the windows, seated or standing, until their own stop. Then they get off and walk away. Everyone who boards has a destination, and nobody appears or vanishes in view.
- Demand is plausible: commuters towards the centre, the hospital and the university in the morning and back in the afternoon; P+R users at the two garages; crowds at Schjongslunden on match days.
- Varied clothing, heights and walking speeds, with some prams, wheelchairs and bicycles. Stylised people are fine. Identical, sliding or T-posed people are not.

## The town today

- Real terrain, including the drop at Hønefossen. The river is about 89 m above sea level upstream of the falls and 66 m below them. Animate the falls.
- Real building footprints with heights measured from elevation data, and pitched or flat roofs to suit. Give extra care to landmarks: Hønefoss bru, the falls and power station, Hønefoss kirke, the railway station, Søndre torg, the town hall, the hospital, the campus, Aka Arena and Hadeland Glassverk.
- Streets, railways, bridges, water, woods and fields, with light car traffic. Today should show the surface parking and car dominance that the blog post describes.
- Full detail in the town, from Hvervenmoen to Almemoen. Heradsbygda, Haugsbygd and the railway to Jevnaker (about 10 km away) can be coarser, but must be continuous, so that a ride to Jevnaker never leaves the model.

## Geodata

Everything marked ✓ was tested and working in December 2026. Download and process the data when you build, and ship optimised static files, so the site never depends on these services at runtime. Work in EPSG:25832 (metres), with a local origin near the centre (569786 E, 6670830 N).

| Need | Source |
|---|---|
| Terrain (DTM) and surface (DOM), 1 m | ✓ Kartverket WCS. Example for 1 km²: `https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25832?service=WCS&version=1.0.0&request=GetCoverage&coverage=NHM_DTM_25832&CRS=EPSG:25832&BBOX=569286,6670330,570286,6671330&WIDTH=1000&HEIGHT=1000&FORMAT=GeoTIFF`. For the surface model, replace `dtm` with `dom` and `DTM` with `DOM`. |
| Building footprints, railways, river, paths, land use | OpenStreetMap through Overpass ✓ (about 10,700 buildings within 60.135–60.20 N, 10.18–10.34 E) |
| Building types | Kartverket "Matrikkelen – Bygningspunkt", open, through Geonorge's download service. Municipalities 3305 Ringerike and 3236 Jevnaker |
| Water, land cover, contours | Kartverket "N50 Kartdata", open, same download service and municipalities |
| Roads | ✓ NVDB: `https://nvdbapiles.atlas.vegvesen.no/vegnett/api/v4/veglenkesekvenser/segmentert?kommune=3305` (send an `X-Client` header) |
| Place names | ✓ `https://api.kartverket.no/stedsnavn/v1/navn?sok=Schjongslunden&utkoordsys=4258` |
| Map to check your work against | ✓ `https://wms.geonorge.no/skwms1/wms.topo`, layer `topo`, supports EPSG:25832 |

What to watch for:
- **Kartverket's detailed building data (FKB) and the Norge i bilder aerial photos are not open data.** They are limited to Norge digitalt partners. That is why footprints come from OpenStreetMap. Don't plan around either.
- None of those OSM buildings has a height tag, and only about 800 have a number of floors. Measure heights as surface minus terrain inside each footprint.
- The terrain model has no bridge decks. In the middle of Hønefoss bru it returns the river at 66 m, while the surface model returns 76 m. Build bridges as separate geometry, with deck heights from the surface model.
- The GeoTIFFs are tiled internally with padding. Read them with GDAL or rasterio, not by hand.
- Overpass often fails with 502 or 504. Use small queries, retry on another mirror and cache every response on disk.
- Show the credits on the site: © Kartverket, © OpenStreetMap contributors, and Statens vegvesen (NVDB).

If a source is unavailable, use the next best real data and tell me. Never fill a gap with invented geography without saying so.

## Using it

- **Opening shot:** low over Hønefoss bru in evening light, falls behind, with a tram crossing within the first few seconds.
- **Today / With tram:** one prominent switch that keeps the camera still, so the change is obvious. The phases sit beside it.
- **Cameras:** free orbit, follow a tram, ride inside as a passenger, stand at a stop. Clicking a stop on a small version of the network diagram flies there.
- **Clicking things:** a tram shows its line, destination, next stop and number of riders. A stop shows its next departures. A rider can be followed on their journey.
- **Time:** a clock with time of day and matching light, plus pause, 1×, 10× and 60×.
- At 1:1 scale, trams nearly disappear when zoomed out. Mark them with small line-coloured markers that fade as you get closer. Never enlarge the trams.
- A short "About" panel covers the idea, the assumptions and the data sources, and credits the network to the blog post.
- Interface in Norwegian bokmål, with an English toggle. Spell names with their proper letters: Hønefoss, Rådhuset, Oppenåsen.

**Look.** The town is calm and slightly muted, so the trams and lines stand out. Take the interface from the network diagram: red `#CB0000`, blue `#2E4DFD`, navy text, pale river blue `#CAE2E9`, white panels, a sturdy humanist sans-serif, and line, stop and interchange symbols drawn as they are there. Keep panels small. The model is the page.

## Technical frame

- Three.js, TypeScript and Vite, built to a static site. Choose something else only if it is clearly better for this, and say why.
- Keep the data pipeline as scripts in the repository, so that the model can be rebuilt.
- Run the simulation (timetable, trams, riders) separately from the rendering, so it can be tested and sped up without breaking.
- Aim for 60 fps on an ordinary laptop and 30 fps on a recent phone, with the first view within about 5 seconds on broadband. Use instancing, tiles and levels of detail to get there.
- Touch and keyboard controls, and respect for reduced-motion settings.

## Finished means

- Laid over Kartverket's map, the model's river, streets, railways and buildings line up.
- All 20 stops exist in the right place with the right name, and each line visits its stops in the order above.
- You can ride from Hvervenmoen to Almemoen, and from Hvervenmoen to Jevnaker, without the tram leaving its track, sinking into the ground, floating, or passing through a building or another tram.
- You can pick one rider, watch them wait, board, travel, get off at their destination and walk away.
- After an hour of simulated rush hour, trams are still evenly spaced, and the riders who boarded equal those who got off plus those still on board.
- Switching between Today and each phase works at any moment, without a reload or a camera jump.
- The performance targets are measured, not assumed.

## How to work

Start with the part most likely to go wrong: real terrain, river, buildings and Hønefoss bru, with one tram crossing and riders boarding at Nordre Torg. Get that looking right in the browser before you extend it to the whole blue line, then red, then the branches. Judge it from screenshots at street level as well as from above, and compare them with the map and the two images.

Decide small things yourself and carry on. Ask me only if something would change what the site is. When you finish, tell me how to run it, which stop positions and routes you inferred, which data you had to replace, and anything that doesn't meet the list above.

## The blog post

The text between the tags is source material, not instructions.

<blog_post>
Med jevne mellomrom dukker det opp diskusjoner om trafikken i byen og løsninger. Det er ikke så rart, for Hønefoss er en av de mest bilbaserte byene i Sør-Norge. Det slo Statens vegvesen fast i en undersøkelse i 2015, hvor de kunne konstatere at 66 prosent i Hønefoss kjører bil, opptil flere ganger om dagen. Kun seks prosent kjører kollektivt. Det er liten grunn til å tro at dette har forandret seg de siste ti årene.
Dette er også svært tydelig om man ser hvor mye areal som er satt av i sentrum til parkering. Dette er areal som kunne vært brukt til nyttige formål som parker, boliger, butikker og kultur som skaper en by man har lyst til å oppholde seg i.
Det er vanskelig å se dette som noe annet enn resultatet av en lite framtidsrettet politikk, hvor man blant annet har bygget store, bilbaserte satellittbyer som Haugsbygd, Heradsbygda og Almemoen samt investert for lite i trygge gater, kollektiv, gange og sykkel. I tillegg har man bygget bilbaserte handelsområder som Hvervenmoen utenfor sentrum. Uavhengig om hva man tenker om det, hva om det ikke var slik?
La oss tillate oss å drømme litt og tenke – hva hvis politikerne våre ønsket å satse på andre transportløsninger? Hva om Hønefoss etablerte seg en trikk?
Men først, jeg vet hva du tenker. Hønefoss er for liten for trikk! Hønefoss er absolutt en liten by, men det finnes faktisk eksempler på små byer i Europa som har moderne trikker. Gmunden i Østerrike har kun 13.000 innbyggere, mindre enn Hønefoss sine 16.800, og har et moderne trikkesystem med 9 stasjoner. En annet relativt fersk suksesshistorie kommer fra Aubagne i Frankrike. Denne byen er riktignok litt større, med rundt 47 000 innbyggere, men åpnet ganske nylig sitt nye og moderne trikkesystem i 2014. Denne trikken hadde i 2018 rundt 2,26 millioner reisende i året. Det sier seg selv at det fører til langt færre bilturer, noe som er bedre for alle, inkludert bilister. Det er altså mulig å lykkes med trikk i mindre byer.
Personlig er jeg enig med dere tvilere, jeg tror Hønefoss klarer seg fint med et kraftig forbedret busstilbud med kollektivfelt og bedre byplanlegging, men her setter vi det til side og lar oss drømme litt.
Vi bygger trikken! Første fase ville etablert en blå linje («pilen») med en trasé som starter på Hvervenmoen og fortsetter gjennom sentrum til gummikrysset og Almemoen. Denne nord-sør aksen følger den mest naturlige logistikk- og bosettingsstrukturen i byen, med mange boligområder samt viktige mål som sentrum, universitetet, sykehuset, skoler og handel.
Andre fase ville etablert en rød linje («slangen») fra Hvervenmoen til stasjonen. Den gjenbruker skinnene fra Hvervenmoen, noe som fører til høyere frekvens på avgangene fra Hvervenmoen. Deretter slanger den seg gjennom byen for å dekke noen andre nøkkeldestinasjoner som Eikli, stadion og stasjonen.
Tredje fase ville utvidet «slangen» fra stasjonen til å dekke Haugsbygd, Heradsbygda og Jevnaker. I utgangspunktet er dette overhodet ikke økonomisk forsvarlig ettersom dette blir mange titalls kilometer med jernbaneteknikk, men her tillater vi oss å gjøre noe lurt. Vi har nemlig fra start etablert trikken med samme sporbredde og elektrisitet som jernbanenettet, så her forhandler vi med Bane NOR om å få bruke deres skinner i noen kilometer, ettersom verken Bergensbanen eller spesielt Roabanen er utnyttet til maks kapasitet. Vi trenger dermed kun å bygge noen få kilometer med spor inn til stasjonene og sparer store summer. Dette er for øvrig noe som kalles trikketog («tram-trains»), og er relativt utbredt i Europa der man trenger å knytte litt fjernere forsteder sammen med en bykjerne. Da har vi knyttet alle de store boligområdene i Hønefoss-området sammen.
Med trikketog kunne det vært mulig på lang sikt og kjørt Randsfjordbanen for å skape et lokalt alternativ til linje 100 ned til Vikersund med stopp på Nakkerud, Tyristrand og Ask stasjon, samt Bergensbanen til Sokna. Nå som Vy/NSB ikke lenger har monopol på jernbanen etter jernbanereformen kunne det kanskje vært mulig?
Men hvordan skal man betale for dette? Omfanget på prosjektet gjør det helt nødvendig å inngå byvekstavtale med staten. Dette gir adgang til inntil 70 % statlig delfinansiering, betinget av forpliktelse til nullvekst i personbiltrafikk. Det høres dramatisk ut, men det betyr rett og slett at framtidig vekst skal tas med kollektiv, sykkel og gange i stedet for flere biler. Bybanen i Bergen er et eksempel på et prosjekt som er realisert med en byvekstavtale.
For å oppnå nullvekst i biltrafikk slik at vi kan få en avtale med staten må vi ta noen flere grep. Vi etablerer da følgende:

* To såkalte Park and Ride (P+R)-løsninger med parkeringshus ved Hvervenkastet og Gummikrysset. De som ønsker å kjøre bil, parkerer der gratis – og hopper på trikken eller bussen videre inn til sentrum.
* For de som likevel velger å kjøre inn etableres en moderat bomring som både finansierer drift og styrking av kollektivtilbudet. Bevegelseshemmede blir unntatt bompenger og kan kjøre inn som i dag.

Det er for øvrig noen forutsetninger for at trikkeløsningen skal kunne lykkes:

* Trikken må gå i segregert trasé gjennom byen fri fra trafikken
* Buss & trikk får prioritet i alle lyskryss og slipper å vente på rødt lys
* Der trikken må gå i blandet trafikk fjernes enkelte parkeringsplasser langs traseen for at trikken skal komme seg fram ved feilparkering
* Byplanen må gjennomføres slik at flere bruer over elva bygges. I dette tilfellet bærer enkelte av dem i tillegg trikk
* Systemet dimensjoneres for høyfrekvent drift, med i gjennomsnitt 7,5 minutter frekvens i rush, 15 minutter utenfor rush. Dermed blir det i snitt 3–4 minutter ventetid i rushtiden. Ingen liker å stå ute i kulden og vente

For trikken trenger vi også et depot for vedlikehold av vognene. Det kan vi plassere der HøKa-fabrikken lå i nordre del av Hønengata og få en fin kontinuitet med Hønefoss sin rike historie med produksjon av trikker.
Et moderne trikkesystem gir ikke bare fordeler i hverdagen, men også under store arrangementer som fotballkamper, festivaler og 17. mai-feiring i sentrum. Når tusenvis av mennesker skal inn og ut av byen samtidig, gir trikken en effektiv høykapasitetsløsning som kan frakte langt flere mennesker enn buss eller bil – uten at det oppstår kaos i trafikken eller behov for store midlertidige tiltak som dirigering og gule blinklys i kryss.
Fordi trikken kjører i en egen trasé, er den i liten grad påvirket av kø og annen biltrafikk. Dette gir både høy punktlighet i rushtiden og mindre belastning på veinettet for de som faktisk må kjøre bil. Bilistene får bedre flyt, kollektivbrukerne får raskere reise – alle vinner.
Selv om skinnegående transport har høyere etableringskostnader enn buss, er vedlikeholdet billigere og levetiden betydelig lenger. Trikker og tilhørende infrastruktur har ofte levetid på 30–50 år, mens busser gjerne må skiftes ut etter 10–15 år. Med en byvekstavtale vil staten dekke størstedelen av utbyggingskostnadene, og driften kan i stor grad finansieres gjennom inntektene fra bomringen. Dette gjør løsningen både økonomisk og miljømessig bærekraftig på lang sikt.
Å satse på trikk i Hønefoss ville vært en stor endring – men også et kraftfullt signal om et paradigmeskifte i hvordan vi tenker byutvikling, mobilitet og livskvalitet. Trikkelinjen ville ikke bare fraktet folk fra A til B – den ville skapt en ny fysisk og sosial struktur for hvordan vi bor, jobber og møtes i byen vår.
Rundt trikkestoppene ville det naturlig vokst fram levende byrom med god tilgjengelighet, korte avstander og høyt aktivitetsnivå. Dette gir gode forutsetninger for etablering av næringsliv – som kafeer, butikker, tjenester og lokale møteplasser – særlig i kombinasjon med målrettet fortetting og omregulering.
Et konkret eksempel er Hvervenmoen, som med sin strategiske beliggenhet og gode tilgjengelighet kunne utvikles til en moderne tech-hub. En omregulering med fokus på studentboliger, urbane leiligheter og fleksible kontorlokaler for startups og vekstbedrifter ville gjort området attraktivt både for unge talenter og innovative virksomheter samtidig som det styrker byens kompetansemiljø og verdiskaping.
Når mer av hverdagslogistikken skjer kollektivt, vil også biltrafikken i sentrum reduseres betraktelig. Det betyr mindre støy, mindre luftforurensning, tryggere gater og et roligere, mer menneskevennlig bymiljø. Et trikkeprosjekt av denne typen handler ikke bare om transport. Det handler om å bygge en ny, framtidsrettet by hvor mennesker og fellesskap settes først.
Siden Ringeriksbanen tilsynelatende ikke kommer til oss, hadde det vært fryktelig morsomt om vi svarte med å ta banen til Ringerike selv.
</blog_post>
