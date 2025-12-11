// electron/preload.js
const { contextBridge } = require("electron");

// We'll expose APIs here later if we need them
contextBridge.exposeInMainWorld("luvbricksAccounting", {
  ping: () => "pong",
});
