import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import test from 'node:test';

const dictionaries = new URL('../src/dictionaries/', import.meta.url);
const publicDirectory = new URL('../public/', import.meta.url);

async function guideImages(file) {
  const { cities } = JSON.parse(await readFile(new URL(file, dictionaries), 'utf8'));
  return Object.fromEntries(Object.entries(cities).map(([id, city]) => [id, {
    hero: city.image,
    attractions: city.attractions.map(attraction => attraction.image),
    foods: city.foods.map(food => food.image),
  }]));
}

test('every localized guide shares real, non-placeholder images', async () => {
  const files = (await readdir(dictionaries)).filter(file => file.endsWith('.json'));
  const reference = await guideImages('en.json');

  for (const file of files) {
    assert.deepEqual(await guideImages(file), reference, `${file} uses the shared image paths`);
  }

  const paths = new Set(Object.values(reference).flatMap(({ hero, attractions, foods }) => [
    hero, ...attractions, ...foods,
  ]));

  for (const path of paths) {
    assert.match(path, /^\/images\/[^?#]+$/);
    assert.notEqual(path, '/images/empty.png', 'guide data must supply a content image');
    const image = await stat(new URL(path.slice(1), publicDirectory));
    assert.ok(image.isFile() && image.size > 0, `${path} is a nonempty public file`);
  }
});
