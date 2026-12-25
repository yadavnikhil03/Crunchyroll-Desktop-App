const RPC = require("discord-rpc");
const { app } = require("electron");

const UPDATE_INTERVAL = 15000;
const TIMESTAMP_TOLERANCE = 10000;
const MAX_TIMESTAMP = 2147483647000;
const TEXT_LIMIT = 128;
const RECONNECT_DELAY = 30000;
const SHUTDOWN_TIMEOUT = 1500;
const REPO_URL = "https://github.com/yadavnikhil03/Crunchyroll-Desktop-App";

let client = null;
let ready = false;
let launchedAt = null;
let pending = null;
let applied = null;
let flushTimer = null;
let lastSentAt = 0;
let reconnectTimer = null;

function text(value) {
  // Discord rejects the whole activity if a field is under two characters.
  return typeof value === "string" && value.trim().length > 1
    ? value.trim().slice(0, TEXT_LIMIT)
    : null;
}

function timestamp(value) {
  return Number.isFinite(value) && value > 0 && value < MAX_TIMESTAMP
    ? Math.round(value)
    : null;
}

function buildActivity(activity) {
  const payload = {
    details: activity.details ?? undefined,
    state: activity.state ?? undefined,
    largeImageKey: "crunchyroll_logo",
    largeImageText: "Crunchyroll-Desktop-App",
    smallImageKey: "smallcrunchyroll_logo",
    smallImageText: `v${app.getVersion()} — by Nikhil Yadav`,
    startTimestamp: activity.startTimestamp ?? launchedAt,
    buttons: [{ label: "Download App", url: REPO_URL }],
  };

  if (activity.endTimestamp) {
    payload.endTimestamp = activity.endTimestamp;
  }

  return payload;
}

function isSame(a, b) {
  if (!a || !b) return false;
  if (a.details !== b.details || a.state !== b.state) return false;
  return (
    Math.abs((a.endTimestamp ?? 0) - (b.endTimestamp ?? 0)) <
    TIMESTAMP_TOLERANCE
  );
}

function flush() {
  flushTimer = null;
  if (!client || !ready || !pending) return;

  const next = pending;
  pending = null;

  if (isSame(applied, next)) return;

  applied = next;
  lastSentAt = Date.now();

  try {
    const result = client.setActivity(buildActivity(next));
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch {}
}

function schedule() {
  if (flushTimer || !ready) return;
  const wait = Math.max(0, UPDATE_INTERVAL - (Date.now() - lastSentAt));
  flushTimer = setTimeout(flush, wait);
  flushTimer.unref?.();
}

// Discord may be closed, or be started or restarted after this app.
function scheduleReconnect(appId, failed) {
  if (client !== failed || reconnectTimer) return;
  ready = false;
  pending = pending ?? applied;
  applied = null;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect(appId);
  }, RECONNECT_DELAY);
  reconnectTimer.unref?.();
}

function connect(appId) {
  const current = new RPC.Client({ transport: "ipc" });
  client = current;

  current.on("ready", () => {
    if (client !== current) return;
    ready = true;
    pending = pending ?? {
      details: "Browsing Crunchyroll",
      state: "Just opened the app",
    };
    flush();
  });

  current.on("disconnected", () => scheduleReconnect(appId, current));
  current
    .login({ clientId: appId })
    .catch(() => scheduleReconnect(appId, current));
}

function init(appId) {
  if (client) return;
  launchedAt = Date.now();
  connect(appId);
}

function updatePresence(activity) {
  if (!client || !activity || typeof activity !== "object") return;

  const details = text(activity.details);
  const state = text(activity.state);
  if (!details && !state) return;

  pending = {
    details,
    state,
    startTimestamp: timestamp(activity.startTimestamp),
    endTimestamp: timestamp(activity.endTimestamp),
  };

  schedule();
}

async function shutdown() {
  clearTimeout(flushTimer);
  clearTimeout(reconnectTimer);
  flushTimer = null;
  reconnectTimer = null;
  if (!client) return;

  const current = client;
  const wasReady = ready;
  client = null;
  ready = false;
  pending = null;
  applied = null;
  if (!wasReady) return;

  // A hung Discord must not keep this app from quitting.
  await Promise.race([
    (async () => {
      await current.clearActivity();
      await current.destroy();
    })().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, SHUTDOWN_TIMEOUT)),
  ]);
}

module.exports = { init, updatePresence, shutdown };
