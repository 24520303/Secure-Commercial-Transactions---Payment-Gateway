import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  root: path.resolve(__dirname, 'src'),
  server: {
    port: 5173
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        checkoutPage: path.resolve(__dirname, 'src/checkoutPage/index.html'),
        checkoutSession: path.resolve(__dirname, 'src/checkoutSession/index.html'),
        receiptPage: path.resolve(__dirname, 'src/receiptPage/index.html'),
      }
    }
  }
})
