import { contextBridge, ipcRenderer } from 'electron';
import { syncRequestSchema } from '@linguaflow/shared/validation';
contextBridge.exposeInMainWorld('linguaFlowDesktop', Object.freeze({ syncNow: async (accountId: string) => ipcRenderer.invoke('desktop:sync-now', syncRequestSchema.parse({ accountId })) }));
