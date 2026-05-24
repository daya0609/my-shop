const { contextBridge, ipcRenderer } = require('electron');

// Expose safe APIs to the renderer process (React app)
contextBridge.exposeInMainWorld('electronAPI', {
  // Example: trigger native print dialog
  print: () => ipcRenderer.send('print-window'),

  // App version
  getVersion: () => ipcRenderer.invoke('get-version'),

  // Platform info
  platform: process.platform,
});
