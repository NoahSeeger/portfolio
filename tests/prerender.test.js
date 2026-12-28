import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { buildPage, splitHead } from "../scripts/lib/prerender-page.js";
import { parsePost, readPosts } from "../scripts/lib/blog-content.js";
import { prerender } from "../scripts/prerender.js";

const root = fileURLToPath(new URL("../", import.meta.url));

test("head tags move out of the markup; replacement patterns in text stay literal", () => {
  const markup = '<meta name="a" content="1"/><title>T $& &amp; more</title><link rel="canonical" href="/x"/><main>$$ $& <script type="application/ld+json">{"a":"$1"}</script><p>end</p></main>';
  const { title, tags, body } = splitHead(markup);
  assert.equal(title, "T $& &amp; more");
  assert.equal(tags.length, 3);
  assert.equal(body, "<main>$$ $& <p>end</p></main>");
  const template = '<html lang="en"><head><title>x</title></head><body><div id="root"></div></body></html>';
  const page = buildPage(template, markup, { lang: "de" });
  assert.match(page, /<html lang="de">/);
  assert.ok(page.includes("<title>T $& &amp; more</title>"));
  assert.ok(page.includes(`<div id="root">${body}</div>`));
  assert.equal(page.match(/data-prerendered=""/g).length, 3);
  assert.throws(() => buildPage("<html>", markup, { lang: "de" }), /index.html/);
  assert.throws(() => buildPage(template, "<main></main>", { lang: "de" }), /no title/);
});

test("notes are German unless they say otherwise", () => {
  const note = (extra = "") => `---\ntitle: T\ndescription: D\npubDatetime: 2026-01-01T10:00:00Z\n${extra}---\nText`;
  assert.equal(parsePost(note(), "example.md").lang, "de");
  assert.equal(parsePost(note("lang: en\n"), "example.md").lang, "en");
  assert.throws(() => parsePost(note("lang: fr\n"), "example.md"), /lang must be de or en/);
});

test("unknown URLs are not rewritten to the app, and the old address redirects", async () => {
  const config = await fs.readFile(path.join(root, "netlify.toml"), "utf8");
  assert.doesNotMatch(config, /from = "\/\*"/);
  assert.match(config, /from = "https:\/\/noahseeger\.netlify\.app\/\*"\n\s+to = "https:\/\/noahseeger\.de\/:splat"\n\s+status = 301\n\s+force = true/);
});

test("every public page ships its content and metadata as HTML, without drafts", async (t) => {
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "portfolio-prerender-"));
  t.after(() => fs.rm(outDir, { recursive: true, force: true }));
  await build({ root, logLevel: "silent", build: { outDir, emptyOutDir: true } });
  const pages = await prerender({ root, outDir });
  const read = (file) => fs.readFile(path.join(outDir, file), "utf8");
  const one = (html, pattern) => { const all = [...html.matchAll(pattern)]; assert.equal(all.length, 1, `${pattern}`); return all[0][1]; };
  const schemaOf = (html) => JSON.parse(one(html, /<script[^>]*type="application\/ld\+json">([\s\S]*?)<\/script>/g))["@graph"];
  const posts = readPosts(root);
  assert.equal(pages.length, posts.length + 4);

  const home = await read("index.html");
  assert.match(one(home, /<title>(.*?)<\/title>/g), /^Noah Seeger · /);
  assert.equal(one(home, /<h1[^>]*>(.*?)<\/h1>/g), "Noah Seeger");
  assert.match(home, /Student @ HdM Stuttgart, Mobile Media\./);
  assert.equal(one(home, /rel="canonical" href="(.*?)"/g), "https://noahseeger.de/");
  assert.ok(!home.includes("intro-curtain") && !/<div[^>]*inert/.test(home), "readers without JavaScript can use the page");
  const [profile, website, person] = schemaOf(home);
  assert.equal(profile["@type"], "ProfilePage");
  assert.equal(profile.mainEntity["@id"], person["@id"]);
  assert.equal(website["@type"], "WebSite");
  assert.equal(person.name, "Noah Seeger");
  assert.ok(!JSON.stringify([profile, website, person]).includes("@outlook"), "structured data carries no email address");

  for (const post of posts) {
    const html = await read(`blog/${post.slug}.html`);
    assert.equal(one(html, /<html lang="(.*?)">/g), post.lang);
    assert.match(html, /<div class="reading-body">[\s\S]*<p>[^<]/);
    assert.match(html, /property="og:image" content="https:\/\/noahseeger\.de\/og\/[a-z0-9-]+\.jpg"/);
    assert.match(html, /<noscript><link rel="stylesheet" href="\/assets\/Blog-/);
    if (post.status === "archived") {
      assert.match(html, /name="robots" content="noindex,follow"/);
      continue;
    }
    assert.equal(one(html, /rel="canonical" href="(.*?)"/g), `https://noahseeger.de/blog/${post.slug}`);
    const [article] = schemaOf(html);
    assert.equal(article["@type"], "BlogPosting");
    assert.equal(article.headline, post.title);
    assert.equal(article.inLanguage, post.lang);
    assert.equal(article.author["@id"], person["@id"]);
  }
  for (const file of ["404.html", "search.html"]) {
    const html = await read(file);
    assert.match(html, /name="robots" content="noindex,follow"/);
    assert.doesNotMatch(html, /rel="canonical"/);
  }

  const drafts = readPosts(root, { includeDrafts: true }).filter((post) => post.draft);
  assert.ok(drafts.length > 0);
  for (const file of await fs.readdir(outDir, { recursive: true })) {
    if (!/\.(html|xml|js|txt)$/.test(file)) continue;
    const source = await read(file);
    for (const draft of drafts) assert.ok(!source.includes(`/blog/${draft.slug}`) && !source.includes(draft.title), `${file} contains a draft`);
  }
});
