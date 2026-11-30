import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateResearchQuality,
  findResearchDuplicates,
  findSimilarStories,
  getResearchQualityTier,
  researchResultsToCsv,
} from '../src/shared/similarity.js';
import { DEFAULT_RESEARCH_SOURCES } from '../src/shared/categories.js';
import { ResearchResult } from '../src/shared/types.js';
import { buildDebateSeeds } from '../server/seedDebate.js';
import { buildRomanticSeeds } from '../server/seedRomantic.js';

function makeResearchResult(overrides: Partial<ResearchResult>): ResearchResult {
  return {
    researchId: 'RES-D-0001',
    jobId: 'JOB-1',
    sourceId: 'SRC-REDDIT-GTA6',
    sourceName: 'Reddit r/GTA6',
    sourceUrl: 'https://www.reddit.com/r/GTA6/comments/test-edition-price.html',
    sourceTitle: 'Should players buy the Standard or Ultimate edition of GTA VI?',
    sourceAuthor: 'Editorial',
    sourceDate: '2026-10-01',
    researchDate: '2026-11-10T10:00:00.000Z',
    sourceType: 'media',
    collection: 'debate',
    originalLanguage: 'en',
    sourceExcerpt: 'Excerpt about choosing the right edition before the release.',
    sourceSummary: 'Fans argue whether the Ultimate Edition bonus set is worth 20 extra dollars.',
    mainSituation: 'Фанаты спорят о выборе издания GTA VI: стандарт за 80 долларов или Ultimate за 100.',
    participants: 'Фанаты 29 и 32 лет',
    relationshipType: 'Выбор издания',
    mainConflict: 'Экономия на стандартном издании vs поддержка студии старшим изданием.',
    positionsOfParticipants: 'Он настаивает на стандарте, она предлагает Ultimate с бонусами.',
    emotionalMechanism: 'Раздражение от навязанных бонусов против желания отметить релиз.',
    hiddenExpectation: 'Ожидание, что бонусный набор окупится в онлайн-режиме позже.',
    unexpectedDetail: 'Инициатор стандартного издания сам год платит за игровую подписку.',
    possibleTwist: 'Он соглашается на Ultimate, но при выходе PC-версии переигрывает её заново.',
    readerReactionPotential: 'Высокий спор о справедливости цены.',
    storyMechanic: 'Противоречивое ожидание',
    keywords: ['издание', 'цена', 'предзаказ'],
    researchNotes: 'Тестовая карточка',
    sourceReliability: 'verified_direct',
    analysisStatus: 'completed',
    originalityAssessment: 'Свежий игровой разворот.',
    queueStatus: 'awaiting_review',
    generatedPlot: null,
    quality: null,
    similarityMatches: [],
    duplicateFlag: false,
    ...overrides,
  };
}

test('calculateResearchQuality returns accurate tier labels across thresholds', () => {
  assert.equal(getResearchQualityTier(92), 'Отличная идея');
  assert.equal(getResearchQualityTier(87), 'Хорошая идея');
  assert.equal(getResearchQualityTier(79), 'Требует проверки');
  assert.equal(getResearchQualityTier(65), 'Рекомендуется доработка или отклонение');

  const qDebate = calculateResearchQuality('debate', {
    originality: 92,
    realism: 94,
    specificity: 91,
    emotionalExpressiveness: 90,
    readerInterest: 93,
    diversity: 90,
    discussionPotential: 95,
    mechanicQuality: 92,
    ambiguity: 91,
    bothSidesArgument: 90,
    debatePotential: 94,
  });
  assert.equal(qDebate.tierLabel, 'Отличная идея');
  assert.ok(qDebate.overall >= 90);
});

test('DEFAULT_RESEARCH_SOURCES contains 13 valid system sources', () => {
  assert.equal(DEFAULT_RESEARCH_SOURCES.length, 13);
  const ids = new Set(DEFAULT_RESEARCH_SOURCES.map((s) => s.id));
  assert.equal(ids.size, 13);
  assert.ok(DEFAULT_RESEARCH_SOURCES.every((s) => s.isSystem && s.url.startsWith('https://')));
});

test('findResearchDuplicates catches identical URLs & semantic duplicates while ignoring generic relation words', () => {
  const existingStories = [...buildDebateSeeds(), ...buildRomanticSeeds()];
  const candidateSameUrl = makeResearchResult({
    researchId: 'RES-D-0100',
    sourceUrl: 'http://reddit.com/r/GTA6/comments/test-edition-price.html/',
  });
  const otherQueue = [
    makeResearchResult({
      researchId: 'RES-D-0001',
      sourceUrl: 'https://www.reddit.com/r/GTA6/comments/test-edition-price.html',
    }),
  ];

  const dupMatches = findResearchDuplicates(candidateSameUrl, existingStories, otherQueue, 38);
  assert.ok(dupMatches.length >= 1);
  assert.equal(dupMatches[0].storyId, 'RES-D-0001');
  assert.equal(dupMatches[0].score, 99);

  // Generic English relationship words alone must NOT trigger false positives
  const distinctCandidate = makeResearchResult({
    researchId: 'RES-R-0200',
    collection: 'romantic',
    sourceUrl: 'https://example.org/totally-unique-winter-greenhouse-violin',
    sourceTitle: 'Community fan story about greenhouse violin tuning',
    mainSituation: 'Скрипичный мастер восстанавливает старую скрипку в зимней оранжерее для глухого деда.',
    mainConflict: 'Тихая реставрация семейного инструмента перед юбилеем.',
    emotionalMechanism: 'Благодарность через сохранение звуковой памяти семьи.',
    hiddenExpectation: 'Желание вернуть голос прошлому поколению.',
    unexpectedDetail: 'На обечайке обнаружилась старая дата первой встречи бабушки и дедушки.',
    keywords: ['скрипка', 'оранжерея', 'реставрация'],
  });
  const falsePositiveCheck = findResearchDuplicates(distinctCandidate, existingStories, otherQueue, 38);
  assert.equal(falsePositiveCheck.length, 0);
});

test('researchResultsToCsv includes UTF-8 BOM and properly escaped fields', () => {
  const item = makeResearchResult({
    sourceTitle: 'Title with "quotes", commas',
  });
  const csv = researchResultsToCsv([item]);
  assert.ok(csv.startsWith('\uFEFFresearchId,jobId,'));
  assert.ok(csv.includes('"Title with ""quotes"", commas"'));
});

test('50 starter seed stories have zero internal duplicates across both collections', () => {
  const allSeeds = [...buildDebateSeeds(), ...buildRomanticSeeds()];
  assert.equal(allSeeds.length, 50);

  for (const story of allSeeds) {
    const others = allSeeds.filter((s) => s.id !== story.id);
    const matches = findSimilarStories(story, others, 38, story.id);
    assert.equal(
      matches.length,
      0,
      `Seed story ${story.id} unexpectedly matched ${matches.map((m) => `${m.storyId}(${m.score}%)`).join(', ')}`
    );
  }
});
