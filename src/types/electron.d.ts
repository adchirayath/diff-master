export interface ElectronOpenFileResult {
  name: string;
  path: string;
  size: number;
  content: string;
}

export interface ElectronAPI {
  isElectron: boolean;
  openFileDialog: () => Promise<ElectronOpenFileResult | null>;
  saveFileDialog: (defaultName: string, content: string) => Promise<boolean>;
  getAppVersion: () => Promise<string>;
  syncTheme: (payload: { theme: 'light' | 'dark' | 'system'; resolved: 'light' | 'dark' }) => Promise<void>;
  runWindowAction: (action: string) => Promise<void>;
  onMenuNavigate: (callback: (route: string) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
