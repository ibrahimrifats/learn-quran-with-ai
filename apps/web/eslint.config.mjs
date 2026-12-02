import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Architecture fitness functions: the layer rules from docs/architecture.md,
// enforced by lint, so no contributor (human or AI) can quietly break them.
const DATA_ACCESS = [
  { group: ["@supabase/*"], message: "UI never talks to the database directly: use `services` (src/data/services.ts)." },
  { group: ["@/lib/supabase/server"], message: "Server Supabase clients belong in src/lib loaders, behind a port." },
  {
    group: ["@/lib/quran-data/translation-loader", "@/lib/quran-data/surah-index", "@/lib/quran-data/tafseer-source", "@/lib/quran-data/data-source"],
    message: "Read Quran data through `services` so the source can change without touching UI.",
  },
  { group: ["node:fs", "fs"], message: "No file system access from UI code." },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Pages and components depend on ports (services), never on data sources.
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
    ignores: ["src/app/api/**"],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", { patterns: DATA_ACCESS.map((rule) => ({ ...rule, allowTypeImports: true })) }],
    },
  },
  {
    // Adapters are plain classes: no framework, no UI, sources injected.
    files: ["src/data/adapters/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["next", "next/*", "react", "react-dom"], message: "Adapters stay framework-free so they can be tested and reused." },
            { group: ["@/components/*"], message: "Adapters never depend on UI." },
            { group: ["@/lib/supabase/*"], message: "Inject data sources through the constructor instead." },
          ],
        },
      ],
    },
  },
  {
    // Shared library code never depends on UI components.
    files: ["src/lib/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", { patterns: [{ group: ["@/components/*"], message: "src/lib must not import UI." }] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
