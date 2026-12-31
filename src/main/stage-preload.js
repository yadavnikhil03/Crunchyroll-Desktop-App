const { contextBridge, ipcRenderer } = require("electron");

const subscribe = (channel) => (callback) =>
  ipcRenderer.on(channel, (_, ...args) => callback(...args));

contextBridge.exposeInMainWorld("stageAPI", {
  getScene: () => ipcRenderer.invoke("stage:get-scene"),
  dismiss: () => ipcRenderer.send("stage:dismiss"),
  done: () => ipcRenderer.send("stage:done"),
  onLeave: subscribe("stage:leave"),
  onStatus: subscribe("stage:status"),
});
