import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalize, compile, parsePage } from "../scripts/catalog.js";

test("rejects blocked URLs and unsafe schemes, preserves distinct routes", () => {
  for (const url of [
    "https://FMHY.net",
    "https://example.org/fMhY",
    "https://test.com/%66mhy",
    "javascript:alert(1)",
  ])
    assert.equal(normalize(url), null);
  assert.equal(
    normalize("https://EXAMPLE.org/?utm_source=x&q=1#section"),
    "https://example.org/?q=1#section",
  );
});

test("repeated listings keep one row with the latest snapshot of tags and socials", () => {
  const html =
    '<main><h1>Video</h1><h2>Streaming</h2><li><a href="https://example.org">Example</a> - 4K / Ad-Free / <a href="https://discord.gg/example"><span alt="Discord"></span></a> / <a href="https://reddit.com/r/fmhy">Reddit</a></li></main>';
  const page = parsePage(html, "https://fmhy.net/video");
  const result = compile([page, page]);
  assert.deepEqual(result, compile([page]));
  assert.deepEqual(result.categories[0][2][0][5], ["4K", "Ad-Free"]);
  assert.deepEqual(Object.keys(result.socials["https://example.org/"]), [
    "https://discord.gg/example",
  ]);
  const next = compile([
    parsePage(
      html.replace("4K", "1080p").replace("gg/example", "gg/new"),
      "https://fmhy.net/video",
    ),
  ]);
  assert.equal(next.categories[0][2][0][5][0], "1080p");
  assert.deepEqual(Object.keys(next.socials["https://example.org/"]), [
    "https://discord.gg/new",
  ]);
});

test("published catalog has unique category rows and valid companion links", () => {
  const { categories, socials } = JSON.parse(
    readFileSync("public/catalog.json", "utf8"),
  );
  const sites = new Set();
  for (const [, , rows] of categories) {
    assert.equal(new Set(rows.map((row) => row[1])).size, rows.length);
    for (const [, url] of rows) {
      assert.equal(normalize(url), url);
      sites.add(url);
    }
  }
  for (const [parent, links] of Object.entries(socials)) {
    assert(sites.has(parent));
    for (const url of Object.keys(links)) assert.equal(normalize(url), url);
  }
});
