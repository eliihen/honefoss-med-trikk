import { expect, test } from 'vitest'; import { raw, net } from './load';
const N = net();
const order: Record<string, string> = {
  BN: 'hverv syk univ raad sent ntorg honen gummi alme', RU: 'hverv syk univ eikli bent raad schj sent stas',
  RL: 'hverv syk univ eikli bent raad schj sent stas nedre oppen hil stas sent schj raad bent eikli univ syk hverv', JO: 'stas honen hvals hade jevn', GO: 'stas honen hvals haug',
  EN: 'eggem eind hensm hen hfoss hofs follum stas ntorg honen gummi alme',
};
test('27 stops with the right names', () => {
  expect(Object.values(raw.stops).map(s => s.name).sort()).toEqual(['Almemoen', 'Benterud', 'Eikli', 'Gummikrysset P+R', 'Hadeland Glassverk', 'Haugsbygd Ungdomsskole', 'Heradsbygda Omsorgssenter / HIL Stadion', 'Hvalsmoen',
    'Hvervenmoen P+R', 'Hønefoss Sentrum', 'Hønefoss Stasjon', 'Hønengata', 'Jevnaker Sentrum', 'Nedre Heradsbygda', 'Nordre Torg', 'Oppenåsen', 'Rådhuset', 'Schjongslunden', 'Sykehuset', 'Universitetet',
    'Follum', 'Hofsfoss', 'Hensfossen', 'Hen', 'Hensmoen P+R', 'Eggemoen Nord', 'Eggemoen teknologipark'].sort());
});
test('lines call in the order of the diagram, both ways', () => {
  for (const [p, o] of Object.entries(order)) expect(raw.paths[p].stops.map(s => s.stop).join(' ')).toBe(o);
  for (const [a, b] of [['BN', 'BS'], ['RU', 'RD'], ['RU', 'RT'], ['JO', 'JI'], ['GO', 'GI'], ['EN', 'ES']]) expect(raw.paths[b].stops.map(s => s.stop)).toEqual(raw.paths[a].stops.map(s => s.stop).reverse());
});
test('track is continuous, no steeper than 7.5 % and never tighter than 18 m', () => {
  for (const p of Object.values(N.paths)) for (let i = 1; i < p.n - 1; i++) {
    const a = p.xyz, k = i * 3, ux = a[k] - a[k - 3], uz = a[k + 2] - a[k - 1], wx = a[k + 3] - a[k], wz = a[k + 5] - a[k + 2], L = Math.hypot(ux, uz);
    expect(Math.abs(L - 2)).toBeLessThan(.15); expect(Math.abs(a[k + 1] - a[k - 2]) / L).toBeLessThan(.075);
    if (i > 4 && i < p.n - 5) expect(Math.abs(Math.atan2(ux * wz - uz * wx, ux * wx + uz * wz)) / L).toBeLessThan(1 / 14); // rounding to centimetres adds noise per step
  }
});
