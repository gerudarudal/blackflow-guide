const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('scan', { send: (k, x) => ipcRenderer.send('scan', String(k), x), on: (k, f) => { if (k === 'state' || k === 'route' || k === 'hint' || k === 'ask' || k === 'over' || k === 'drop' || k === 'flow' || k === 'press') ipcRenderer.on(k, (_e, s) => f(s)); } });
