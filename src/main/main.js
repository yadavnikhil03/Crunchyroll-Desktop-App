const {
  app,
  BrowserWindow,
  Menu,
  WebContentsView,
  ipcMain,
  shell,
  screen,
  session,
  systemPreferences,
  components,
} = require("electron");
const path = require("path");
const { config, isDomainAllowed, isInternalNavigation } = require("./config");
const settings = require("./settings");
const discord = require("./discord");
const graphics = require("./graphics");
const updater = require("./updater");

const BOUNDS_SAVE_DELAY = 400;
const CR_PARTITION = "persist:crunchyroll";
const DRM_PERMISSIONS = new Set(["media", "mediaKeySystem", "fullscreen"]);
const BLOCKED_PERMISSIONS = new Set([
  "geolocation",
  "notifications",
  "midi",
  "midiSysex",
  "hid",
  "serial",
  "usb",
  "idle-detection",
  "display-capture",
  "window-management",
  "openExternal",
]);
const WIDEVINE_TIMEOUT = 30000;
const TITLE_BAR_HEIGHT = 48;
const SETTINGS_WIDTH = 380;
const DARK = "#0F0F0F";
const TRANSPARENT = "#00000000";
const WINTER_MONTHS = [11, 0, 1];

let mainWindow = null;
let webContentsView = null;
let appWebContents = null;
let boundsTimer = null;
let isQuitting = false;
let settingsOpen = false;
let isLoading = false;
let discordEnabled = false;
let htmlFullScreen = false;
let loadFailed = false;
let widevineReady = Promise.resolve();

graphics.applyStartupMode();

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

if (!app.requestSingleInstanceLock()) {
  // app.quit() would still run the ready handler and flash a second window.
  app.exit(0);
}

function send(channel, ...args) {
  if (
    mainWindow &&
    !mainWindow.isDestroyed() &&
    !mainWindow.webContents.isDestroyed()
  ) {
    mainWindow.webContents.send(channel, ...args);
  }
}

function sendToPage(channel, ...args) {
  if (appWebContents && !appWebContents.isDestroyed()) {
    appWebContents.send(channel, ...args);
  }
}

function openInBrowser(url) {
  try {
    const { protocol } = new URL(url);
    if (protocol === "https:" || protocol === "http:") shell.openExternal(url);
  } catch {}
}

function loadPage(url) {
  // Failures are reported through did-fail-load.
  appWebContents.loadURL(url).catch(() => {});
}

function isWinterOn() {
  return settings.get(
    "winterTheme",
    WINTER_MONTHS.includes(new Date().getMonth()),
  );
}

function getAppearance() {
  const winter = isWinterOn();
  // Off by default when Windows animations are off, but the user can opt in.
  const reducedMotion =
    systemPreferences.getAnimationSettings().prefersReducedMotion;
  const snowfall = settings.get("snowfall", !reducedMotion);
  return {
    winter,
    snowfall,
    reducedMotion,
    snowActive: winter && snowfall && graphics.allowsAnimation(),
  };
}

function getPagePrefs() {
  return {
    ...graphics.resolvePicture(),
    snow: getAppearance().snowActive,
  };
}

function broadcastPrefs() {
  send("appearance", getAppearance());
  send("graphics-state", graphics.getState());
  sendToPage("cr:prefs", getPagePrefs());
}

function getWindowState() {
  if (mainWindow.isFullScreen() || htmlFullScreen) return "fullscreen";
  return mainWindow.isMaximized() ? "maximized" : "normal";
}

function syncWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  send("window-state", getWindowState());
  updateViewBounds();
}

function updateViewBounds() {
  if (!mainWindow || mainWindow.isDestroyed() || !webContentsView) return;

  const bounds = mainWindow.getContentBounds();
  const isFullScreen = getWindowState() === "fullscreen";
  const y = isFullScreen ? 0 : TITLE_BAR_HEIGHT;
  const panel = settingsOpen && !isFullScreen ? SETTINGS_WIDTH : 0;
  webContentsView.setBounds({
    x: 0,
    y,
    width: Math.max(0, bounds.width - panel),
    height: Math.max(0, bounds.height - y),
  });
  webContentsView.setVisible(!isLoading);
}

function restoreBounds() {
  const { width, height, minWidth, minHeight } = config.window;
  const saved = settings.get("windowBounds", null);

  if (
    !saved ||
    !Number.isFinite(saved.width) ||
    !Number.isFinite(saved.height)
  ) {
    return { width, height };
  }

  const bounds = {
    width: Math.max(saved.width, minWidth),
    height: Math.max(saved.height, minHeight),
  };

  if (Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    const area = screen.getDisplayMatching({
      x: saved.x,
      y: saved.y,
      width: bounds.width,
      height: bounds.height,
    }).workArea;
    const visible =
      saved.x < area.x + area.width &&
      saved.x + bounds.width > area.x &&
      saved.y < area.y + area.height &&
      saved.y + bounds.height > area.y;
    if (visible) {
      bounds.x = saved.x;
      bounds.y = saved.y;
    }
  }

  return bounds;
}


function allowDrmPermission(permission) {
  if (DRM_PERMISSIONS.has(permission)) return true;
  return !BLOCKED_PERMISSIONS.has(permission);
}

function configureCrunchyrollSession(ses) {
  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(allowDrmPermission(permission));
  });
  ses.setPermissionCheckHandler((_wc, permission) =>
    allowDrmPermission(permission),
  );
}

async function ensureWidevine() {
  if (!components || typeof components.whenReady !== "function") {
    console.error(
      "Widevine components API is missing. Install the CastLabs Electron build.",
    );
    return;
  }

  try {
    const required = components.WIDEVINE_CDM_ID
      ? [components.WIDEVINE_CDM_ID]
      : undefined;
    await components.whenReady(required);
  } catch (err) {
    console.error("Widevine CDM failed to install:", err);
  }

  try {
    const status = components.status?.();
    const cdm = status?.[components.WIDEVINE_CDM_ID];
    if (cdm && !cdm.version) {
      console.error("Widevine CDM is registered but has no version installed.");
    } else if (status) {
      console.log("Widevine components ready:", status);
    }
  } catch (err) {
    console.error("Unable to read Widevine status:", err);
  }
}

function saveBounds() {
  if (boundsTimer) clearTimeout(boundsTimer);
  boundsTimer = setTimeout(() => {
    boundsTimer = null;
    if (mainWindow && !mainWindow.isDestroyed()) storeBounds();
  }, BOUNDS_SAVE_DELAY);
  boundsTimer.unref?.();
}

function handleShortcut(event, input) {
  if (input.type !== "keyDown") return;
  if (!appWebContents || appWebContents.isDestroyed()) return;
  const history = appWebContents.navigationHistory;
  const key = input.key.toLowerCase();
  const zoom = (level) =>
    appWebContents.setZoomLevel(Math.min(5, Math.max(-5, level)));

  if (input.alt && key === "arrowleft") {
    if (history.canGoBack()) history.goBack();
  } else if (input.alt && key === "arrowright") {
    if (history.canGoForward()) history.goForward();
  } else if (key === "f5" || (input.control && key === "r")) {
    appWebContents.reload();
  } else if (key === "f11") {
    mainWindow.setFullScreen(!mainWindow.isFullScreen());
  } else if (input.control && (key === "=" || key === "+")) {
    zoom(appWebContents.getZoomLevel() + 0.5);
  } else if (input.control && key === "-") {
    zoom(appWebContents.getZoomLevel() - 0.5);
  } else if (input.control && key === "0") {
    zoom(0);
  } else if (input.control && key === "home") {
    loadPage(config.homeUrl);
  } else if (
    !app.isPackaged &&
    input.control &&
    input.shift &&
    key === "i"
  ) {
    appWebContents.toggleDevTools();
  } else {
    return;
  }
  event.preventDefault();
}

function createWindow() {
  const bounds = restoreBounds();
  mainWindow = new BrowserWindow({
    ...bounds,
    center: bounds.x === undefined,
    minWidth: config.window.minWidth,
    minHeight: config.window.minHeight,
    frame: false,
    titleBarStyle: "hidden",
    backgroundColor: DARK,
    icon: path.join(__dirname, "..", "..", "assets", "icon.ico"),
    show: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      webviewTag: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openInBrowser(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event) => event.preventDefault());

  if (settings.get("windowMaximized", false)) {
    mainWindow.maximize();
  }

  mainWindow.loadFile(
    path.join(__dirname, "..", "..", "dist", "renderer", "index.html"),
  );

  webContentsView = new WebContentsView({
    webPreferences: {
      partition: CR_PARTITION,
      preload: path.join(__dirname, "crunchyroll-preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      plugins: true,
      // Battery saver lets Chromium idle the page while it is minimized.
      backgroundThrottling: graphics.isEfficiency(),
      spellcheck: false,
    },
  });

  mainWindow.contentView.addChildView(webContentsView);
  appWebContents = webContentsView.webContents;
  // Lets the loading screen underneath show until the first page is ready.
  webContentsView.setBackgroundColor(TRANSPARENT);

  appWebContents.setWindowOpenHandler(({ url }) => {
    if (isInternalNavigation(url)) return { action: "deny" };
    if (isDomainAllowed(url)) loadPage(url);
    else openInBrowser(url);
    return { action: "deny" };
  });

  appWebContents.on("will-navigate", (event, url) => {
    if (!isDomainAllowed(url)) {
      event.preventDefault();
      openInBrowser(url);
    }
  });

  appWebContents.on("before-input-event", handleShortcut);
  mainWindow.webContents.on("before-input-event", handleShortcut);

  configureCrunchyrollSession(appWebContents.session);

  const relay = (eventStr, ...args) => send(`view:${eventStr}`, ...args);

  appWebContents.on("did-navigate", (e, url) => {
    loadFailed = false;
    relay("did-navigate", { url });
  });
  appWebContents.on("did-navigate-in-page", (e, url, isMainFrame) => {
    relay("did-navigate-in-page", { url, isMainFrame });
    if (isMainFrame) sendToPage("cr:navigated");
  });
  appWebContents.on("media-started-playing", () =>
    relay("media-started-playing"),
  );
  appWebContents.on("media-paused", () => relay("media-paused"));
  appWebContents.on(
    "did-fail-load",
    (e, errorCode, errorDescription, validatedURL, isMainFrame) => {
      if (isMainFrame && errorCode !== -3) {
        loadFailed = true;
        webContentsView?.setBackgroundColor(TRANSPARENT);
      }
      relay("did-fail-load", { errorCode, errorDescription, isMainFrame });
    },
  );
  appWebContents.on("dom-ready", () => {
    // Pages on other hosts (sign-in) expect the usual white canvas.
    const url = appWebContents.getURL();
    if (/^https?:/i.test(url) && !loadFailed) {
      webContentsView.setBackgroundColor(
        /^https?:\/\/([^/]+\.)?crunchyroll\.com(\/|$)/i.test(url)
          ? DARK
          : "#FFFFFF",
      );
    }
    relay("dom-ready");
  });
  const setHtmlFullScreen = (value) => {
    htmlFullScreen = value;
    syncWindowState();
  };
  appWebContents.on("enter-html-full-screen", () => setHtmlFullScreen(true));
  appWebContents.on("leave-html-full-screen", () => setHtmlFullScreen(false));
  appWebContents.on("render-process-gone", () => {
    setHtmlFullScreen(false);
    relay("render-process-gone");
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    updateViewBounds();
  });

  for (const event of ["maximize", "unmaximize"]) {
    mainWindow.on(event, () => {
      syncWindowState();
      saveBounds();
    });
  }
  mainWindow.on("enter-full-screen", syncWindowState);
  mainWindow.on("leave-full-screen", syncWindowState);

  mainWindow.on("resize", () => {
    saveBounds();
    updateViewBounds();
  });

  mainWindow.on("move", saveBounds);

  mainWindow.on("app-command", (_, command) => {
    if (!appWebContents || appWebContents.isDestroyed()) return;
    const history = appWebContents.navigationHistory;

    if (command === "browser-backward" && history.canGoBack()) {
      history.goBack();
    } else if (command === "browser-forward" && history.canGoForward()) {
      history.goForward();
    }
  });

  mainWindow.on("close", () => {
    storeBounds();
    settings.flush();
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
    webContentsView = null;
    appWebContents = null;
  });

  discordEnabled = settings.get("discordEnabled", config.discord.enabled);
  if (discordEnabled && config.discord.appId) {
    discord.init(config.discord.appId);
  }

  updateViewBounds();
}

ipcMain.handle("view:scrape", async (_, script) => {
  if (appWebContents && !appWebContents.isDestroyed()) {
    try {
      return await appWebContents.executeJavaScript(script);
    } catch {}
  }
  return null;
});

ipcMain.handle("view:reload", () => {
  if (appWebContents && !appWebContents.isDestroyed()) {
    appWebContents.reload();
  }
});

ipcMain.handle("view:load-url", async (_, url) => {
  if (typeof url !== "string" || !isDomainAllowed(url)) return;
  // Pages opened before the CDM is registered cannot play protected video.
  await widevineReady;
  if (appWebContents && !appWebContents.isDestroyed()) loadPage(url);
});

ipcMain.handle("view:insert-css", (_, css) => {
  if (appWebContents && !appWebContents.isDestroyed()) {
    return appWebContents.insertCSS(css);
  }
});

ipcMain.handle("view:set-settings-open", (_, isOpen) => {
  if (settingsOpen === isOpen) return;
  settingsOpen = isOpen;
  updateViewBounds();
  // Keyboard input (Escape, Tab) should follow what the user is looking at.
  if (isOpen) mainWindow?.webContents.focus();
  else appWebContents?.focus();
});

ipcMain.handle("view:set-is-loading", (_, loading) => {
  isLoading = loading;
  updateViewBounds();
});

ipcMain.handle("window:minimize", () => {
  mainWindow?.minimize();
});

ipcMain.handle("window:maximize", () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.handle("window:close", () => {
  mainWindow?.close();
});

ipcMain.handle("window:is-maximized", () => mainWindow?.isMaximized() ?? false);

ipcMain.handle("settings:get", (_, key) => settings.get(key));

ipcMain.handle("settings:set", (_, key, value) => {
  settings.set(key, value);
});

ipcMain.handle("graphics:get-state", () => graphics.getState());

ipcMain.handle("graphics:set-mode", (_, mode) => {
  if (graphics.MODES.includes(mode)) {
    settings.set("graphicsMode", mode);
    settings.flush();
  }
  return graphics.getState();
});

ipcMain.handle("graphics:set-picture", (_, picture) => {
  if (graphics.PICTURE_MODES.includes(picture)) {
    settings.set("pictureMode", picture);
    broadcastPrefs();
  }
  return graphics.getState();
});

ipcMain.handle("appearance:get", () => getAppearance());

ipcMain.handle("appearance:set", (_, key, enabled) => {
  if (key === "winterTheme" || key === "snowfall") {
    settings.set(key, enabled === true);
    broadcastPrefs();
  }
  return getAppearance();
});

ipcMain.handle("cr:get-prefs", () => getPagePrefs());

function storeBounds() {
  clearTimeout(boundsTimer);
  boundsTimer = null;
  if (mainWindow.isMinimized() || mainWindow.isFullScreen()) return;
  settings.set("windowBounds", mainWindow.getNormalBounds());
  settings.set("windowMaximized", mainWindow.isMaximized());
}

ipcMain.handle("app:restart", async () => {
  if (mainWindow) storeBounds();
  settings.flush();
  await discord.shutdown();
  app.relaunch();
  app.exit(0);
});

ipcMain.handle("app:get-config", () => ({
  allowedDomains: config.allowedDomains,
  homeUrl: config.homeUrl,
  version: app.getVersion(),
  discordEnabled: config.discord.enabled,
  discordConfigured: !!(config.discord.appId),
}));

ipcMain.handle("app:get-start-url", () => {
  const resume = settings.get("resumeSession", false);
  if (resume) {
    const saved = settings.get("lastUrl", null);
    return typeof saved === "string" &&
      isDomainAllowed(saved) &&
      !isInternalNavigation(saved)
      ? saved
      : config.homeUrl;
  }
  return config.homeUrl;
});

ipcMain.handle("app:set-last-url", (_, url) => {
  if (
    typeof url === "string" &&
    isDomainAllowed(url) &&
    !isInternalNavigation(url)
  ) {
    settings.set("lastUrl", url);
  }
});

ipcMain.handle("discord:update", (_, activity) => {
  if (discordEnabled) discord.updatePresence(activity);
});

ipcMain.handle("discord:get-enabled", () => {
  return settings.get("discordEnabled", config.discord.enabled);
});

ipcMain.handle("discord:set-enabled", async (_, enabled) => {
  const wasEnabled = discordEnabled;
  discordEnabled = enabled === true;
  settings.set("discordEnabled", discordEnabled);

  if (discordEnabled && !wasEnabled && config.discord.appId) {
    discord.init(config.discord.appId);
  } else if (!discordEnabled && wasEnabled) {
    await discord.shutdown();
  }
});

// Keeps cookies and local storage, so the user stays signed in.
ipcMain.handle("cache:clear", async () => {
  try {
    const ses = session.fromPartition(CR_PARTITION);
    await ses.clearCache();
    await ses.clearStorageData({
      storages: ["shadercache", "cachestorage", "serviceworkers"],
    });
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle("data:clear-all", async () => {
  try {
    const ses = session.fromPartition(CR_PARTITION);
    await ses.clearStorageData();
    await ses.clearCache();
    if (appWebContents && !appWebContents.isDestroyed()) {
      loadPage(config.homeUrl);
    }
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle("shell:open-external", (_, url) => openInBrowser(url));

ipcMain.handle("app:check-for-updates", () => updater.check());
ipcMain.handle("app:get-update-state", () => updater.getState());
ipcMain.handle("app:install-update", () => updater.install());

app.on("child-process-gone", (_, details) => {
  if (details.type !== "GPU" || details.reason === "clean-exit") return;
  if (graphics.recordGpuCrash()) {
    console.error("GPU keeps crashing; next launch uses compatibility mode.");
    send("graphics-state", graphics.getState());
  }
});

app.on("second-instance", () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(async () => {
  // The default menu's hidden shortcuts reload the app shell or close it.
  if (process.platform !== "darwin") Menu.setApplicationMenu(null);
  configureCrunchyrollSession(session.fromPartition(CR_PARTITION));
  // The first run downloads Widevine, so show the window while that happens.
  widevineReady = Promise.race([
    ensureWidevine(),
    new Promise((resolve) => setTimeout(resolve, WIDEVINE_TIMEOUT)),
  ]);
  createWindow();
  updater.init((state) => send("update-state", state));
  updater.check();
  await graphics.detectGpu();
  broadcastPrefs();
});

app.on("before-quit", async (event) => {
  if (isQuitting) return;
  event.preventDefault();
  isQuitting = true;

  settings.flush();
  await discord.shutdown();
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
