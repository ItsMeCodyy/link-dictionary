import { readFile, writeFile, rename } from "node:fs/promises";
import { load } from "cheerio";
import { compile, parsePage } from "./catalog.js";

const origin = "https://fmhy.net";
const target = "public/catalog.json";
async function download(url) {
  if (new URL(url).origin !== origin) throw Error("Unexpected sitemap origin");
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(30000),
        redirect: "error",
      });
      if (!response.ok) throw Error(url + " HTTP " + response.status);
      return await response.text();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}
const xml = load(await download(origin + "/sitemap.xml"), { xml: true });
const urls = [
  ...new Set(
    xml("loc")
      .toArray()
      .map((el) => xml(el).text()),
  ),
].sort();
if (urls.length < 30) throw Error("Incomplete sitemap");
const pages = [];
for (let i = 0; i < urls.length; i += 4) {
  const batch = await Promise.all(
    urls
      .slice(i, i + 4)
      .map(async (url) => parsePage(await download(url), url)),
  );
  pages.push(...batch);
}
const catalog = compile(pages);
const previous = await readFile(target, "utf8")
  .then(JSON.parse)
  .catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
const count = (data) =>
  data.categories.reduce((total, [, , rows]) => total + rows.length, 0);
if (
  count(catalog) < 20000 ||
  catalog.categories.length < 25 ||
  Object.keys(catalog.socials).length < 500
)
  throw Error("Incomplete catalog");
for (const [name, , rows] of previous?.categories || []) {
  const current = catalog.categories.find((c) => c[0] === name);
  if (rows.length >= 50 && (!current || current[2].length < rows.length * 0.75))
    throw Error("Unexpected decline in " + name);
}
console.log(urls.length, "pages,", count(catalog), "category entries");
const json = JSON.stringify(catalog).replaceAll('],["', '],\n["');
await writeFile(target + ".tmp", json + "\n");
await rename(target + ".tmp", target);
