// React puts <title>, <meta> and <link> in front of the page markup and leaves
// JSON-LD where it was rendered. Both belong in the document head.
export function splitHead(markup) {
  const tags = [];
  let title;
  let body = markup.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, (tag) => { tags.push(tag); return ""; });
  for (;;) {
    const match = body.match(/^(?:<title>([\s\S]*?)<\/title>|<(?:meta|link)\b[^>]*>)/);
    if (!match) break;
    if (match[1] === undefined) tags.unshift(match[0]); else title = match[1];
    body = body.slice(match[0].length);
  }
  return { title, tags, body };
}

export function buildPage(template, markup, { lang, styles = [] }) {
  const { title, tags, body } = splitHead(markup);
  if (!title) throw new Error("Prerendered page has no title.");
  // Function replacements: page text may contain "$&" and similar patterns.
  const replace = (source, pattern, value) => {
    if (!pattern.test(source)) throw new Error(`index.html no longer matches ${pattern}.`);
    return source.replace(pattern, () => value);
  };
  // Marked tags are removed when the app starts and renders its own.
  const head = tags.filter((tag) => !/^<link rel="preload"/.test(tag)).map((tag) => tag.replace(/^<(\w+)/, "<$1 data-prerendered=\"\""));
  if (styles.length) head.push(`<noscript>${styles.map((file) => `<link rel="stylesheet" href="/assets/${file}">`).join("")}</noscript>`);
  let page = replace(template, /<html lang="[^"]*">/, `<html lang="${lang}">`);
  page = replace(page, /<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
  page = replace(page, /<\/head>/, `  ${head.join("\n    ")}\n  </head>`);
  return replace(page, /<div id="root"><\/div>/, `<div id="root">${body}</div>`);
}
