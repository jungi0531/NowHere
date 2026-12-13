export const THEME_KEY = "nowhere.theme";

export type ThemeChoice = "system" | "light" | "dark";

const THEME_EVENT = "nowhere-theme";
const LIGHT = "#f4efe6";
const DARK = "#161311";

export function isThemeChoice(value: string | null): value is ThemeChoice {
  return value === "system" || value === "light" || value === "dark";
}

export function readThemeChoice(): ThemeChoice {
  if (typeof window === "undefined") return "system";
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return isThemeChoice(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

export function cycleTheme(choice: ThemeChoice): ThemeChoice {
  if (choice === "system") return "light";
  if (choice === "light") return "dark";
  return "system";
}

function themeMeta(media: string | null, color: string) {
  const meta = document.createElement("meta");
  meta.name = "theme-color";
  meta.content = color;
  if (media) meta.media = media;
  return meta;
}

export function applyTheme(choice: ThemeChoice) {
  const dark =
    choice === "dark" ||
    (choice !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.themeChoice = choice;

  const existing = [...document.head.querySelectorAll('meta[name="theme-color"]')];
  if (choice === "system") {
    const ready =
      existing.length === 2 &&
      existing.some((node) => node.getAttribute("media") === "(prefers-color-scheme: light)") &&
      existing.some((node) => node.getAttribute("media") === "(prefers-color-scheme: dark)");
    if (ready) return;
    existing.forEach((node) => node.remove());
    document.head.append(themeMeta("(prefers-color-scheme: light)", LIGHT), themeMeta("(prefers-color-scheme: dark)", DARK));
    return;
  }

  existing.forEach((node) => node.remove());
  document.head.append(themeMeta(null, dark ? DARK : LIGHT));
}

export function writeThemeChoice(choice: ThemeChoice) {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // The choice still applies in this tab when storage is blocked.
  }
  applyTheme(choice);
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function subscribeTheme(listener: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onMedia = () => {
    if (readThemeChoice() === "system") {
      applyTheme("system");
      listener();
    }
  };
  media.addEventListener("change", onMedia);
  window.addEventListener(THEME_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    media.removeEventListener("change", onMedia);
    window.removeEventListener(THEME_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function getThemeSnapshot(): ThemeChoice {
  return readThemeChoice();
}

export function getThemeServerSnapshot(): ThemeChoice {
  return "system";
}

export const THEME_INIT = `(function(){
  var key = ${JSON.stringify(THEME_KEY)};
  function choice() {
    try {
      var stored = localStorage.getItem(key);
      if (stored === "light" || stored === "dark" || stored === "system") return stored;
    } catch (e) {}
    return "system";
  }
  function meta(media, color) {
    var node = document.createElement("meta");
    node.setAttribute("name", "theme-color");
    node.setAttribute("content", color);
    if (media) node.setAttribute("media", media);
    return node;
  }
  function apply() {
    var mode = choice();
    var dark = mode === "dark" || (mode !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
    var root = document.documentElement;
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.themeChoice = mode;
    var nodes = document.head.querySelectorAll('meta[name="theme-color"]');
    if (mode === "system") {
      var light = false, night = false;
      for (var i = 0; i < nodes.length; i++) {
        var media = nodes[i].getAttribute("media");
        if (media === "(prefers-color-scheme: light)") light = true;
        if (media === "(prefers-color-scheme: dark)") night = true;
      }
      if (nodes.length === 2 && light && night) return;
      for (var j = nodes.length - 1; j >= 0; j--) nodes[j].parentNode.removeChild(nodes[j]);
      document.head.appendChild(meta("(prefers-color-scheme: light)", ${JSON.stringify(LIGHT)}));
      document.head.appendChild(meta("(prefers-color-scheme: dark)", ${JSON.stringify(DARK)}));
      return;
    }
    for (var k = nodes.length - 1; k >= 0; k--) nodes[k].parentNode.removeChild(nodes[k]);
    document.head.appendChild(meta(null, dark ? ${JSON.stringify(DARK)} : ${JSON.stringify(LIGHT)}));
  }
  apply();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply);
})();`;
