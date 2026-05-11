import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: { overlay: false },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  esbuild: {
    // Strip console/debugger in production for smaller, faster bundles
    drop: mode === "production" ? ["console", "debugger"] : [],
    legalComments: "none",
  },
  build: {
    rollupOptions: {
      output: {
        // Function-form manual chunks: bucket every node_module so heavy
        // libraries never end up inside route chunks. Keeps initial JS tiny
        // and lets the browser cache vendor code across deploys.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;

          // React core — needed on every page, ship as one tiny chunk
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/.test(id)) {
            return "vendor-react";
          }
          if (id.includes("@tanstack/react-query")) return "vendor-query";
          if (id.includes("@supabase")) return "vendor-supabase";

          // Radix UI — many small packages, group them
          if (id.includes("@radix-ui")) return "vendor-radix";

          // i18n
          if (/[\\/](i18next|react-i18next)/.test(id)) return "vendor-i18n";

          // Animation
          if (id.includes("framer-motion") || id.includes("motion-dom") || id.includes("motion-utils")) {
            return "vendor-motion";
          }

          // Charts — only on stats pages
          if (id.includes("recharts") || id.includes("d3-")) return "vendor-charts";

          // Math rendering
          if (id.includes("katex") || id.includes("mathml-to-latex")) return "vendor-math";

          // Markdown
          if (id.includes("react-markdown") || id.includes("remark") || id.includes("rehype") || id.includes("micromark") || id.includes("mdast") || id.includes("hast")) {
            return "vendor-markdown";
          }

          // Heavy export / document tooling — used on board export, PDFs
          if (id.includes("pdfjs-dist") || id.includes("jspdf") || id.includes("jszip") || id.includes("html-to-image")) {
            return "vendor-docs";
          }

          // Whiteboard / drawing
          if (id.includes("perfect-freehand") || id.includes("react-rnd") || id.includes("react-resizable-panels")) {
            return "vendor-board";
          }

          // Media
          if (id.includes("hls.js")) return "vendor-media";

          // Games
          if (id.includes("chess.js")) return "vendor-games";

          // Forms / validation
          if (id.includes("react-hook-form") || id.includes("@hookform") || id.includes("zod")) {
            return "vendor-forms";
          }

          // Date utilities
          if (id.includes("date-fns") || id.includes("react-day-picker")) return "vendor-dates";

          // Lucide icons — large, ship separately so it caches
          if (id.includes("lucide-react")) return "vendor-icons";

          // UI utilities
          if (/[\\/](clsx|tailwind-merge|class-variance-authority|tailwindcss-animate)[\\/]/.test(id)) {
            return "vendor-ui-utils";
          }

          // Carousel / cmdk / vaul / sonner / input-otp / embla — small UX libs
          if (id.includes("embla-carousel") || id.includes("cmdk") || id.includes("vaul") || id.includes("sonner") || id.includes("input-otp")) {
            return "vendor-ui-extras";
          }

          // Sanitization / confetti / misc
          if (id.includes("dompurify") || id.includes("canvas-confetti") || id.includes("idb-keyval") || id.includes("zustand")) {
            return "vendor-misc";
          }

          // Default: bucket the rest of node_modules into a single vendor chunk
          return "vendor";
        },
        chunkFileNames: "assets/[name]-[hash].js",
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash].[ext]",
      },
    },
    minify: "esbuild",
    sourcemap: false,
    target: "es2020",
    cssCodeSplit: true,
    cssMinify: "lightningcss" in {} ? "lightningcss" : "esbuild",
    chunkSizeWarningLimit: 600,
    reportCompressedSize: false,
    // Reduce module preload polyfill weight in modern browsers
    modulePreload: { polyfill: false },
    commonjsOptions: { transformMixedEsModules: true },
    assetsInlineLimit: 4096,
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-router-dom",
      "@tanstack/react-query",
      "framer-motion",
      "@supabase/supabase-js",
      "clsx",
      "tailwind-merge",
    ],
  },
}));
