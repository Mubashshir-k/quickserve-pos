const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    printBill: (data) => ipcRenderer.invoke('print-bill', data)
});
