export function setupSettings($, icon) {
  const options = { light: false, full: false, descriptions: true, tags: true };
  try {
    Object.assign(
      options,
      JSON.parse(localStorage.getItem("dictionary-options")),
    );
  } catch {}
  function applyOptions() {
    for (const [cls, enabled] of Object.entries({
      light: options.light,
      full: options.full,
      noTags: !options.tags,
      noText: !options.descriptions,
    }))
      document.body.classList.toggle(cls, enabled);
    $("theme").innerHTML = options.light
      ? icon("sun") + " Light"
      : icon("moon") + " Dark";
    try {
      localStorage.setItem("dictionary-options", JSON.stringify(options));
    } catch {}
  }
  for (const id of ["full", "descriptions", "tags"]) {
    $(id).checked = options[id];
    $(id).onchange = () => {
      options[id] = $(id).checked;
      applyOptions();
    };
  }
  $("prefs").innerHTML = icon("settings-2");
  function togglePanel(open) {
    $("panel").hidden = !open;
    $("prefs").setAttribute("aria-expanded", String(open));
  }
  $("prefs").onclick = () => togglePanel($("panel").hidden);
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#prefs,#panel")) togglePanel(false);
  });
  $("theme").onclick = () => {
    options.light = !options.light;
    if (
      document.startViewTransition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      document.startViewTransition(applyOptions);
    else applyOptions();
  };
  applyOptions();
  return togglePanel;
}
