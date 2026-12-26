/** Building blocks for the windows that the question marks on the map open. */
export const out = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
/** Figures and previews with pictures from one folder in public/. SIZE holds width and height, so the text does not jump while they load. */
export function pictures<K extends string>(folder: string, SIZE: Record<K, readonly [number, number]>) {
  const img = (n: K, alt: string) => `<img src="${import.meta.env.BASE_URL}${folder}/${n}.webp" width="${SIZE[n][0]}" height="${SIZE[n][1]}" loading="lazy" alt="${alt}">`;
  return {
    /** credit goes under the picture only, and may hold links. */
    fig: (n: K, text: string, credit = '') => `<figure>${img(n, text)}<figcaption>${text}${credit}</figcaption></figure>`,
    /** A link that looks like a preview of the article. The picture is one of ours, so nothing is fetched from the newspaper. */
    card: (href: string, n: K, from: string, title: string, text: string, note: string) => `<a class="art" href="${href}" target="_blank" rel="noopener">${img(n, '')}<span><small>${from}</small><b>${title}</b><span>${text}</span><small>${note} ↗</small></span></a>`,
  };
}
