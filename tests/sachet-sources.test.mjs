import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fieldPaths, guessPath, lotData, sachetFields } from '../config/sachetSources.ts';

test('les champs d’un lot sont proposés et convertis pour le sachet', () => {
  const row = {
    id: 32,
    variete: { id: 7, Nom: 'Coco', Description: '<p>Bonne&nbsp;saveur</p>' },
    producteur: { id: 2, nom_producteur: 'Durand', prenom_producteur: 'Marie' },
    tests: [{ TG: 0 }],
  };
  const paths = fieldPaths([row]);
  const map = {};
  for (const field of sachetFields) {
    const path = guessPath(paths, field.hints);
    if (path) map[field.key] = path;
  }
  assert.equal(map.lot, 'id');
  assert.equal(map.variete, 'variete.Nom');
  assert.equal(map.germination, 'tests.TG');
  const data = lotData(row, { ...map, famille: 'variete.Famille.Famille' });
  assert.equal(data.producteur, 'Marie Durand');
  assert.equal(data.description, 'Bonne saveur');
  assert.equal(data.germination, '0');
  assert.equal(data.famille, '');
});
