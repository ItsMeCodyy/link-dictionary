import "./background.js";
import { setupSettings } from "./settings.js";
import { describe } from "./details.js";
async function load(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error(response.statusText);
  return response.json();
}
const [{ categories, socials }, { symbols, brands }] = await Promise.all([
  load("/catalog.json"),
  load("/icons.json"),
]).catch((error) => {
  document.querySelector("#summary").textContent =
    "Could not load the directory. Refresh to try again.";
  throw error;
});
const $ = (id) => document.getElementById(id);
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24">' + symbols[name] + "</svg>";
const fmt = (n) => n.toLocaleString("en-US");

const togglePanel = setupSettings($, icon);
document.querySelector(".brand").onclick = home;
$("explore").onclick = home;
$("saved").onclick = showSaved;
const all = categories.flatMap(([name, , rows]) =>
  rows.map((row) => [
    ...row.slice(0, 5),
    name,
    [...row, name, ...Object.entries(socials[row[1]] || {}).flat(2)]
      .join(" ")
      .toLowerCase(),
    row[5],
  ]),
);
const unique = (rows) =>
  Array.from(new Map(rows.map((r) => [r[1], r])).values());
const q = $("query"),
  results = $("results"),
  filter = $("section");
let favorites = new Set();
try {
  favorites = new Set(
    JSON.parse(localStorage.getItem("dictionary-saved") || "[]"),
  );
} catch {}
let category = "",
  savedOnly = false,
  grid = true,
  limit = 60,
  matched = [];
const destinations = new Set([
  ...all.map((r) => r[1]),
  ...Object.values(socials).flatMap(Object.keys),
]);
$("summary").textContent =
  fmt(destinations.size) + " links across " + categories.length + " categories";
results.addEventListener("pointermove", (event) => {
  const item = event.target.closest(".row,.card");
  if (!item) return;
  const rect = item.getBoundingClientRect();
  item.style.setProperty("--mx", event.clientX - rect.left + "px");
  item.style.setProperty("--my", event.clientY - rect.top + "px");
});
$("explore").innerHTML = icon("compass") + "<span>Explore</span>";
$("saved").innerHTML = icon("bookmark") + "<span>Saved</span>";
$("lens").innerHTML = icon("search");
$("clear").innerHTML = icon("x");
$("tiles").innerHTML = icon("layout-grid");
$("lines").innerHTML = icon("list");
$("back").innerHTML = icon("arrow-left") + " All categories";
function reset() {
  q.value = "";
  category = "";
  savedOnly = false;
  filter.value = "";
  window.scrollTo(0, 0);
}
function home() {
  reset();
  render();
}
function showSaved() {
  reset();
  savedOnly = true;
  render();
}
function openCategory(name) {
  reset();
  category = name;
  filter.replaceChildren(new Option("All sections", ""));
  const sections = new Set(all.filter((r) => r[5] === name).map((r) => r[2]));
  for (const s of sections) filter.add(new Option(s, s));
  render();
}
function element(tag, text) {
  let el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function render() {
  const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const browse = !category && !savedOnly && !words.length;
  document.body.classList.toggle("compact", !browse);
  $("explore").classList.toggle("active", !savedOnly);
  $("saved").classList.toggle("active", savedOnly);
  $("clear").hidden = !q.value;
  $("shortcut").hidden = !!q.value;
  $("back").hidden = browse;
  filter.hidden = !category;
  $("views").hidden = !browse;
  $("tiles").classList.toggle("active", grid);
  $("lines").classList.toggle("active", !grid);
  results.className = browse && grid ? "grid" : "list";
  results.replaceChildren();
  $("more").hidden = true;
  if (browse) {
    $("heading").textContent = "Browse categories";
    for (const [name, symbol, rows] of categories) {
      const card = element("button", "");
      card.className = "card";
      card.innerHTML = icon(symbol) + icon("arrow-up-right");
      card.append(
        element("strong", name),
        element(
          "small",
          fmt(rows.length) + (rows.length === 1 ? " link" : " links"),
        ),
      );
      card.style.setProperty(
        "--delay",
        Math.min(results.childElementCount, 10) * 30 + "ms",
      );
      card.onclick = () => openCategory(name);
      results.append(card);
    }
    return;
  }
  matched = unique(
    all.filter(
      (r) =>
        (!category || r[5] === category) &&
        (!savedOnly || favorites.has(r[1])) &&
        (!filter.value || r[2] === filter.value) &&
        words.every((w) => r[6].includes(w)),
    ),
  );
  if (words.length)
    matched.sort(
      (a, b) =>
        Number(b[0].toLowerCase().startsWith(words[0])) -
        Number(a[0].toLowerCase().startsWith(words[0])),
    );
  $("heading").textContent =
    (category || (savedOnly ? "Saved" : "Search results")) +
    " · " +
    fmt(matched.length);
  limit = 0;
  appendRows();
  if (!matched.length) {
    const empty = element(
      "div",
      savedOnly && !words.length
        ? "Use the bookmark on any link to save it here."
        : "No matching links. Try a different search or section.",
    );
    empty.className = "empty";
    results.append(empty);
  }
}
function siteLogo(url) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const logo = element("div", host[0].toUpperCase());
  logo.className = "logo";
  logo.setAttribute("aria-hidden", "true");
  const img = new Image();
  img.alt = "";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  img.onload = () => logo.classList.add("loaded");
  img.onerror = () => {
    img.onerror = () => img.remove();
    img.src = "https://icons.duckduckgo.com/ip3/" + host + ".ico";
  };
  img.src =
    "https://www.google.com/s2/favicons?domain=" +
    encodeURIComponent(host) +
    "&sz=64";
  logo.append(img);
  return logo;
}

function appendRows() {
  for (const [
    label,
    url,
    section,
    platform,
    parent,
    name,
    ,
    info,
  ] of matched.slice(limit, limit + 60)) {
    const row = element("div", "");
    row.className = "row";
    const a = element("a", "");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = url;
    const title =
      parent !== label &&
      (platform || ["Status", "Mirrors", "Source"].includes(label))
        ? parent + " · " + label
        : label;
    a.className = "site";
    const details = element("div", "");
    details.className = "details";
    const address = element("span", "");
    address.className = "address";
    const domain = element("span", new URL(url).hostname);
    domain.className = "domain";
    const whole = element("span", url);
    whole.className = "whole";
    address.append(domain, whole);
    details.append(element("strong", title), address);
    describe(element, details, section, info, label, parent, name);
    a.append(siteLogo(url), details);
    row.append(a);
    row.style.setProperty(
      "--delay",
      Math.min(results.childElementCount % 60, 8) * 24 + "ms",
    );
    if (socials[url]) {
      const tray = element("div", "");
      tray.className = "socials";
      for (const [href, [network, caption]] of Object.entries(socials[url])) {
        const social = element("a", "");
        social.href = href;
        social.rel = "noopener noreferrer";
        social.target = "_blank";
        social.title =
          title +
          " · " +
          network +
          (caption === network ? "" : " · " + caption);
        social.setAttribute("aria-label", social.title);
        const slug = network.split(" ")[0].toLowerCase();
        social.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true">' +
          (brands[slug] || symbols.globe) +
          "</svg>";
        tray.append(social);
      }
      row.append(tray);
    }
    const save = element("button", "");
    save.innerHTML = icon("bookmark");
    function mark() {
      save.classList.toggle("marked", favorites.has(url));
      save.title = favorites.has(url) ? "Remove from saved" : "Save link";
      save.setAttribute("aria-label", save.title + " " + label);
    }
    mark();
    save.onclick = () => {
      if (favorites.has(url)) favorites.delete(url);
      else favorites.add(url);
      try {
        localStorage.setItem(
          "dictionary-saved",
          JSON.stringify([...favorites]),
        );
      } catch {}
      if (savedOnly) render();
      else mark();
    };
    row.append(save);
    a.querySelector("strong").style.overflowWrap = "anywhere";
    results.append(row);
  }
  limit += 60;
  $("more").hidden = limit >= matched.length;
}
$("back").onclick = home;
$("more").onclick = appendRows;
$("tiles").onclick = () => {
  grid = true;
  render();
};
$("lines").onclick = () => {
  grid = false;
  render();
};
q.oninput = filter.onchange = render;
$("clear").onclick = () => {
  q.value = "";
  render();
  q.focus();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== q) {
    e.preventDefault();
    q.focus();
  }
  if (e.key === "Escape" && !$("panel").hidden) {
    togglePanel(false);
    return;
  }
  if (e.key === "Escape") {
    if (q.value) {
      q.value = "";
      render();
    } else home();
  }
});
render();
