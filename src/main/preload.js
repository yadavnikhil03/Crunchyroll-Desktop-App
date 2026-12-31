const { contextBridge, ipcRenderer } = require("electron");

const subscribe = (channel) => (callback) => {
  const listener = (_, ...args) => callback(...args);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
};

contextBridge.exposeInMainWorld("electronAPI", {
  window: {
    minimize: () => ipcRenderer.invoke("window:minimize"),
    maximize: () => ipcRenderer.invoke("window:maximize"),
    close: () => ipcRenderer.invoke("window:close"),
    isMaximized: () => ipcRenderer.invoke("window:is-maximized"),
    onStateChange: subscribe("window-state"),
    onPointer: subscribe("pointer"),
  },
  settings: {
    get: (key) => ipcRenderer.invoke("settings:get", key),
    set: (key, value) => ipcRenderer.invoke("settings:set", key, value),
  },
  graphics: {
    getState: () => ipcRenderer.invoke("graphics:get-state"),
    setMode: (mode) => ipcRenderer.invoke("graphics:set-mode", mode),
    setPicture: (picture) =>
      ipcRenderer.invoke("graphics:set-picture", picture),
    onChange: subscribe("graphics-state"),
  },
  appearance: {
    get: () => ipcRenderer.invoke("appearance:get"),
    set: (key, enabled) => ipcRenderer.invoke("appearance:set", key, enabled),
    onChange: subscribe("appearance"),
  },
  eyecatch: {
    getAlbum: () => ipcRenderer.invoke("eyecatch:get-album"),
    preview: (id) => ipcRenderer.invoke("eyecatch:preview", id),
  },
  app: {
    restart: () => ipcRenderer.invoke("app:restart"),
    getConfig: () => ipcRenderer.invoke("app:get-config"),
    getStartUrl: () => ipcRenderer.invoke("app:get-start-url"),
    setLastUrl: (url) => ipcRenderer.invoke("app:set-last-url", url),
    checkForUpdates: () => ipcRenderer.invoke("app:check-for-updates"),
    getUpdateState: () => ipcRenderer.invoke("app:get-update-state"),
    installUpdate: () => ipcRenderer.invoke("app:install-update"),
    onUpdateState: subscribe("update-state"),
  },
  discord: {
    update: (activity) => ipcRenderer.invoke("discord:update", activity),
    getEnabled: () => ipcRenderer.invoke("discord:get-enabled"),
    setEnabled: (enabled) => ipcRenderer.invoke("discord:set-enabled", enabled),
  },
  cache: {
    clear: () => ipcRenderer.invoke("cache:clear"),
    clearAll: () => ipcRenderer.invoke("data:clear-all"),
  },
  shell: {
    openExternal: (url) => ipcRenderer.invoke("shell:open-external", url),
  },
  view: {
    scrape: (script) => ipcRenderer.invoke("view:scrape", script),
    reload: () => ipcRenderer.invoke("view:reload"),
    navigate: (direction) => ipcRenderer.invoke("view:navigate", direction),
    onNavState: subscribe("nav-state"),
    setNowPlaying: (info) => ipcRenderer.invoke("view:set-now-playing", info),
    loadUrl: (url) => ipcRenderer.invoke("view:load-url", url),
    insertCSS: (css) => ipcRenderer.invoke("view:insert-css", css),
    setSettingsOpen: (isOpen) =>
      ipcRenderer.invoke("view:set-settings-open", isOpen),
    setIsLoading: (isLoading) =>
      ipcRenderer.invoke("view:set-is-loading", isLoading),
    on: (event, callback) => subscribe(`view:${event}`)(callback),
  },
});
