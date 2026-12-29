export function describe(element, details, section, info, label, parent, name) {
  const topic = section.split(" / ").at(-1);
  const parts = [
    ...new Set(info.filter((t) => /[\p{L}\p{N}]/u.test(t) && !/fmhy/i.test(t))),
  ];
  const first = parts[0] || "";
  let description = "";
  if (name === "Unsafe Sites")
    description = "Flagged as unsafe. " + parts.join(" · ");
  else if (
    /^(mirrors?|status|guide|faq|support|downloads?)$/i.test(label) &&
    label !== parent
  )
    description = label + " for " + parent + ".";
  else if (/^(movies|tv|anime|films|series)$/i.test(first))
    description =
      "Find " + parts.join(", ") + " titles in the " + topic + " collection.";
  else if (/stream aggregators/i.test(section))
    description =
      "Watch movies and TV shows from multiple sources in one player.";
  else if (
    /^(4k|8k|uhd|hd|\d{3,4}p)/i.test(first) &&
    name === "Movies / TV / Anime"
  )
    description =
      (/download/i.test(section) ? "Download" : "Stream") +
      " videos from the " +
      topic +
      " collection.";
  else if (
    first &&
    !/^(\d|4k|hd|ad.free|no sign|free$|windows$|android$|ios$|open source$|web$|linux$|macos$)/i.test(
      first,
    ) &&
    first !== topic &&
    first.length > 4
  ) {
    description = parts.shift();
  } else
    description =
      "Browse " +
      topic +
      " resources" +
      (topic === name ? "" : " in " + name) +
      ".";
  const text = element("div", description);
  text.className = "description";
  details.append(text);
  if (!parts.length || name === "Unsafe Sites") return;
  const pills = element("div", "");
  pills.className = "pills";
  for (const part of parts) pills.append(element("i", part));
  details.append(pills);
}
