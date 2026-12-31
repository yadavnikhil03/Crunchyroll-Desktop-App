// Runs inside the Crunchyroll page (isolated world): keyboard shortcuts,
// picture enhancement, the snow overlay and the cat in the corner.
const { ipcRenderer, webFrame } = require("electron");
const { startSnow } = require("../shared/snow");
const { startCat } = require("../shared/cat");

const SEEK_SECONDS = 10;
const VOLUME_STEP = 0.1;
const SVG_NS = "http://www.w3.org/2000/svg";
const FILTER_ID = "crd-sharpen";
const SHARPEN = 0.22;

const LEVELS = ["off", "vivid", "sharp"];
const FILTERS = {
  vivid: "contrast(1.04) saturate(1.1)",
  sharp: `url(#${FILTER_ID}) contrast(1.03) saturate(1.08)`,
};

const HEALTH_INTERVAL = 5000;
const MIN_FRAMES = 60;
const MAX_DROP_RATIO = 0.08;
const BAD_SAMPLES = 2;

let prefs = { level: "off", adaptive: false, snow: false, cat: null };
let ceiling = LEVELS.length - 1;
let cssKey = null;
let appliedLevel = "off";
let snow = null;
let cat = null;
let catLook = null;
let sample = null;
let badSamples = 0;

const isWatchPage = () => location.pathname.toLowerCase().includes("/watch/");

function findVideo() {
  let best = null;
  let bestArea = 0;
  for (const video of document.querySelectorAll("video")) {
    const { width, height } = video.getBoundingClientRect();
    if (width * height > bestArea) {
      best = video;
      bestArea = width * height;
    }
  }
  return best;
}

/* ---------- keyboard ---------- */

// Fullscreen the player rather than the bare <video>, which would leave the
// subtitles and controls behind. The player is the largest ancestor that still
// has the size of the video.
function playerRoot(video) {
  const size = video.getBoundingClientRect();
  let root = video;
  for (
    let el = video.parentElement;
    el && el !== document.body;
    el = el.parentElement
  ) {
    const rect = el.getBoundingClientRect();
    if (rect.height > size.height * 1.1 || rect.width > size.width * 1.35) break;
    if (rect.height >= size.height - 2 && rect.width >= size.width - 2) root = el;
  }
  return root;
}

function toggleFullscreen(video) {
  const done = document.fullscreenElement
    ? document.exitFullscreen()
    : playerRoot(video).requestFullscreen();
  done.catch(() => {});
}

function togglePlay(video) {
  if (video.paused) video.play().catch(() => {});
  else video.pause();
}

const once = (action) => (video, event) => {
  if (!event.repeat) action(video);
};

const seek = (offset) => (video) => {
  const end = Number.isFinite(video.duration) ? video.duration : Infinity;
  video.currentTime = Math.min(end, Math.max(0, video.currentTime + offset));
};

const volume = (offset) => (video) => {
  video.volume = Math.min(1, Math.max(0, video.volume + offset));
  if (offset > 0) video.muted = false;
};

const SHORTCUTS = {
  " ": once(togglePlay),
  f: once(toggleFullscreen),
  m: once((video) => {
    video.muted = !video.muted;
  }),
  arrowleft: seek(-SEEK_SECONDS),
  arrowright: seek(SEEK_SECONDS),
  arrowup: volume(VOLUME_STEP),
  arrowdown: volume(-VOLUME_STEP),
};

function ownsKey(target, key) {
  if (!(target instanceof Element)) return false;
  if (target.isContentEditable) return true;
  if (target.closest("input, textarea, select")) return true;
  if (key === " ") return !!target.closest("button, a, [role=button]");
  if (key.startsWith("arrow")) {
    return !!target.closest(
      "[role=menu], [role=listbox], [role=slider], [role=radiogroup], [role=tablist]",
    );
  }
  return false;
}

// Registered before any page script, so stopping the event here keeps the
// site's own shortcuts from handling the same key a second time.
window.addEventListener(
  "keydown",
  (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (!isWatchPage()) return;
    const key = event.key.toLowerCase();
    const action = Object.hasOwn(SHORTCUTS, key) ? SHORTCUTS[key] : null;
    if (!action || ownsKey(event.target, key)) return;
    const video = findVideo();
    if (!video) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    action(video, event);
  },
  true,
);

/* ---------- picture ---------- */

function ensureSharpenFilter() {
  if (document.getElementById(FILTER_ID)) return;
  const make = (name, attrs) => {
    const el = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  };
  const svg = make("svg", { width: 0, height: 0, "aria-hidden": "true" });
  svg.style.position = "absolute";
  const filter = make("filter", {
    id: FILTER_ID,
    x: "0",
    y: "0",
    width: "100%",
    height: "100%",
    "color-interpolation-filters": "sRGB",
  });
  const k = SHARPEN;
  filter.append(
    make("feConvolveMatrix", {
      order: "3",
      kernelMatrix: `0 ${-k} 0 ${-k} ${1 + 4 * k} ${-k} 0 ${-k} 0`,
      edgeMode: "duplicate",
      preserveAlpha: "true",
    }),
  );
  svg.append(filter);
  document.documentElement.append(svg);
}

function applyPicture() {
  const index = Math.min(LEVELS.indexOf(prefs.level), ceiling);
  const level = isWatchPage() ? LEVELS[Math.max(0, index)] : "off";
  if (level === "sharp") ensureSharpenFilter();
  if (level === appliedLevel) return;
  appliedLevel = level;

  if (cssKey) webFrame.removeInsertedCSS(cssKey);
  cssKey = FILTERS[level]
    ? webFrame.insertCSS(`video { filter: ${FILTERS[level]} !important; }`)
    : null;
}

// In auto mode, step the enhancement down when this machine drops frames.
function checkHealth() {
  const video = prefs.adaptive && appliedLevel !== "off" ? findVideo() : null;
  if (!video || video.paused || document.hidden) {
    sample = null;
    return;
  }

  const { droppedVideoFrames: dropped, totalVideoFrames: total } =
    video.getVideoPlaybackQuality();
  const previous = sample;
  sample = { video, dropped, total };
  if (!previous || previous.video !== video || total < previous.total) return;

  const frames = total - previous.total;
  if (frames < MIN_FRAMES) return;
  const bad = (dropped - previous.dropped) / frames > MAX_DROP_RATIO;
  badSamples = bad ? badSamples + 1 : 0;
  if (badSamples < BAD_SAMPLES) return;

  badSamples = 0;
  ceiling = LEVELS.indexOf(appliedLevel) - 1;
  applyPicture();
}

/* ---------- snow ---------- */

function applySnow() {
  const wanted = prefs.snow && !isWatchPage() && !document.hidden;
  if (wanted && snow && !snow.canvas.isConnected) {
    snow.stop();
    snow = null;
  }
  if (wanted === !!snow) return;

  if (snow) {
    snow.stop();
    snow.canvas.remove();
    snow = null;
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000;";
  document.documentElement.append(canvas);
  snow = { canvas, stop: startSnow(canvas, { opacity: 0.55 }) };
}

/* ---------- cat ---------- */

// Only on the main site while browsing: not over a video, a sign-in form or
// Cloudflare's "are you human" check.
function applyCat() {
  const allowed =
    location.hostname === "www.crunchyroll.com" &&
    !isWatchPage() &&
    document.title !== "Just a moment...";
  const look = prefs.cat && allowed ? JSON.stringify(prefs.cat) : null;
  if (look === catLook && (!cat || cat.host.isConnected)) return;
  cat?.stop();
  cat = look ? startCat(prefs.cat) : null;
  catLook = look;
}

function apply() {
  if (!document.documentElement) return;
  applyPicture();
  applySnow();
  applyCat();
}

function start() {
  ipcRenderer.on("cr:prefs", (_, next) => {
    if (next.level !== prefs.level || next.adaptive !== prefs.adaptive) {
      ceiling = LEVELS.length - 1;
      badSamples = 0;
    }
    prefs = next;
    apply();
  });
  ipcRenderer.on("cr:navigated", apply);
  document.addEventListener("visibilitychange", applySnow);
  setInterval(checkHealth, HEALTH_INTERVAL);

  ipcRenderer
    .invoke("cr:get-prefs")
    .then((next) => {
      prefs = next;
      apply();
    })
    .catch(() => {});
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start, { once: true });
} else {
  start();
}
