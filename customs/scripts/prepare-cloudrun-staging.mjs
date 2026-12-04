import { cp, mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const sourceRoot = path.resolve(scriptDir, "..");
const stagingRoot = path.join(sourceRoot, ".cloudrun-staging");

const requiredFiles = [
  "Dockerfile",
  ".dockerignore",
  "cloudbaserc.json",
  "package.json",
  "package-lock.json",
  "next.config.ts",
  "tsconfig.json",
  "postcss.config.mjs",
  "eslint.config.mjs",
  "next-env.d.ts",
];
const optionalDirs = ["src", "public"];

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function assertNoEnvironmentFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".env")) {
      throw new Error(`Refusing to stage environment file: ${entry.name}`);
    }
    if (entry.isDirectory()) {
      await assertNoEnvironmentFiles(path.join(dir, entry.name));
    }
  }
}

await rm(stagingRoot, { recursive: true, force: true });
await mkdir(stagingRoot, { recursive: true });

for (const file of requiredFiles) {
  const source = path.join(sourceRoot, file);
  if (!(await exists(source))) {
    throw new Error(`Required CloudRun input is missing: ${file}`);
  }
  await cp(source, path.join(stagingRoot, file));
}

for (const dir of optionalDirs) {
  const source = path.join(sourceRoot, dir);
  if (await exists(source)) {
    await cp(source, path.join(stagingRoot, dir), { recursive: true });
  }
}

await assertNoEnvironmentFiles(stagingRoot);
console.log(JSON.stringify({ ok: true, stagingRoot }));
