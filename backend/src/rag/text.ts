import * as cheerio from 'cheerio';

export function extractHtml(html: string): { title: string; text: string } {
  const $ = cheerio.load(html);
  const title = ($('h1').first().text() || $('title').first().text()).replace(/\s+/g, ' ').trim();
  $('script, style, noscript, nav, header, footer, form, svg, iframe, aside').remove();
  // Menus et bandeaux, sauf s'ils contiennent presque toute la page.
  const total = $('body').text().length;
  $('[class*="menu"], [class*="breadcrumb"], [class*="cookie"], [class*="footer"]')
    .not('body, html, main')
    .filter((_, el) => $(el).text().length < total / 2)
    .remove();

  const root = $('main').text().trim().length > 300 ? $('main') : $('body');
  // Un saut de ligne autour des blocs, quel que soit le nom des balises qui portent le texte.
  root.find('h1, h2, h3, h4, h5, p, li, tr, div, dt, dd, br, section, article, table').each((_, el) => {
    $(el).prepend('\n').append('\n');
  });
  root.find('td, th').append(' ');
  const lines = root
    .text()
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 1);
  // Les lignes identiques qui se suivent sont des doublons d'affichage.
  return { title, text: lines.filter((l, i) => l !== lines[i - 1]).join('\n') };
}

// Passages d'environ 1200 caractères, avec la dernière ligne reprise d'un passage au suivant.
export function chunk(text: string, size = 1200): string[] {
  const lines = text
    .split(/\n+/)
    .flatMap((l) => (l.length > size ? (l.match(new RegExp(`.{1,${size}}(\\s|$)|.{1,${size}}`, 'gs')) ?? []) : [l]))
    .map((l) => l.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current: string[] = [];
  let length = 0;
  for (const line of lines) {
    if (length + line.length > size && current.length) {
      chunks.push(current.join('\n'));
      const last = current[current.length - 1];
      current = last.length < 200 ? [last] : [];
      length = current.join('').length;
    }
    current.push(line);
    length += line.length + 1;
  }
  if (current.length) chunks.push(current.join('\n'));
  return chunks;
}
