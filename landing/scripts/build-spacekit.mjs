// Packs a selection of Quaternius' Ultimate Space Kit (CC0) into one GLB:
// https://quaternius.com/packs/ultimatespacekit.html
//
//   node scripts/build-spacekit.mjs <kit folder> <out.glb>
//
// Every picked model becomes one top-level node named after its file, so the
// page can look it up by name. Compression is a separate step (npm run spacekit).
import { Document, NodeIO } from '@gltf-transform/core';
import { mergeDocuments, unpartition, dedup, prune, weld } from '@gltf-transform/functions';
import { getBounds } from '@gltf-transform/core';
import path from 'node:path';
import fs from 'node:fs';

const [kit, out] = process.argv.slice(2);
if (!kit || !out) {
  console.error('usage: node scripts/build-spacekit.mjs <kit folder> <out.glb>');
  process.exit(1);
}

const PICK = {
  Environment: [
    'Planet_1', 'Planet_2', 'Planet_3', 'Planet_4', 'Planet_5', 'Planet_6',
    'Planet_7', 'Planet_8', 'Planet_9', 'Planet_10', 'Planet_11',
    'Rock_1', 'Rock_2', 'Rock_3', 'Rock_4',
    'Tree_Floating_1', 'Tree_Floating_2', 'Tree_Floating_3',
    'Tree_Spiral_1', 'Tree_Light_1', 'Tree_Light_2',
    'Tree_Swirl_1', 'Tree_Blob_1', 'Tree_Lava_1', 'Plant_1', 'Plant_2', 'Plant_3',
    'GeodesicDome',
    // Outposts on the career moons.
    'Roof_Radar', 'Roof_Antenna', 'SolarPanel_Ground',
  ],
  Vehicles: [
    'Spaceship_BarbaraTheBee', 'Spaceship_FernandoTheFlamingo',
    'Spaceship_FinnTheFrog', 'Spaceship_RaeTheRedPanda', 'Rover_Round',
  ],
  Items: ['Pickup_Crate', 'Pickup_Health', 'Pickup_Jar', 'Pickup_KeyCard', 'Pickup_Sphere', 'Pickup_Thunder'],
};
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;

const io = new NodeIO();
const target = new Document();
const scene = target.createScene('Kit');
target.getRoot().setDefaultScene(scene);

for (const [folder, names] of Object.entries(PICK)) {
  for (const name of names) {
    if (only && !only.has(name)) continue;
    const file = path.join(kit, folder, 'GLTF', `${name}.gltf`);
    if (!fs.existsSync(file)) throw new Error(`missing ${file}`);
    const src = await io.read(file);
    for (const a of src.getRoot().listAnimations()) a.dispose(); // static props only
    const srcScene = src.getRoot().getDefaultScene() ?? src.getRoot().listScenes()[0];
    const map = mergeDocuments(target, src);
    const merged = map.get(srcScene);
    const group = target.createNode(name);
    for (const child of merged.listChildren()) group.addChild(child);
    scene.addChild(group);
    merged.dispose();
    const b = getBounds(group);
    const size = b.max.map((v, i) => +(v - b.min[i]).toFixed(2));
    console.log(name.padEnd(30), 'size', size.join(' x '));
  }
}
for (const s of target.getRoot().listScenes()) if (s !== scene) s.dispose();

await target.transform(unpartition(), dedup(), weld(), prune());
await io.write(out, target);
