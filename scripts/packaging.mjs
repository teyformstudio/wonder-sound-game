import fs from "node:fs";
import path from "node:path";
import {deflateRawSync} from "node:zlib";
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function crc32(data) {
  let c = 0xffffffff;
  for (const b of data) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function zip(entries) {
  const parts = [],
    dir = [];
  let offset = 0;
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const name = Buffer.from(entry.name),
      raw = entry.data,
      packed = deflateRawSync(raw, { level: 9 }),
      crc = crc32(raw),
      header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x800, 6);
    header.writeUInt16LE(8, 8);
    header.writeUInt16LE(33, 12);
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(packed.length, 18);
    header.writeUInt32LE(raw.length, 22);
    header.writeUInt16LE(name.length, 26);
    parts.push(header, name, packed);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(33, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    dir.push(central, name);
    offset += header.length + name.length + packed.length;
  }
  const directory = Buffer.concat(dir),
    end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}
export function walk(folder, prefix = "", skip = () => false) {
  const files = [];
  for (const f of fs.readdirSync(folder, { withFileTypes: true })) {
    const name = prefix + f.name;
    if (f.isSymbolicLink() || skip(name)) continue;
    const full = path.join(folder, f.name);
    if (f.isDirectory()) files.push(...walk(full, name + "/", skip));
    else files.push({ name, data: fs.readFileSync(full) });
  }
  return files;
}

export function writeLegal(root,target){
const legal = path.join(target, "legal");
fs.mkdirSync(legal, { recursive: true });
const componentEntries = ["src/mp3.worker.ts", "package.json", "package-lock.json", "third_party/lamejs-1.2.7-source.tar.gz", "third_party/GPL-3.0.txt", "third_party/LGPL-3.0.txt"].map(name=>({name,data:fs.readFileSync(path.join(root,name))}));
componentEntries.push({name:"REBUILD.txt",data:Buffer.from("Corresponding source for the LGPL MP3 encoder and its worker wrapper. Unpack upstream archive to inspect/modify lamejs. Install matching dependencies with npm ci. Rebuild a replacement worker with: npx esbuild src/mp3.worker.ts --bundle --format=esm --platform=browser --outfile=mp3.worker.js . Replace the MP3 worker referenced by the application with this bundle; modifications for debugging this library are permitted. Full application source is supplied separately to the project owner.\n")});
fs.writeFileSync(path.join(legal, "mp3-encoder-source.zip"), zip(componentEntries));
fs.copyFileSync(
  path.join(root, "THIRD_PARTY_NOTICES.txt"),
  path.join(legal, "THIRD_PARTY_NOTICES.txt"),
);
for (const name of ["GPL-3.0.txt", "LGPL-3.0.txt"])
  fs.copyFileSync(path.join(root, "third_party", name), path.join(legal, name));
}
