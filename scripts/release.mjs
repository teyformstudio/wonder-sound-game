import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {zip,walk,writeLegal} from "./packaging.mjs";
import { createHash } from "node:crypto";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(process.argv[2] || path.join(root, "release"));
if (out === root || out === path.join(root, "dist"))
  throw Error("Choose a separate release directory.");
const tested = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm",["test"],{cwd:root,stdio:"inherit"});
if(tested.status)process.exit(tested.status??1);
const built = spawnSync(
  process.platform === "win32" ? "npm.cmd" : "npm",
  ["run", "build"],
  { cwd: root, stdio: "inherit" },
);
if (built.status) process.exit(built.status ?? 1);
fs.mkdirSync(out, { recursive: true });
const sourceFiles = [
  "README.md",
  "THIRD_PARTY_NOTICES.txt",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "vite.config.ts",
  "index.html",
].map((name) => ({ name, data: fs.readFileSync(path.join(root, name)) }));
for (const folder of ["src", "scripts", "third_party"])
  sourceFiles.push(
    ...walk(path.join(root, folder), folder + "/", (name) =>
      /\/(?:qa|studio-qa)\.tsx?$|\/(?:refinement|light|ui-v2)\.css$|\/assets\/sky\.jpg$/.test(
        name,
      ),
    ),
  );
const sourceZip = zip(sourceFiles);
fs.writeFileSync(path.join(out, "wonder-sound-source.zip"), sourceZip);
writeLegal(root,path.join(root,"dist"));
const entries = walk(path.join(root, "dist"));
const gameZip = zip(entries);
fs.writeFileSync(path.join(out, "wonder-sound-crazygames.zip"), gameZip);
const sums = ["wonder-sound-crazygames.zip", "wonder-sound-source.zip"].map(
  (name) =>
    `${createHash("sha256")
      .update(fs.readFileSync(path.join(out, name)))
      .digest("hex")}  ${name}`,
);
fs.writeFileSync(path.join(out, "SHA256SUMS.txt"), sums.join("\n") + "\n");
console.log(
  JSON.stringify(
    {
      gameFiles: entries.length,
      gameBytes: gameZip.length,
      sourceBytes: sourceZip.length,
      output: out,
    },
    null,
    2,
  ),
);
