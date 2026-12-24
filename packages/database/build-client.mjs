// Turns src/index.ts into dist/index.js, which is what the running API loads. Run "pnpm --filter @varkaya/database build:client" after changing it.
import { readFileSync, writeFileSync } from "fs";
import ts from "typescript";

const file = (path) => new URL(path, import.meta.url);
const { outputText } = ts.transpileModule(readFileSync(file("src/index.ts"), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } });
writeFileSync(file("dist/index.js"), outputText.replace(/\r\n/g, "\n"));
