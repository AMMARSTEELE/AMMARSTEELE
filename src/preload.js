const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('os', {
  call: (cmd, arg) => ipcRenderer.invoke('call', cmd, arg),
  on: fn => ipcRenderer.on('state', (_e, s) => fn(s)),
  hit: v => ipcRenderer.send('hit', v),
});
