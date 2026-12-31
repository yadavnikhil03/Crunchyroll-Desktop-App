// Decides when an eyecatch plays: while the app opens, when a video has been
// left paused, and when one is replayed from the album.
const { powerMonitor } = require("electron");
const settings = require("./settings");
const graphics = require("./graphics");
const stage = require("./stage");
const { CARDS, getCard, isInSeason, pickCard } = require("../shared/cards");

const LAUNCH_MIN = 2200;
const SETTLE = 900; // lets the page paint before it is revealed
const PREVIEW_TIME = 3200;
const BREAK_IDLE_SECONDS = 90;
const BREAK_CHECK = 5000;
const INSTALL_NOTICE = 2500;
const SLOW_LOAD = 7000;

let host = null;
let launch = null;
let nowPlaying = null;
let breakTimer = null;
let previewTimer = null;

const getFound = () => {
  const found = settings.get("cardsFound", []);
  return Array.isArray(found) ? found.filter(getCard) : [];
};

const shouldAnimate = () =>
  !host.getAppearance().reducedMotion &&
  !["efficiency", "compatibility"].includes(graphics.getState().activeMode);

// Picks the next launch card and remembers it, so new ones get their turn.
function drawCard() {
  const found = getFound();
  const id = pickCard({
    date: new Date(),
    winter: host.getAppearance().winter,
    seen: found,
    last: settings.get("lastCard", null),
  });
  settings.set("lastCard", id);
  if (!found.includes(id)) settings.set("cardsFound", [...found, id]);
  return id;
}

function startLaunch(card = drawCard()) {
  clearTimeout(launch?.endTimer);
  clearTimeout(launch?.slowTimer);
  launch = { startedAt: Date.now(), ready: false, endTimer: null };
  launch.slowTimer = setTimeout(() => {
    if (host.isInstallingVideo()) {
      stage.setStatus("Setting up video playback. This only happens once.");
      return;
    }
    launch.slowTimer = setTimeout(
      () => stage.setStatus("Crunchyroll is taking a while to answer."),
      SLOW_LOAD - INSTALL_NOTICE,
    );
  }, INSTALL_NOTICE);
  stage.show({
    kind: "launch",
    card,
    animate: shouldAnimate(),
    jingle: settings.get("jingle", false) === true,
  });
}

function endLaunch(now) {
  if (stage.getKind() !== "launch") return;
  clearTimeout(launch.slowTimer);
  clearTimeout(launch.endTimer);
  const wait = now
    ? 0
    : Math.max(SETTLE, LAUNCH_MIN - (Date.now() - launch.startedAt));
  launch.endTimer = setTimeout(stage.leave, wait);
}

function pageReady() {
  if (!launch || launch.ready) return;
  launch.ready = true;
  endLaunch(false);
}

function pageFailed() {
  if (launch) launch.ready = true;
  endLaunch(true);
}

function preview(id) {
  if (!getCard(id) || stage.getKind() === "launch") return;
  clearTimeout(previewTimer);
  stage.show({ kind: "preview", card: id, animate: shouldAnimate(), jingle: false });
  previewTimer = setTimeout(() => {
    if (stage.getKind() === "preview") stage.leave();
  }, PREVIEW_TIME);
}

function checkBreak() {
  if (
    !nowPlaying?.paused ||
    stage.isShowing() ||
    !host.canShowBreak() ||
    settings.get("breakCard", true) !== true ||
    powerMonitor.getSystemIdleTime() < BREAK_IDLE_SECONDS
  ) {
    return;
  }
  showBreak();
}

function showBreak() {
  // The stare-down card has no room for a title.
  const { winter } = host.getAppearance();
  const cards = CARDS.filter(
    ({ id }) => id !== "stare" && isInSeason(id, new Date(), winter),
  );
  const card = cards[Math.floor(Math.random() * cards.length)].id;
  stage.show({
    kind: "break",
    card,
    animate: shouldAnimate(),
    jingle: false,
    nowPlaying,
  });
}

function setNowPlaying(next) {
  nowPlaying = next;
  clearInterval(breakTimer);
  breakTimer = next?.paused ? setInterval(checkBreak, BREAK_CHECK) : null;
  if (!next?.paused && stage.getKind() === "break") stage.leave();
}

// Any input ends a break or a preview. A launch card can only be skipped once
// there is a page behind it.
function dismiss() {
  const kind = stage.getKind();
  if (kind === "break" || kind === "preview") stage.leave();
  else if (kind === "launch" && launch.ready) endLaunch(true);
}

function videoStarted() {
  if (stage.getKind() === "break") stage.leave();
  else dismiss();
}

const getAlbum = () => CARDS.map(({ id, name, when }) => ({ id, name, when }));

function init(options) {
  host = options;
  stage.init({
    getWindow: options.getWindow,
    getBounds: options.getBounds,
    onDismiss: dismiss,
    onRemoved: options.onRemoved,
  });
}

module.exports = {
  init,
  dismiss,
  drawCard,
  getAlbum,
  pageFailed,
  pageReady,
  preview,
  setNowPlaying,
  showBreak,
  startLaunch,
  videoStarted,
};
