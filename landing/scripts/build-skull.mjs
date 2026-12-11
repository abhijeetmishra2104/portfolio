// Prepares the skull for the work section from Khronos' "ScatteringSkull"
// sample (Vladimir Petkovic, CC0):
// https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/ScatteringSkull
//
//   node scripts/build-skull.mjs <ScatteringSkull.glb> <out.glb>
//
// Only the shape is kept: the page draws it with its own shader, so the
// material, UVs and tangents go, and the mesh is simplified. Compression is a
// separate step (npm run skull).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const [src, out] = process.argv.slice(2);
if (!src || !out) {
  console.error('usage: node scripts/build-skull.mjs <ScatteringSkull.glb> <out.glb>');
  process.exit(1);
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const root = doc.getRoot();

for (const ext of root.listExtensionsUsed()) ext.dispose();
for (const mesh of root.listMeshes())
  for (const prim of mesh.listPrimitives()) {
    for (const sem of prim.listSemantics()) if (sem !== 'POSITION' && sem !== 'NORMAL') prim.getAttribute(sem).dispose();
    prim.setMaterial(null);
  }
for (const m of root.listMaterials()) m.dispose();
for (const t of root.listTextures()) t.dispose();
root.getAsset().extras = { source: 'Khronos glTF-Sample-Assets ScatteringSkull, Vladimir Petkovic, CC0-1.0' };

await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.3, error: 0.0008 }), dedup(), prune());

for (const mesh of root.listMeshes())
  for (const prim of mesh.listPrimitives())
    console.log(`${mesh.getName()}: ${prim.getAttribute('POSITION').getCount()} vertices, ${prim.getIndices().getCount() / 3} triangles`);
await io.write(out, doc);
