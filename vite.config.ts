import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  build: {
    target: 'chrome108',
    cssTarget: 'chrome108',
    assetsDir: './',
    rollupOptions: {
      input: {
        main: './index.html',
      },
    },
    chunkSizeWarningLimit: 1024
  },
  resolve: {
    alias: [
      {
        find: '~',
        replacement: path.resolve(import.meta.dirname, './src/'),
      },
    ],
  }
})
