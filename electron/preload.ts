import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  openFileDialog: () => ipcRenderer.invoke('dialog:open-file'),
  saveFileDialog: (defaultName: string, content: string) =>
    ipcRenderer.invoke('dialog:save-file', { defaultName, content }),
  getAppVersion: () => ipcRenderer.invoke('app:get-version'),
  syncTheme: (payload: { theme: 'light' | 'dark' | 'system'; resolved: 'light' | 'dark' }) =>
    ipcRenderer.invoke('theme:sync', payload),
  runWindowAction: (action: string) => ipcRenderer.invoke('window:action', action),
  onMenuNavigate: (callback: (route: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, route: string) => {
      if (typeof route === 'string') callback(route);
    };
    ipcRenderer.on('menu:navigate', listener);
    return () => {
      ipcRenderer.removeListener('menu:navigate', listener);
    };
  },
});
