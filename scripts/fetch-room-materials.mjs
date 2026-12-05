import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const materials = [
  ['poly_wool_herringbone', 'herringbone'],
  ['wood_floor', 'oak-floor'],
];
for (const [id, folder] of materials) {
  const response = await fetch('https://api.polyhaven.com/files/' + id);
  if (!response.ok) throw new Error('Material catalogue failed for ' + id);
  const files = await response.json();
  const destination = path.resolve(
    'public/models/learning-room/optimized/polyhaven/textures',
    folder
  );
  await fs.mkdir(destination, { recursive: true });
  await Promise.all(
    [
      ['Diffuse', 'color'],
      ['nor_gl', 'normal'],
      ['Rough', 'roughness'],
    ].map(async ([channel, filename]) => {
      const source = files[channel]['1k'].jpg;
      const download = await fetch(source.url);
      if (!download.ok) throw new Error('Material download failed for ' + source.url);
      const bytes = Buffer.from(await download.arrayBuffer());
      const compressed = await sharp(bytes)
        .resize(1024, 1024, { fit: 'inside' })
        .jpeg({ quality: channel === 'nor_gl' ? 90 : 82 })
        .toBuffer();
      await fs.writeFile(path.join(destination, filename + '.jpg'), compressed);
    })
  );
  if (folder === 'oak-floor') {
    // Retain the pores and earlywood of the scan in a natural, matt European oak finish.
    await Promise.all([
      sharp(path.join(destination, 'color.jpg'))
        .linear([0.93, 0.97, 1.02], [57, 62, 60])
        .jpeg({ quality: 91 })
        .toFile(path.join(destination, 'hardwax-color.jpg')),
      sharp(path.join(destination, 'roughness.jpg'))
        .linear(0.23, 128)
        .jpeg({ quality: 87 })
        .toFile(path.join(destination, 'hardwax-roughness.jpg')),
    ]);
  }
  console.log('Prepared ' + id + ' at 1K');
}

const wool = await fetch('https://api.polyhaven.com/files/wool_boucle');
if (!wool.ok) throw new Error('Material catalogue failed for wool_boucle');
const woolFiles = await wool.json();
const woolDestination = path.resolve(
  'public/models/learning-room/optimized/polyhaven/textures/wool-boucle'
);
await fs.mkdir(woolDestination, { recursive: true });
await Promise.all(
  [
    ['Diffuse', 'color', 768],
    ['nor_gl', 'normal', 768],
    ['Rough', 'roughness', 384],
  ].map(async ([channel, filename, size]) => {
    const source = woolFiles[channel]['1k'].jpg;
    const download = await fetch(source.url);
    if (!download.ok) throw new Error('Material download failed for ' + source.url);
    const map = sharp(Buffer.from(await download.arrayBuffer())).resize(size, size, {
      fit: 'inside',
      withoutEnlargement: true,
    });
    // Keep the photographed yarn and checker variation in a quieter, neutral rug colour.
    if (filename === 'color') map.greyscale().linear(0.37, 136);
    if (filename === 'roughness') map.greyscale();
    await map
      .webp({ quality: filename === 'normal' ? 91 : 82 })
      .toFile(path.join(woolDestination, filename + '.webp'));
  })
);
console.log('Prepared wool_boucle for the rug');
