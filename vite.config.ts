import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

const STAR_SHADER_MODULES = [
  "black-hole-dropzone",
  "binary-transfer",
  "hyperspace-warp",
  "celestial-globe",
  "saturn-ring-gauge",
  "solar-orb",
  "starfield",
  "aurora-curtain",
  "deep-space-shader",
  "meteor-shower",
  "spacetime-grid",
  "comet-scroll-track",
  "orrery-schedule",
  "eclipse-corona",
];

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("?raw")) {
            return undefined;
          }
          if (id.includes("node_modules/react/") || id.includes("node_modules/react-dom/")) {
            return "vendor-react";
          }
          if (id.includes("node_modules/motion/")) {
            return "vendor-motion";
          }
          if (id.includes("node_modules/lucide-react/")) {
            return "vendor-icons";
          }
          if (
            id.includes("/src/components/star-ui/") &&
            STAR_SHADER_MODULES.some((name) => id.endsWith(`/star-ui/${name}.tsx`))
          ) {
            return "star-ui-shaders";
          }
          if (
            id.includes("/src/components/star-ui/star-node-card") ||
            id.includes("/src/components/star-ui/star-node-canvas") ||
            id.includes("/src/components/star-ui/star-node-presets") ||
            id.includes("/src/components/star-ui/star-node-cosmos")
          ) {
            return "star-node-core";
          }
          if (id.includes("/src/showcase/registry-p11-nodes")) {
            return "showcase-p11-nodes";
          }
          if (id.includes("/src/showcase/registry-p9")) {
            return "showcase-p9";
          }
          if (id.includes("/src/showcase/registry-p7")) {
            return "showcase-p7";
          }
          if (id.includes("/src/showcase/registry-p6")) {
            return "showcase-p6";
          }
          if (id.includes("/src/showcase/registry-p3")) {
            return "showcase-p3";
          }
          if (id.includes("/src/showcase/registry-p2")) {
            return "showcase-p2";
          }
          if (id.includes("/src/showcase/registry-p1")) {
            return "showcase-p1";
          }
          if (id.includes("/src/showcase/registry-p0")) {
            return "showcase-p0";
          }
          if (id.includes("/src/showcase/registry")) {
            return "showcase-core";
          }
          return undefined;
        },
      },
    },
  },
});
