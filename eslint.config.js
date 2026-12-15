import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["dist", "dev-dist", "coverage"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat["recommended-latest"],
      reactRefresh.configs.vite,
      prettier,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  // Serverless functions (Vercel) run on Node; the service worker has its own globals.
  {
    files: ["api/**/*.ts"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["src/sw/**/*.ts"],
    languageOptions: { globals: globals.serviceworker },
  },
  // Colors and sizes only through theme.css tokens (AGENTS.md, rule 5).
  {
    files: ["src/components/**/*.{ts,tsx}", "src/pages/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: String.raw`Literal[value=/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|-\[#|-\[rgb/]`,
          message:
            "Use theme.css tokens (bg-surface, text-secondary...). No hex/rgb/arbitrary colors.",
        },
        {
          selector: String.raw`TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|-\[#|-\[rgb/]`,
          message:
            "Use theme.css tokens (bg-surface, text-secondary...). No hex/rgb/arbitrary colors.",
        },
      ],
    },
  },
  // Dumb components: data only through props (AGENTS.md, rule 1).
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "dexie", message: "Components receive data via props only." },
            { name: "dexie-react-hooks", message: "Components receive data via props only." },
          ],
          patterns: [
            {
              group: ["**/data", "**/data/**", "**/mocks", "**/mocks/**"],
              message: "Components receive data via props only. Pages map data to props.",
            },
          ],
        },
      ],
    },
  },
]);
