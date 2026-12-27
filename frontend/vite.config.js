import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@tiptap')) return 'tiptap';
            if (id.includes('jspdf')) return 'jspdf';
            if (id.includes('firebase')) return 'firebase';
            if (id.includes('lucide-react')) return 'lucide-react';
          }
        },
      },
    },
  },
});