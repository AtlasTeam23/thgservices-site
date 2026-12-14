import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  base: '/',
  // inspectAttr() stamps code-path="src/...tsx:line" on every element so an
  // editor can jump from the page to the source. Its README says it only runs
  // under `vite serve`, but the plugin sets no `apply`, so it also ran in
  // `vite build` and shipped source paths in the production bundle. Gate it
  // here: dev server only, never a build.
  plugins: [command === 'serve' ? inspectAttr() : null, react()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
