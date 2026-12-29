import { load } from "cheerio";
const origin = "https://fmhy.net";
const clean = (value) => value.replace(/[\s\u200B\u2060]+/gu, " ").trim();
const social = [
  ["Discord", /(^|\.)(discord\.gg|discord\.com|discordapp\.com)$/],
  ["Reddit", /(^|\.)(reddit\.com|redd\.it)$/],
  ["Telegram", /(^|\.)(t\.me|telegram\.me|telegram\.dog|telegram\.org)$/],
  ["X / Twitter", /(^|\.)(x\.com|twitter\.com)$/],
  ["YouTube", /(^|\.)(youtube\.com|youtu\.be)$/],
  ["Facebook", /(^|\.)(facebook\.com|fb\.com|fb\.me)$/],
  ["Instagram", /(^|\.)instagram\.com$/],
  ["TikTok", /(^|\.)tiktok\.com$/],
  ["Bluesky", /(^|\.)bsky\.app$/],
  [
    "Mastodon",
    /(^|\.)(mastodon\.social|mastodon\.online|fosstodon\.org|mstdn\.social)$/,
  ],
  ["Matrix", /(^|\.)(matrix\.to|matrix\.org)$/],
  ["Twitch", /(^|\.)twitch\.tv$/],
  ["Threads", /(^|\.)(threads\.net|threads\.com)$/],
  ["Lemmy", /(^|\.)(lemmy\.world|lemmy\.ml|lemmy\.dbzer0\.com)$/],
  ["GitHub", /(^|\.)github\.com$/],
];
function link($, anchor, base) {
  const href = anchor.attribs.href?.trim();
  if (!href) return;
  let parsed;
  try {
    parsed = new URL(href, base);
  } catch {
    return;
  }
  const label =
    clean($(anchor).text()) ||
    anchor.attribs["aria-label"] ||
    anchor.attribs.title ||
    $(anchor).find("[alt]").first().attr("alt") ||
    null;
  const platform =
    social.find(([, pattern]) => pattern.test(parsed.hostname))?.[0] ||
    (parsed.pathname === "/other/discord" && parsed.origin === origin
      ? "Discord"
      : undefined);
  const url = normalize(parsed.href);
  if (!url) return;
  return { label, url, ...(platform && { platform }) };
}
const names = [
  "Movies / TV / Anime",
  "Artificial Intelligence",
  "Music / Podcasts / Radio",
  "Gaming / Emulation",
  "Books / Comics / Manga",
  "Adblocking / Privacy",
  "Downloading",
  "Educational",
  "Torrenting",
  "Android / iOS",
  "Linux / macOS",
  "Non-English",
  "Miscellaneous",
];
const icons =
  "clapperboard brain-circuit headphones gamepad-2 book-open shield-check download graduation-cap network smartphone laptop languages boxes".split(
    " ",
  );
const tools = [
  "Audio Tools",
  "Developer Tools",
  "Educational Tools",
  "File Tools",
  "Gaming Tools",
  "Image Tools",
  "Internet Tools",
  "Social Media Tools",
  "System Tools",
  "Text Tools",
  "Video Tools",
];
const toolIcons =
  "audio-lines code-xml library files joystick image globe messages-square monitor type video".split(
    " ",
  );
export function normalize(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (
    !["http:", "https:", "irc:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    return null;
  let decoded = url.href;
  for (let i = 0; i < 3; i++) {
    if (/fmhy/i.test(decoded)) return null;
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      break;
    }
  }
  if (/fmhy/i.test(decoded)) return null;
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_.*|fbclid|gclid)$/i.test(key)) url.searchParams.delete(key);
  }
  return url.href;
}

function attributes($, block) {
  const copy = $(block).clone();
  copy.find("ul,ol,button,.badge").remove();
  const labels = new Set(
    copy
      .find("a")
      .toArray()
      .map((a) => clean($(a).text())),
  );
  const detail = clean(copy.text())
    .split(/\s[-–—]\s/)
    .slice(1)
    .join(" - ");
  return [
    ...new Set(
      detail
        .split(/\s+\/\s*|\s*\/\s+/)
        .map(clean)
        .filter(
          (t) =>
            /[\p{L}\p{N}]/u.test(t) &&
            !labels.has(t) &&
            !/^\d+$/.test(t) &&
            !/http|fmhy/i.test(t) &&
            t.length < 180,
        ),
    ),
  ];
}

export function parsePage(html, source) {
  const $ = load(html);
  const root = $("main,.VPHome").first();
  const path = new URL(source).pathname;
  const title = path.startsWith("/posts")
    ? "Posts"
    : {
        "/": "Community",
        "/other/backups": "Backups",
        "/other/discord": "Community",
      }[path] ||
      clean(root.find("h1").first().text()) ||
      $("title").text().split(" • ")[0];
  const headings = [];
  const listings = new Map();
  const navigation = [];
  $("a[href]").each((_, el) => {
    if ($(el).closest("main,.VPHome").length) return;
    const item = link($, el, source);
    if (item) navigation.push(item);
  });
  root.find("h1,h2,h3,h4,h5,h6,a[href]").each((_, el) => {
    if (el.name !== "a") {
      const depth = Number(el.name[1]);
      headings.length = depth - 1;
      const copy = $(el).clone();
      copy.find("button,.header-anchor").remove();
      headings.push(clean(copy.text()));
      return;
    }
    const item = link($, el, source);
    if (!item) return;
    const block = $(el).closest("li,p,tr,dd,dt").get(0) || el;
    if (!listings.has(block)) {
      const category =
        headings.find(
          (h) => h === "Audio Tools" || h === "Educational Tools",
        ) || title;
      const section =
        [
          ...new Set(
            headings.filter((h) => h && h !== category && h !== title),
          ),
        ].join(" / ") || category;
      listings.set(block, {
        category,
        section,
        links: [],
        details: attributes($, block),
      });
    }
    listings.get(block).links.push(item);
  });
  return { listings: [...listings.values()], navigation };
}

export function compile(pages) {
  const groups = new Map();
  const socials = {};
  const known = new Set();
  function add({ category, section, links, details }) {
    const primary = links[0];
    if (!primary) return;
    if (!groups.has(category)) groups.set(category, new Map());
    const rows = groups.get(category);
    const parent = primary.label || new URL(primary.url).hostname;
    for (const { url, label, platform } of links) {
      known.add(url);
      const name = label || new URL(url).hostname;
      if (
        url !== primary.url &&
        platform &&
        (platform !== "GitHub" ||
          /^(github|source|repo|code|git|source code)$/i.test(name))
      ) {
        socials[primary.url] ??= {};
        socials[primary.url][url] = [platform, name];
        continue;
      }
      const title = /^\d+$/.test(name) ? parent + " · " + name : name;
      // A URL may belong to several categories. Keep its richest listing in each.
      if (!rows.has(url) || details.length > rows.get(url)[5].length)
        rows.set(url, [title, url, section, platform || "", parent, details]);
    }
  }
  for (const page of pages) page.listings.forEach(add);
  for (const page of pages)
    for (const item of page.navigation) {
      if (!known.has(item.url))
        add({
          category: "Community",
          section: "Navigation",
          details: [],
          links: [item],
        });
    }
  const categories = [];
  for (const name of new Set([...names, ...tools, ...groups.keys()])) {
    if (!groups.has(name)) continue;
    const symbol =
      icons[names.indexOf(name)] || toolIcons[tools.indexOf(name)] || "folder";
    const rows = [...groups.get(name).values()].sort((a, b) =>
      a[1].localeCompare(b[1], "en"),
    );
    categories.push([name, symbol, rows]);
  }
  return {
    categories,
    socials: Object.fromEntries(
      Object.entries(socials).sort(([a], [b]) => a.localeCompare(b, "en")),
    ),
  };
}
