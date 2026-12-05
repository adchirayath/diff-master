import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import fs from 'fs';

function serveWindowsDownloads(): Plugin {
  const handler = (req: { url?: string }, res: { setHeader: (k: string, v: string) => void; end: (b?: unknown) => void }, next: () => void) => {
    const urlPath = req.url?.split('?')[0];
    if (urlPath === '/downloads/DiffMaster-Setup.exe' || urlPath === '/downloads/DiffMaster-Portable.exe') {
      const fileName = path.basename(urlPath);
      const filePath = path.resolve(__dirname, 'release', fileName);
      if (fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Length', String(stat.size));
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        fs.createReadStream(filePath).pipe(res as unknown as NodeJS.WritableStream);
        return;
      }
    }
    next();
  };

  return {
    name: 'serve-windows-downloads',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), serveWindowsDownloads()],
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'monaco-editor': ['monaco-editor'],
          'diff-engine': ['diff'],
          'lucide': ['lucide-react'],
        },
      },
    },
  },
  worker: {
    format: 'es',
  },
});
