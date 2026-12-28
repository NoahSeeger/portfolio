import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import { buildPage } from "./lib/prerender-page.js";

// Runs after `vite build`: writes each public page as finished HTML into dist/,
// because many crawlers do not execute JavaScript.
export async function prerender({ root, outDir = path.join(root, "dist") }) {
  const serverDir = path.join(root, "node_modules/.cache/portfolio-prerender");
  await build({
    root,
    logLevel: "warn",
    ssr: { noExternal: true },
    build: { ssr: "src/entry-server.jsx", outDir: serverDir, emptyOutDir: true, rollupOptions: { output: { entryFileNames: "entry-server.js" } } },
  });
  const entry = pathToFileURL(path.join(serverDir, "entry-server.js"));
  const { getPages, render } = await import(`${entry.href}?t=${Date.now()}`);
  const template = await fs.readFile(path.join(outDir, "index.html"), "utf8");
  // Route styles load together with the app; without JavaScript they need a link.
  const styles = (await fs.readdir(path.join(outDir, "assets"))).filter((file) => file.endsWith(".css") && !template.includes(file)).sort();
  const pages = getPages();
  for (const { url, file, lang } of pages) {
    const markup = (await render(url)).replaceAll(`${pathToFileURL(serverDir).href}/`, "/");
    const html = buildPage(template, markup, { lang, styles });
    if (html.includes("file://")) throw new Error(`${url}: a local file path ended up in the page.`);
    for (const [, asset] of html.matchAll(/(?:src|href|content)="(?:https:\/\/noahseeger\.de)?(\/(?:assets|img|og)\/[^"?#]+)"/g)) {
      await fs.access(path.join(outDir, decodeURIComponent(asset))).catch(() => { throw new Error(`${url}: missing file ${asset}`); });
    }
    await fs.mkdir(path.dirname(path.join(outDir, file)), { recursive: true });
    await fs.writeFile(path.join(outDir, file), html);
  }
  return pages;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pages = await prerender({ root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") });
  console.log(`Prerendered ${pages.length} pages: ${pages.map((page) => page.url).join(", ")}`);
}
