import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCategoriesForCollection,
  getCollectionLabel,
  getCollectionShortLabel,
} from '../src/shared/categories.js';
import {
  calculateResearchQuality,
  calculateQualityScore,
} from '../src/shared/similarity.js';
import {
  normalizeCollectionKey,
  slugifyCollectionName,
  normalizeAndScoreStory,
  nextStoryId,
} from '../server/storage.js';

const CUSTOM_COLLECTIONS = [
  {
    key: 'draki-v-gta-6',
    name: 'Драки в ГТА 6',
    description: 'драки и конфликты в духе GTA 6',
    categories: ['Уличные драки', 'Драки в баре'],
    createdAt: '2026-12-20T10:00:00.000Z',
  },
];

test('slugifyCollectionName transliterates Cyrillic names into safe keys', () => {
  assert.equal(slugifyCollectionName('Драки в ГТА 6'), 'draki-v-gta-6');
  assert.equal(slugifyCollectionName('Драмы'), 'dramy');
  assert.equal(slugifyCollectionName('!!!'), 'collection');
  assert.equal(slugifyCollectionName('Drives & Races'), 'drives-races');
});

test('normalizeCollectionKey accepts built-ins and safe slugs, rejects the rest', () => {
  assert.equal(normalizeCollectionKey('debate'), 'debate');
  assert.equal(normalizeCollectionKey('romantic'), 'romantic');
  assert.equal(normalizeCollectionKey('draki-v-gta-6'), 'draki-v-gta-6');
  assert.equal(normalizeCollectionKey('Неверный ключ!'), 'debate');
  assert.equal(normalizeCollectionKey(''), 'debate');
});

test('getCategoriesForCollection serves categories of custom collections', () => {
  assert.equal(getCategoriesForCollection('draki-v-gta-6', CUSTOM_COLLECTIONS)[0], 'Уличные драки');
  assert.equal(getCategoriesForCollection('debate')[0], 'Цена игры и издания');
  assert.equal(getCategoriesForCollection('romantic')[0], 'Тёплые моменты игры');
  // Неизвестная коллекция — безопасный фолбэк на категории споров.
  assert.equal(getCategoriesForCollection('unknown-key', CUSTOM_COLLECTIONS)[0], 'Цена игры и издания');
});

test('collection labels resolve built-ins by name and customs by title', () => {
  assert.equal(getCollectionLabel('debate'), 'Кто прав в споре о ГТА 6?');
  assert.equal(getCollectionLabel('draki-v-gta-6', CUSTOM_COLLECTIONS), 'Драки в ГТА 6');
  assert.equal(getCollectionShortLabel('draki-v-gta-6', CUSTOM_COLLECTIONS), 'Драки в ГТА 6');
  assert.equal(getCollectionShortLabel('debate'), 'Споры');
});

test('quality scoring works for custom collections with base criteria only', () => {
  const research = calculateResearchQuality('draki-v-gta-6', {
    originality: 80,
    realism: 85,
    specificity: 82,
    emotionalExpressiveness: 78,
    readerInterest: 84,
    diversity: 76,
    discussionPotential: 80,
    mechanicQuality: 79,
  });
  // Все восемь критериев 0..100 — средний балл не искажается мелкой шкалой.
  assert.equal(research.overall, 81);
  assert.equal(research.tierLabel, 'Требует проверки');

  const story = calculateQualityScore('draki-v-gta-6');
  assert.ok(story.overall >= 75);
});

test('normalizeAndScoreStory keeps valid custom collection keys', () => {
  const story = normalizeAndScoreStory(
    {
      collection: 'draki-v-gta-6',
      title: 'Тестовый сюжет',
      fullPlot: 'Достаточно длинный текст сюжета для проверки нормализации ключа коллекции.',
    },
    [],
    38
  );
  assert.equal(story.collection, 'draki-v-gta-6');

  const stories = [story];
  const nextId = nextStoryId(stories, 'draki-v-gta-6');
  assert.equal(nextId, 'ML-C-0001');
});
