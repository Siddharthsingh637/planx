import { baseConfig } from "@planx/config/eslint/base";

export default [
  ...baseConfig,
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      globals: {
        URL: "readonly",
        console: "readonly",
      },
    },
  },
];
