let autoUpdater = null;
try {
  autoUpdater = require("electron-updater").autoUpdater;
} catch {
  // electron-updater may not be available in dev
}

let state = { status: "idle" };
let notify = () => {};

function setState(next) {
  state = next;
  notify(state);
}

function init(onChange) {
  notify = onChange;
  if (!autoUpdater) return;

  autoUpdater.autoDownload = true;
  autoUpdater.on("update-available", (info) =>
    setState({ status: "downloading", version: info.version, percent: 0 }),
  );
  autoUpdater.on("download-progress", (progress) =>
    setState({
      ...state,
      status: "downloading",
      percent: Math.round(progress.percent),
    }),
  );
  autoUpdater.on("update-downloaded", (info) =>
    setState({ status: "downloaded", version: info.version }),
  );
  autoUpdater.on("update-not-available", () =>
    setState({ status: "up-to-date" }),
  );
  autoUpdater.on("error", (err) =>
    setState({ status: "error", error: err?.message || "Unknown error" }),
  );
}

async function check() {
  if (["checking", "downloading", "downloaded"].includes(state.status)) {
    return state;
  }
  // The updater never emits an event when it is inactive (unpackaged builds).
  if (!autoUpdater || !autoUpdater.isUpdaterActive()) {
    setState({ status: "unavailable" });
    return state;
  }

  setState({ status: "checking" });
  try {
    const result = await autoUpdater.checkForUpdates();
    result?.downloadPromise?.catch(() => {}); // reported by the "error" event
  } catch (err) {
    setState({ status: "error", error: err?.message || "Unknown error" });
  }
  return state;
}

function install() {
  if (state.status === "downloaded") autoUpdater.quitAndInstall();
}

module.exports = { init, check, install, getState: () => state };
