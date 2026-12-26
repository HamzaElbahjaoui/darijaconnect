import * as cheerio from 'cheerio';

export function extractHtml(html: string): { title: string; text: string } {
  const $ = cheerio.load(html);
  const title = ($('h1').first().text() || $('title').first().text()).replace(/\s+/g, ' ').trim();
  $('script, style, noscript, nav, header, footer, form, svg, iframe, aside').remove();
  $('[class*="menu"], [class*="breadcrumb"], [class*="cookie"], [class*="footer"]').not('body, html, main').remove();

  const root = $('main').text().trim().length > 300 ? $('main') : $('body');
  const lines: string[] = [];
  root.find('h1, h2, h3, h4, p, li, td, th, dt, dd, div, span').each((_, el) => {
    // Seulement le texte propre à l'élément, pour ne pas le compter deux fois.
    const own = $(el)
      .contents()
      .filter((__, node) => node.type === 'text' || ['a', 'strong', 'b', 'em', 'i', 'br', 'sup', 'u'].includes((node as { name?: string }).name ?? ''))
      .text()
      .replace(/\s+/g, ' ')
      .trim();
    if (own.length > 2) lines.push(own);
  });
  return { title, text: [...new Set(lines)].join('\n') };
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
