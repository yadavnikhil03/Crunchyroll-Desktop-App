// A transparent view above the Crunchyroll page that plays eyecatches. The page
// stays visible and full size underneath, because hiding or shrinking it breaks
// Widevine on watch pages.
const path = require("path");
const { WebContentsView, ipcMain } = require("electron");

const LEAVE_TIMEOUT = 2000;

let current = null;
let host = null;

function isStage(event) {
  return current && event.sender === current.view.webContents;
}

function remove() {
  if (!current) return;
  const { view, timer } = current;
  clearTimeout(timer);
  current = null;
  const window = host.getWindow();
  if (window && !window.isDestroyed()) window.contentView.removeChildView(view);
  if (!view.webContents.isDestroyed()) view.webContents.close();
  host.onRemoved();
}

function show(scene) {
  remove();
  const window = host.getWindow();
  if (!window || window.isDestroyed()) return;

  const view = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, "stage-preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  view.setBackgroundColor("#00000000");
  view.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  view.webContents.on("will-navigate", (event) => event.preventDefault());
  view.webContents.on("render-process-gone", () => {
    if (current?.view === view) remove();
  });

  current = { view, scene, leaving: false, timer: null };
  window.contentView.addChildView(view);
  layout();
  view.webContents
    .loadFile(path.join(__dirname, "..", "..", "dist", "renderer", "stage.html"))
    .catch(() => {
      if (current?.view === view) remove();
    });
}

// Plays the exit, then removes the view. The timeout covers a stuck renderer.
function leave() {
  if (!current || current.leaving) return;
  current.leaving = true;
  current.view.webContents.send("stage:leave");
  current.timer = setTimeout(remove, LEAVE_TIMEOUT);
}

function setStatus(text) {
  if (current && !current.leaving) {
    current.scene.status = text;
    current.view.webContents.send("stage:status", text);
  }
}

function layout() {
  if (current) current.view.setBounds(host.getBounds());
}

function init(options) {
  host = options;
  ipcMain.handle("stage:get-scene", (event) =>
    isStage(event) ? current.scene : null,
  );
  ipcMain.on("stage:dismiss", (event) => {
    if (isStage(event)) host.onDismiss(current.scene.kind);
  });
  ipcMain.on("stage:done", (event) => {
    if (isStage(event)) remove();
  });
}

module.exports = {
  init,
  show,
  leave,
  layout,
  setStatus,
  getKind: () => (current && !current.leaving ? current.scene.kind : null),
  isShowing: () => !!current,
};
