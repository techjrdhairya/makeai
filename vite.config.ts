import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  // In development, take the Firebase config from the deployed site.
  server: { proxy: { "/__/firebase/init.json": { target: "https://makeai.web.app", changeOrigin: true } } },
});
