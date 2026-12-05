import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const svgPath = path.resolve('public/favicon.svg');
const buildDir = path.resolve('build');
fs.mkdirSync(buildDir, { recursive: true });

const svgBuffer = fs.readFileSync(svgPath);
const png256 = await sharp(svgBuffer).resize(256, 256).png().toBuffer();
fs.writeFileSync(path.join(buildDir, 'icon.png'), png256);

// Build a valid single-image 256x256 PNG-compressed Windows .ico file
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type 1 = ICO
header.writeUInt16LE(1, 4); // count = 1

const entry = Buffer.alloc(16);
entry.writeUInt8(0, 0); // 0 means 256px
entry.writeUInt8(0, 1); // 0 means 256px
entry.writeUInt8(0, 2); // color palette
entry.writeUInt8(0, 3); // reserved
entry.writeUInt16LE(1, 4); // color planes
entry.writeUInt16LE(32, 6); // bits per pixel
entry.writeUInt32LE(png256.length, 8); // size of image data
entry.writeUInt32LE(6 + 16, 12); // offset of image data

const icoBuffer = Buffer.concat([header, entry, png256]);
fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuffer);

console.log('Generated build/icon.png and build/icon.ico successfully.');
