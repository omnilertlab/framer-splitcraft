// TEMP E2E ONLY — serves the plugin over plain HTTP for a Cloudflare Tunnel.
// Never used for plugin.zip (npm run build uses vite.config.ts + mkcert).
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import framer from "vite-plugin-framer"
export default defineConfig({
  plugins: [react(), framer()],
  server: { host: "0.0.0.0", port: 5173 },
})
