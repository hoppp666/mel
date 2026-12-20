import {
  CollectionType,
  DatabaseFile,
  PendingBatch,
  StagedStoryCandidate,
  StoryPlot,
} from '../src/shared/types.js';
import { getCategoriesForCollection, getCollectionLabel, PLOT_MECHANICS } from '../src/shared/categories.js';
import {
  buildSemanticFingerprint,
  calculateQualityScore,
  findSimilarStories,
} from '../src/shared/similarity.js';
import { sanitizeKramarovskyDashes } from '../src/shared/contentUtils.js';
import {
  callChatCompletionJson,
  formatAiError,
} from './aiClient.js';

interface RawGeneratedItem {
  category?: string;
  subcategory?: string;
  title?: string;
  shortDescription?: string;
  fullPlot?: string;
  participants?: string;
  setting?: string;
  coreConflictOrAction?: string;
  sideAPosition?: string;
  sideBPosition?: string;
  emotionalMechanism?: string;
  hiddenExpectation?: string;
  unexpectedNuance?: string;
  possibleTwist?: string;
  mainTriggerQuestion?: string;
  additionalQuestions?: string[];
  keywords?: string[];
  ideaSource?: string;
  mainTheme?: string;
  plotMechanic?: string;
  uniqueDetails?: string;
  sourceAnalysisNote?: string;
  qualityBreakdown?: {
    originality?: number;
    realism?: number;
    emotionalDepth?: number;
    engagement?: number;
    discussionPotential?: number;
    specificity?: number;
    variability?: number;
    ambiguity?: number;
    bothSidesStrength?: number;
    contradictionPower?: number;
    warmth?: number;
    relatability?: number;
    smallDetailPower?: number;
    naturalness?: number;
  };
  editorialNote?: string;
}

function selectBalancedCategories(
  collection: CollectionType,
  db: DatabaseFile,
  categoryFocus: string
): string[] {
  const allCats = [
    ...getCategoriesForCollection(collection, db.customCollections),
    ...db.customCategories.filter((c) => c.collection === collection).map((c) => c.name),
  ];
  if (categoryFocus && categoryFocus !== 'balanced') {
    return [categoryFocus];
  }

  const counts = new Map<string, number>();
  for (const c of allCats) counts.set(c, 0);
  for (const s of db.stories) {
    if (s.collection === collection && s.verificationStatus !== 'rejected') {
      counts.set(s.category, (counts.get(s.category) || 0) + 1);
    }
  }
  return [...allCats]
    .sort((a, b) => (counts.get(a) || 0) - (counts.get(b) || 0))
    .slice(0, 12);
}

function buildExistingContextSummary(stories: StoryPlot[], collection: CollectionType): string {
  const recent = stories
    .filter((s) => s.collection === collection && s.verificationStatus !== 'rejected')
    .slice(-90);
  if (recent.length === 0) return 'База пока пуста.';
  return recent
    .map((s) => `- [${s.id}] ${s.title} | Тема: ${s.mainTheme} | Механика: ${s.plotMechanic}`)
    .join('\n');
}

export async function generateStoryBatch(params: {
  db: DatabaseFile;
  batchNumber: number;
  collection: CollectionType;
  categoryFocus: string;
  count: number;
  searchMode: 'original' | 'web_search';
}): Promise<PendingBatch> {
  const { db, batchNumber, collection, categoryFocus, count, searchMode } = params;

  const targetCategories = selectBalancedCategories(collection, db, categoryFocus);
  const existingSummary = buildExistingContextSummary(db.stories, collection);

  const collectionGuide =
    collection === 'debate'
      ? `Коллекция A «Кто прав в споре о ГТА 6?» — неоднозначные споры и дилеммы вокруг Grand Theft Auto VI и фанатов Rockstar, где аргументы есть у обеих сторон (не создавай очевидного злодея и идеальную жертву).`
      : collection === 'romantic'
        ? `Коллекция B «Тёплые истории фанатов» — конкретные живые сцены вокруг релиза, ожидания и игровых вечеров: маленькие поступки поддержки и узнаваемые детали (без шаблонных цитат и приторности).`
        : `Коллекция «${getCollectionLabel(collection, db.customCollections)}» — конкретные жизненные сцены по темам этой коллекции, похожие на реальные ситуации в GTA 6 и вокруг неё, в фирменном живом стиле GTA6_DEBATES (без канцелярита и штампов).`;

  const promptText = `Ты — старший редактор базы сюжетных основ GTA6_DEBATES для Яндекс Дзена.
Задача: сгенерировать ровно ${count} уникальных сюжетных основ (НЕ готовых статей) на русском языке, без канцелярита и без длинных тире (—/–).
${collectionGuide}

Приоритетные категории для баланса базы: ${targetCategories.join(', ')}.
Допустимые сюжетные механики: ${PLOT_MECHANICS.join(', ')}.

СТРОГО НЕ ПОВТОРЯЙ уже существующие сюжеты из базы (последние записи):
${existingSummary}

${
  searchMode === 'web_search'
    ? 'Опирайся на характерные реальные споры и события из зарубежных игровых сообществ (Reddit r/GTA6, GTAForums, колонки IGN и PC Gamer о Grand Theft Auto VI) и переосмысли найденные механики в самостоятельные русские сюжеты без копирования текста и без выдумывания фейковых URL.'
    : 'Генерируй оригинальные споры и бытовые ситуации вокруг ГТА 6 с конкретными деталями, возрастами участников и скрытой мотивацией.'
}

Верни JSON-объект вида {"items": [...]}, где в массиве "items" ровно ${count} элементов со следующими полями у каждого элемента:
category, subcategory, title, shortDescription, fullPlot, participants, setting, coreConflictOrAction, sideAPosition, sideBPosition, emotionalMechanism, hiddenExpectation, unexpectedNuance, possibleTwist, mainTriggerQuestion, additionalQuestions (массив 2 вопросов), keywords (массив 4-5 слов), mainTheme, plotMechanic, uniqueDetails, sourceAnalysisNote, editorialNote, qualityBreakdown (originality, realism, emotionalDepth, engagement, discussionPotential, specificity, variability).`;

  try {
    const response = await callChatCompletionJson<{ items?: RawGeneratedItem[] } | RawGeneratedItem[]>({
      systemInstruction:
        'Ты — старший редактор базы сюжетных основ GTA6_DEBATES. Возвращай строго валидный JSON вида {"items": [...]}.',
      userPrompt: promptText,
      temperature: 0.78,
      maxTokens: 4096,
      timeoutMs: 65_000,
    });

    const rawItems = Array.isArray(response)
      ? response
      : Array.isArray(response?.items)
        ? response.items
        : [];

    const now = new Date().toISOString();
    const candidates: StagedStoryCandidate[] = [];
    const accumulatedPool: StoryPlot[] = [...db.stories];

    rawItems.slice(0, count).forEach((item, idx) => {
      const quality = calculateQualityScore(collection, item.qualityBreakdown, item.editorialNote);
      const baseCandidate: StagedStoryCandidate = {
        candidateId: `CAND-${batchNumber}-${idx + 1}-${Date.now().toString(36)}`,
        id: `STAGE-${batchNumber}-${idx + 1}`,
        collection,
        category: item.category || targetCategories[idx % targetCategories.length] || 'Цена игры и издания',
        subcategory: item.subcategory || 'Игровая ситуация',
        title: sanitizeKramarovskyDashes(item.title || `Сюжет #${idx + 1}`),
        shortDescription: sanitizeKramarovskyDashes(item.shortDescription || ''),
        fullPlot: sanitizeKramarovskyDashes(item.fullPlot || ''),
        participants: item.participants || 'Фанаты ГТА',
        setting: item.setting || 'Игровая обстановка',
        coreConflictOrAction: sanitizeKramarovskyDashes(item.coreConflictOrAction || ''),
        sideAPosition: sanitizeKramarovskyDashes(item.sideAPosition || ''),
        sideBPosition: sanitizeKramarovskyDashes(item.sideBPosition || ''),
        emotionalMechanism: item.emotionalMechanism || '',
        hiddenExpectation: item.hiddenExpectation || '',
        unexpectedNuance: item.unexpectedNuance || '',
        possibleTwist: item.possibleTwist || '',
        mainTriggerQuestion: sanitizeKramarovskyDashes(item.mainTriggerQuestion || ''),
        additionalQuestions: Array.isArray(item.additionalQuestions) ? item.additionalQuestions : [],
        keywords: Array.isArray(item.keywords) ? item.keywords : [],
        ideaSource:
          searchMode === 'web_search'
            ? `Переосмысление зарубежной механики (Gemini / GigaChat, Партия #${batchNumber})`
            : `Оригинальная генерация GTA6_DEBATES (Gemini / GigaChat, Партия #${batchNumber})`,
        sourceUrl: '',
        originType: 'original',
        createdAt: now,
        verificationStatus: 'pending',
        usageStatus: 'unused',
        semanticFingerprint: '',
        mainTheme: item.mainTheme || item.title || '',
        plotMechanic: item.plotMechanic || 'Неожиданный конфликт ценностей',
        uniqueDetails: item.uniqueDetails || item.unexpectedNuance || '',
        sourceAnalysisNote:
          item.sourceAnalysisNote ||
          'Сгенерировано через Gemini API (с резервом свободных моделей и GigaChat).',
        batchNumber,
        quality,
        similarityMatches: [],
        duplicateFlag: false,
        decision: quality.overall >= db.settings.minQualityScore ? 'approved' : 'needs_revision',
      };

      baseCandidate.semanticFingerprint = buildSemanticFingerprint(baseCandidate);
      const matches = findSimilarStories(
        baseCandidate,
        accumulatedPool,
        db.settings.similarityThreshold
      );
      baseCandidate.similarityMatches = matches;
      baseCandidate.duplicateFlag = matches.length > 0;
      if (baseCandidate.duplicateFlag) {
        baseCandidate.decision = 'needs_revision';
      }

      accumulatedPool.push(baseCandidate);
      candidates.push(baseCandidate);
    });

    return {
      batchNumber,
      collection,
      categoryFocus: categoryFocus || 'balanced',
      searchMode,
      createdAt: now,
      candidates,
    };
  } catch (err) {
    throw formatAiError(err);
  }
}
