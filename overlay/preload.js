const { contextBridge, ipcRenderer } = require('electron');
const on = c => f => ipcRenderer.on(c, (_e, x) => f(x));
contextBridge.exposeInMainWorld('overlay', { do: (what, v) => ipcRenderer.send('do', String(what), v), onUpdate: on('update'), onState: on('state'), onMoved: on('moved'), onFound: on('found'), onWindows: on('windows'), onMap: on('map'), onBar: on('bar'), onPhase: on('phase'), onSense: on('sense') });
