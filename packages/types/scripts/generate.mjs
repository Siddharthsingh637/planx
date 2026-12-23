import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";

const __dirname = dirname(fileURLToPath(import.meta.url));
const schemaPath = resolve(__dirname, "../../../apps/api/openapi.json");
const outPath = resolve(__dirname, "../src/generated/api.d.ts");

if (!existsSync(schemaPath)) {
  throw new Error(
    `OpenAPI schema not found at ${schemaPath}. Run "pnpm --filter @planx/api openapi" first.`,
  );
}

const ast = await openapiTS(new URL(`file://${schemaPath}`));
const header =
  "/**\n * This file was auto-generated from apps/api/openapi.json.\n * Do not edit manually. Run `pnpm generate:types` to regenerate.\n */\n\n";
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, header + astToString(ast), "utf8");
console.log(`Generated API types at ${outPath}`);
