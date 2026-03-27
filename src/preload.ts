import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  loadData: (): Promise<string[]> => ipcRenderer.invoke('data:load'),
  exportCSV: (csv: string, name: string): Promise<boolean> => ipcRenderer.invoke('data:export', csv, name),
});
