const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('tab', { send: k => ipcRenderer.send('tab', String(k)), onState: f => ipcRenderer.on('state', (_e, x) => f(x)) });
