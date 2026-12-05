import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, session } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';

interface WindowState {
  width: number;
  height: number;
  x?: number;
  y?: number;
  isMaximized?: boolean;
}

const isDev = !app.isPackaged;
const stateFilePath = path.join(app.getPath('userData'), 'window-state.json');

function loadWindowState(): WindowState {
  try {
    if (fsSync.existsSync(stateFilePath)) {
      const raw = fsSync.readFileSync(stateFilePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<WindowState>;
      return {
        width: typeof parsed.width === 'number' && parsed.width >= 600 ? parsed.width : 1360,
        height: typeof parsed.height === 'number' && parsed.height >= 480 ? parsed.height : 860,
        x: typeof parsed.x === 'number' ? parsed.x : undefined,
        y: typeof parsed.y === 'number' ? parsed.y : undefined,
        isMaximized: Boolean(parsed.isMaximized),
      };
    }
  } catch {
    // ignore corrupt state file
  }
  return { width: 1360, height: 860 };
}

function saveWindowState(win: BrowserWindow): void {
  try {
    const isMaximized = win.isMaximized();
    const bounds = win.getNormalBounds();
    const state: WindowState = {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      isMaximized,
    };
    fsSync.writeFileSync(stateFilePath, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // ignore write errors
  }
}

let mainWindow: BrowserWindow | null = null;

function createMenu(win: BrowserWindow): void {
  const navigate = (route: string) => {
    win.webContents.send('menu:navigate', route);
  };

  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        { label: 'Home Dashboard', accelerator: 'CmdOrCtrl+1', click: () => navigate('home') },
        { label: 'Text Compare', accelerator: 'CmdOrCtrl+2', click: () => navigate('text') },
        { label: 'File Compare', accelerator: 'CmdOrCtrl+3', click: () => navigate('file') },
        { label: 'JSON Compare', accelerator: 'CmdOrCtrl+4', click: () => navigate('json') },
        { type: 'separator' },
        { label: 'Settings', accelerator: 'CmdOrCtrl+,', click: () => navigate('settings') },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        ...(isDev ? [{ role: 'toggleDevTools' as const }] : []),
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        { label: 'Shortcuts & Documentation', click: () => navigate('help') },
        {
          label: 'About DiffMaster',
          click: () => {
            void dialog.showMessageBox(win, {
              type: 'info',
              title: 'About DiffMaster',
              message: 'DiffMaster',
              detail: `Version ${app.getVersion()}\nCompare Anything. Find Every Difference.\n100% Offline Desktop Edition.`,
            });
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow(): void {
  const windowState = loadWindowState();
  const iconPath = isDev
    ? path.join(process.cwd(), 'build', 'icon.ico')
    : path.join(process.resourcesPath, 'icon.ico');

  mainWindow = new BrowserWindow({
    width: windowState.width,
    height: windowState.height,
    x: windowState.x,
    y: windowState.y,
    minWidth: 780,
    minHeight: 560,
    title: 'DiffMaster — Compare Anything. Find Every Difference.',
    icon: fsSync.existsSync(iconPath) ? iconPath : undefined,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#000000',
      symbolColor: '#ffffff',
      height: 34,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  if (windowState.isMaximized) {
    mainWindow.maximize();
  }

  mainWindow.on('close', () => {
    if (mainWindow) saveWindowState(mainWindow);
  });

  // Restrict navigation to trusted local content
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const devUrl = process.env.VITE_DEV_SERVER_URL;
    if (devUrl && url.startsWith(devUrl)) return;
    if (url.startsWith('file://')) return;
    event.preventDefault();
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  createMenu(mainWindow);

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    void mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

// Strict IPC Handlers
ipcMain.handle('dialog:open-file', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Open File for Comparison',
    properties: ['openFile'],
    filters: [
      {
        name: 'Supported Files',
        extensions: [
          'txt', 'md', 'log', 'php', 'js', 'ts', 'jsx', 'tsx',
          'py', 'java', 'c', 'cpp', 'go', 'html', 'css', 'scss',
          'sql', 'yaml', 'yml', 'xml', 'json', 'csv', 'tsv',
        ],
      },
      { name: 'All Files', extensions: ['*'] },
    ],
  });

  if (result.canceled || result.filePaths.length === 0) return null;
  const filePath = result.filePaths[0];
  const stat = await fs.stat(filePath);
  const content = await fs.readFile(filePath, 'utf-8');
  return {
    name: path.basename(filePath),
    path: filePath,
    size: stat.size,
    content,
  };
});

ipcMain.handle('dialog:save-file', async (_event, payload: unknown) => {
  if (!mainWindow) return false;
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid save payload');
  }
  const { defaultName, content } = payload as { defaultName?: unknown; content?: unknown };
  if (typeof defaultName !== 'string' || typeof content !== 'string') {
    throw new Error('Invalid file name or content');
  }
  const safeName = path.basename(defaultName).slice(0, 180) || 'export.txt';
  const ext = path.extname(safeName).replace('.', '');

  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save File',
    defaultPath: safeName,
    filters: ext
      ? [
          { name: `${ext.toUpperCase()} File`, extensions: [ext] },
          { name: 'All Files', extensions: ['*'] },
        ]
      : [{ name: 'All Files', extensions: ['*'] }],
  });

  if (result.canceled || !result.filePath) return false;
  await fs.writeFile(result.filePath, content, 'utf-8');
  return true;
});

ipcMain.handle('app:get-version', () => app.getVersion());

ipcMain.handle('theme:sync', (_event, payload: unknown) => {
  if (!payload || typeof payload !== 'object') return;
  const { theme, resolved } = payload as { theme?: unknown; resolved?: unknown };
  if (theme === 'light' || theme === 'dark' || theme === 'system') {
    nativeTheme.themeSource = theme;
  }
  if (mainWindow && !mainWindow.isDestroyed() && (resolved === 'dark' || resolved === 'light')) {
    mainWindow.setTitleBarOverlay({
      color: resolved === 'dark' ? '#000000' : '#ffffff',
      symbolColor: resolved === 'dark' ? '#ffffff' : '#0f172a',
      height: 34,
    });
  }
});

ipcMain.handle('window:action', (_event, action: unknown) => {
  if (!mainWindow || mainWindow.isDestroyed() || typeof action !== 'string') return;
  switch (action) {
    case 'reload':
      mainWindow.webContents.reload();
      break;
    case 'force-reload':
      mainWindow.webContents.reloadIgnoringCache();
      break;
    case 'toggle-devtools':
      if (isDev) mainWindow.webContents.toggleDevTools();
      break;
    case 'zoom-in':
      mainWindow.webContents.setZoomLevel(mainWindow.webContents.getZoomLevel() + 0.5);
      break;
    case 'zoom-out':
      mainWindow.webContents.setZoomLevel(mainWindow.webContents.getZoomLevel() - 0.5);
      break;
    case 'zoom-reset':
      mainWindow.webContents.setZoomLevel(0);
      break;
    case 'toggle-fullscreen':
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      break;
    case 'undo':
      mainWindow.webContents.undo();
      break;
    case 'redo':
      mainWindow.webContents.redo();
      break;
    case 'cut':
      mainWindow.webContents.cut();
      break;
    case 'copy':
      mainWindow.webContents.copy();
      break;
    case 'paste':
      mainWindow.webContents.paste();
      break;
    case 'select-all':
      mainWindow.webContents.selectAll();
      break;
    case 'quit':
      app.quit();
      break;
  }
});

app.whenReady().then(() => {
  if (!isDev) {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [
            "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; worker-src 'self' blob:;",
          ],
        },
      });
    });
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
