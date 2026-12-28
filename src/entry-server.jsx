import { StrictMode } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { StaticRouter } from "react-router-dom";
import App from "./App.jsx";
import "./i18n";
import { getAllPosts, getPostBySlug, loadPostContent } from "./lib/blog";

export function getPages() {
  return [
    { url: "/", file: "index.html", lang: "en" },
    { url: "/blog", file: "blog.html", lang: "en" },
    { url: "/search", file: "search.html", lang: "en" },
    { url: "/404", file: "404.html", lang: "en" },
    ...getAllPosts().map(({ slug, lang }) => ({ url: `/blog/${slug}`, file: `blog/${slug}.html`, lang })),
  ];
}

export async function render(url) {
  const slug = url.match(/^\/blog\/(.+)$/)?.[1];
  const postContent = slug && getPostBySlug(slug) ? await loadPostContent(slug) : undefined;
  const { prelude } = await prerenderToNodeStream(
    <StrictMode><App Router={StaticRouter} location={url} postContent={postContent} /></StrictMode>,
    // Keep long articles inline instead of streaming them in through scripts.
    { progressiveChunkSize: Infinity, onError(error) { throw error; } },
  );
  let html = "";
  for await (const chunk of prelude) html += chunk;
  return html;
}
