import path from "node:path";
import { load } from "js-yaml";
import anchor from "markdown-it-anchor";
import { HtmlBasePlugin } from "@11ty/eleventy";

const slug = (s) => s.trim().toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s-]+/g, "-");

// Links in the Markdown files are written relative to the file, so they also
// work when reading the repository on GitHub. This turns them into site URLs.
function siteUrl(href, inputPath) {
  if (/^([a-z]+:|\/|#)/i.test(href)) return href;
  const [file, hash] = href.split("#");
  let url = "/" + path.posix.relative("docs", path.posix.join(path.posix.dirname(inputPath), file));
  if (url.endsWith(".md")) url = url.replace(/(index)?\.md$/, "").replace(/([^/])$/, "$1/");
  return url + (hash ? "#" + hash : "");
}

export default function (config) {
  config.addPlugin(HtmlBasePlugin);
  config.addDataExtension("yml", (text) => load(text));
  config.addPassthroughCopy("docs/img");
  config.addPassthroughCopy("docs/css");
  for (const font of ["lora", "hanken-grotesk"]) {
    config.addPassthroughCopy({ [`node_modules/@fontsource-variable/${font}/files/*-latin-wght-*.woff2`]: "fonts" });
  }
  config.amendLibrary("md", (md) => {
    md.set({ html: true });
    md.use(anchor, { slugify: slug });
    md.core.ruler.push("site-urls", (state) => {
      for (const block of state.tokens) {
        for (const token of block.children ?? []) {
          const attr = { link_open: "href", image: "src" }[token.type];
          if (attr) token.attrSet(attr, siteUrl(token.attrGet(attr), state.env.page.inputPath));
          if (token.type === "image") token.attrSet("loading", "lazy");
        }
      }
    });
  });
  return {
    dir: { input: "docs", output: "_site" },
    pathPrefix: "/data-introspection/",
    markdownTemplateEngine: false,
  };
}
