import { app, BrowserWindow, ipcMain, shell } from 'electron';
import { join } from 'node:path';
import { syncRequestSchema } from '@linguaflow/shared/validation';

let windowRef: BrowserWindow | undefined;
function senderIsTrusted(event: Electron.IpcMainInvokeEvent): boolean { return event.senderFrame.url.startsWith('file:') || event.senderFrame.url.startsWith('http://localhost:'); }
async function createWindow(): Promise<void> {
  windowRef = new BrowserWindow({ width: 1280, height: 820, webPreferences: { preload: join(__dirname, '../preload/preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  windowRef.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) void shell.openExternal(url); return { action: 'deny' }; });
  windowRef.webContents.on('will-navigate', event => event.preventDefault());
  await windowRef.loadFile(join(__dirname, '../renderer/index.html'));
}
app.whenReady().then(async () => { ipcMain.handle('desktop:sync-now', async (event, payload: unknown) => { if (!senderIsTrusted(event)) throw new Error('Untrusted IPC sender'); const request = syncRequestSchema.parse(payload); return { accepted: true, accountId: request.accountId }; }); await createWindow(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
