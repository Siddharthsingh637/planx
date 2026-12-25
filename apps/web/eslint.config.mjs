import { baseConfig } from "@planx/config/eslint/base";

export default [
  ...baseConfig,
  {
    ignores: ["next-env.d.ts", ".next/**", ".next-dev/**"],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      globals: {
        document: "readonly",
        window: "readonly",
        navigator: "readonly",
        fetch: "readonly",
        process: "readonly",
        console: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
        requestAnimationFrame: "readonly",
        cancelAnimationFrame: "readonly",
        SpeechSynthesisUtterance: "readonly",
        HTMLElement: "readonly",
        HTMLDivElement: "readonly",
        HTMLInputElement: "readonly",
        HTMLButtonElement: "readonly",
        SVGPathElement: "readonly",
        KeyboardEvent: "readonly",
        PointerEvent: "readonly",
        FormEvent: "readonly",
        Date: "readonly",
        Intl: "readonly",
      },
    },
  },
  {
    files: ["tests/**/*.mjs"],
    languageOptions: {
      globals: {
        URL: "readonly",
      },
    },
  },
];
