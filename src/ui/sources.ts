import { out, pictures } from './info'; import type { Lang } from './text';
/** What the windows with facts from the plans share: the municipality's documents, quotes from them, pictures and photo credits. */
export const K = 'https://www.ringerike.kommune.no/', AREAL = `${K}globalassets/bilder-blokker-og-filarkiv/bilder-og-dokumenter/samfunn/areal-og-byplan/`, PLANS = `${AREAL}byplan/`, MOBILITY = `${K}contentassets/892db26a59fc42909250684ab52e19c7/`;
const OYA = `${AREAL}pagaende-planprosesser/vedtatte-planer/387-oya---vedtatt-reguleringsplan/`;
const LLOYDS = `${AREAL}pagaende-planprosesser/vedtatte-planer/`;
export const DOC = {
  plan: [`${PLANS}planbeskrivelse---431-omraderegulering-honefoss.pdf`, 0, 'Byplanen, planbeskrivelsen', 'City plan, plan description'],
  study: [`${PLANS}konsekvensutredning---431-omraderegulering-honefoss.pdf`, 2, 'Byplanen, konsekvensutredningen', 'City plan, impact assessment'],
  rules: [`${PLANS}431-bestemmelser-oppdatert-21.06.2024.pdf`, 1, 'Byplanen, bestemmelsene', 'City plan, provisions'],
  mobility: [`${MOBILITY}vedlegg-1---temaplan-for-overordnet-mobilitet-i-honefoss.pdf`, 0, 'Mobilitetsplanen 2026–2035', 'Mobility plan 2026–2035'],
  mobilityDraft: [`${MOBILITY}horingsutkast---temaplan-for-overordnet-mobilitet-i-honefoss-2026-2035.pdf`, 0, 'Høringsutkastet til mobilitetsplanen', 'Consultation draft of the mobility plan'],
  centreParty: [`${MOBILITY}senterparti-ringerike---horingsuttalelse-til-overordnet-mobilitetsplan-i-honefoss.pdf`, 0, 'Høringssvaret fra Ringerike Senterparti', 'Consultation response from the Centre Party in Ringerike'],
  council: [`${MOBILITY}saksprotokoll---temaplan-for-overordnet-mobilitet-i-honefoss-2026.06.18.pdf`, 0, 'Kommunestyret 18. juni 2026, sak 66/26', 'City council 18 June 2026, case 66/26'],
  island: [`${K}contentassets/695656362d6049fd9d704cad2fbcb0ca/petersoya-samlerapport-15.10.2021-208120.pdf`, 0, 'Utvikling av Petersøya (COWI, 2021)', 'Development of Petersøya (COWI, 2021)'],
  heritage: [`${PLANS}niku-dive-analyse-honefoss-12.11.18.pdf`, 0, 'Kulturhistorisk stedsanalyse (NIKU, 2018)', 'Cultural heritage analysis (NIKU, 2018)'],
  station: [`${AREAL}pagaende-planprosesser/varsel-om-oppstart/529-honefoss-stasjonsomrade/2026-05-05-planprogram-honefoss-stasjonsomrade_rettet-2026-05-19.pdf`, 2, 'Planprogram for Hønefoss stasjonsområde, 2026', 'Planning programme for the Hønefoss station area, 2026'],
  growth: [`${MOBILITY}bakgrunn-utredning---arealbruk-befolkning-og-byplanlegging-i-honefoss.pdf`, 0, 'Arealbruk, befolkning og byplanlegging i Hønefoss, 2025', 'Land use, population and planning in Hønefoss, 2025'],
  grove: [`${AREAL}pagaende-planprosesser/planer-pa-horing/497-schjongslunden/03.-planbeskrivelse.pdf`, 0, 'Detaljplan for Schjongslunden, 2025', 'Detailed plan for Schjongslunden, 2025'],
  owned: [`${K}globalassets/bilder-blokker-og-filarkiv/bilder-og-dokumenter/presentasjoner-fra-politiske-moter/2026/2026.05.14-utviklingsplan---formannskapets-strategiseminar-002.pdf`, 0, 'Utviklingsplan for egne bygg, mai 2026', 'Development plan for municipal buildings, May 2026'],
  drawing: [`${PLANS}teknisk-illustrasjonsplan-tegning-red2.pdf`, 0, 'Teknisk illustrasjonsplan', 'Technical illustration plan'],
  e16: ['https://www.nyeveier.no/media/2ezdaaku/planbeskrivelse-med-konsekvensutredning-mars-2020-e16-ringerike.pdf', 0, 'Reguleringsplanen for Ringeriksbanen og E16, planbeskrivelsen, 2020', 'Zoning plan for the Ringerike Line and E16, plan description, 2020'],
  e16map: ['https://www.nyeveier.no/media/hlaoscih/plankart-ringerike-kommune-mars-2020-e16-ringerike.pdf', 0, 'Plankartet for Ringerike, 2020', 'Plan map for Ringerike, 2020'],
  e16hole: ['https://www.nyeveier.no/media/shvjcrk3/plankart-hole-kommune-mars-2020-e16-ringerike.pdf', 0, 'Plankartet for Hole, 2020', 'Plan map for Hole, 2020'],
  oyaRules: [`${OYA}reguleringsbestemmelser---387-oya.pdf`, 1, 'Reguleringsplanen for Øya, bestemmelsene, 2026', 'Zoning plan for Øya, provisions, 2026'],
  oyaPlan: [`${OYA}planbeskrivelse---387-oya.pdf`, 1, 'Reguleringsplanen for Øya, planbeskrivelsen, 2026', 'Zoning plan for Øya, plan description, 2026'],
  oyaCase: [`${OYA}moteprotokoll---vedtak-av-plan---387-detaljregulering-for-oya.pdf`, 0, 'Saken om Øya i kommunestyret 7. mai 2026', 'The Øya case in the city council, 7 May 2026'],
  oyaBook: [`${OYA}illustrasjonshefte.pdf`, 0, 'Illustrasjonsheftet for Øya (Norconsult), siste utgave, mars 2026', 'The illustration booklet for Øya (Norconsult), latest edition, March 2026'],
  oyaGround: [`${AREAL}pagaende-planprosesser/planer-pa-horing/387-oya/vedlegg-11---begrenset-horing---miljoteknisk-rapport---387-oya.pdf`, 0, 'Miljøteknisk rapport for Øya (Norconsult, 2023)', 'Environmental report for Øya (Norconsult, 2023)'],
  lloyds: [`${LLOYDS}421-lloyds-marked/reguleringsbestemmelser.pdf`, 1, 'Reguleringsplanen for Lloyds, bestemmelsene', 'Zoning plan for Lloyds, provisions'],
  lloydsNew: [`${LLOYDS}421-lloyds-marked-endring/vedlegg-4---beskrivelse-av-planendring-18.11.2024---421-lloyds-marked.pdf`, 0, 'Endringen av Lloyds-planen, 2024', 'The change to the Lloyds plan, 2024'],
  ring: ['https://www.ringeriksregionen.no/files/sak-12-24-mulighetsstudie-togtilbud-hokksund-roa-endelig-rapport.pdf', 0, 'Togtilbud Hokksund–Roa (Norconsult, 2024)', 'Train service Hokksund–Roa (Norconsult, 2024)'],
} as const; type Doc = keyof typeof DOC;
/** Pages are numbered as printed; the files have a few pages in front. */
export const quote = (l: Lang, text: string, d: Doc, page: number) => { const [href, before, nb, en] = DOC[d]; return `<blockquote><p>${l === 'nb' ? `«${text}»` : `“${text}”`}</p><footer>${out(`${href}#page=${page + before}`, l === 'nb' ? `${nb}, side ${page}` : `${en}, page ${page}`)}</footer></blockquote>`; };
/** Word for word from an article, with who said it. */
export const said = (l: Lang, text: string, who: string, href: string, from: string) => `<blockquote><p>${l === 'nb' ? `«${text}»` : `“${text}”`}</p><footer>${who}, ${out(href, from)}</footer></blockquote>`;
export const doc = (l: Lang, d: Doc) => out(DOC[d][0], DOC[d][l === 'nb' ? 2 : 3]), docs = (l: Lang, ...d: Doc[]) => d.map(x => doc(l, x)).join(', ');
export const wiki = (page: string) => out(`https://no.wikipedia.org/wiki/${encodeURIComponent(page.replace(/ /g, '_'))}`, page);

export const { fig, card } = pictures('bruer', {
  'hb-modell': [1280, 720], 'hb-plan': [1000, 680], 'hb-1872': [1000, 707], 'hb-flom': [1000, 750], 'hb-kar': [1000, 750],
  'pe-modell': [1280, 720], 'pe-petersplassen': [1000, 563], 'pe-torg': [1000, 563], 'pe-plan': [1000, 678], 'pe-flom': [1000, 486], 'pe-dag': [1280, 920], 'pe-kveld': [1000, 718], 'pe-sti': [1000, 718], 'pe-natt': [680, 818], 'pe-omrade': [1280, 784], 'pe-kart': [680, 961], 'pe-plass': [1000, 805], 'pe-samling': [1000, 598],
  'kv-modell': [1280, 720], 'kv-plan': [1000, 683], 'kv-bru': [1000, 754], 'kv-rad': [1000, 750],
  'ek-modell': [1280, 720], 'ek-plan': [1000, 657], 'ek-idrett': [1000, 433], 'ek-strand': [1000, 750],
  'kr-modell': [1280, 720], 'kr-plan': [1000, 656], 'kr-stoa': [1000, 750], 'kr-haug': [1000, 563],
  'rk-modell': [1280, 720], 'rk-elg': [640, 360], 'rk-maastricht': [1000, 481], 'rk-winschoten': [1000, 728], 'rk-cambridge': [1000, 750],
  'sy-modell': [1280, 720], 'sy-plan': [1000, 750], 'sy-kongens': [1000, 750], 'sy-honen': [680, 760],
  'st-modell': [1280, 720], 'st-ny': [1000, 563], 'st-plan': [1000, 600], 'st-1872': [1000, 687], 'st-bygg': [1000, 750],
  'es-modell': [1280, 720], 'es-plan': [1000, 800], 'es-skole': [1000, 750],
  'el-modell': [1280, 720], 'el-plan': [680, 800], 'el-sti': [1000, 563], 'el-elv': [1000, 750],
  'gt-modell': [1280, 720], 'gt-plan': [1000, 667], 'gt-gate': [1000, 750], 'gt-2004': [1000, 750],
  'nt-modell': [1280, 720], 'nt-plan': [1000, 600], 'nt-torv': [1000, 750],
  'so-modell': [1280, 720], 'so-plan': [1000, 750], 'so-kveld': [1280, 720], 'so-fontene': [960, 720], 'so-1952': [960, 682],
  'oy-modell': [1280, 720], 'oy-hefte': [1000, 399], 'oy-1888': [680, 596], 'sa-modell': [1280, 720], 'sa-utsikt': [1280, 720], 'sa-plan': [1000, 600], 'sa-skisse': [1000, 563], 'sa-passasje': [1280, 720], 'sa-plassen': [1280, 720],
  'e16-modell': [1280, 720], 'e16-ve': [1280, 720], 'e16-sor': [1280, 720], 'e16-plan': [1000, 521], 'e16-sorum': [907, 434],
  'ta-modell': [1280, 720], 'ta-kart': [900, 847], 'ta-1909': [1000, 667], 'ta-bru': [1000, 750],
  'pr-sor': [1280, 720], 'pr-gummi': [1280, 720], 'pr-hensmoen': [1280, 720], 'pr-kart': [630, 416],
  'bb-modell': [1280, 720], 'bb-tog': [1000, 667], 'bb-eppingen': [960, 723], 'bb-jevnaker': [1000, 562], 'bb-glassverk': [960, 720],
});
const LICENCE = { 'CC BY-SA 4.0': 'by-sa/4.0', 'CC BY-SA 3.0': 'by-sa/3.0', 'CC BY-SA 2.0': 'by-sa/2.0', CC0: 'zero/1.0', PD: '' } as const;
/** Who took a photo, with links to its page on Wikimedia Commons and to the licence. */
export const by = (l: Lang, who: string, licence: keyof typeof LICENCE, file: string) => ` ${l === 'nb' ? 'Foto' : 'Photo'}: ${out(`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`, who)}, ${licence === 'PD' ? l === 'nb' ? 'falt i det fri' : 'public domain' : out(`https://creativecommons.org/${licence === 'CC0' ? 'publicdomain' : 'licenses'}/${LICENCE[licence]}/`, licence)}`;
export const RAMBOLL = { nb: 'Tegning: Rambøll for Ringerike kommune', en: 'Drawing: Rambøll for Ringerike municipality' }, RED = { nb: 'Rødt er sykkelvei.', en: 'Red is cycle track.' };
export const TOLLS = {
  nb: 'Mobilitetsplanen regnet med at bompenger kunne betale for nye bruer. Da kommunestyret vedtok planen 18. juni 2026, sa det samtidig nei til bompenger. Pengene må derfor komme et annet sted fra.',
  en: 'The mobility plan expected that road tolls could pay for new bridges. When the city council adopted the plan on 18 June 2026, it also said no to tolls. The money must therefore come from somewhere else.',
};
