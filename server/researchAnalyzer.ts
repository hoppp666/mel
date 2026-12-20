import {
  CollectionType,
  ResearchGeneratedPlotDraft,
  ResearchQualityScore,
  ResearchResult,
  ResearchSource,
} from '../src/shared/types.js';
import { getCategoriesForCollection, getCollectionLabel, PLOT_MECHANICS } from '../src/shared/categories.js';
import { calculateResearchQuality } from '../src/shared/similarity.js';
import { sanitizeKramarovskyDashes } from '../src/shared/contentUtils.js';
import { loadDatabase } from './storage.js';
import {
  callChatCompletionJson,
  formatAiError,
} from './aiClient.js';

export interface GroundingLead {
  url: string;
  title: string;
  excerpt: string;
  sourceId: string;
  sourceName: string;
}

export async function searchForeignLeadsWithGrounding(_params: {
  collection: CollectionType;
  sources: ResearchSource[];
  categoryFocus: string;
  limit: number;
  signal?: AbortSignal;
}): Promise<GroundingLead[]> {
  // Direct verified RSS/public feeds in researchSources.ts provide primary leads reliably without wasting AI quota.
  return [];
}

export async function analyzeAndTransformResearchItem(params: {
  item: ResearchResult;
  depth: 'standard' | 'deep';
  generateIdea: boolean;
  signal?: AbortSignal;
}): Promise<{
  analysis: Partial<ResearchResult>;
  generatedPlot: ResearchGeneratedPlotDraft | null;
  quality: ResearchQualityScore;
}> {
  const { item, depth, generateIdea, signal } = params;
  const db = loadDatabase();
  const categories = getCategoriesForCollection(item.collection, db.customCollections);
  const collectionName = getCollectionLabel(item.collection, db.customCollections);

  // Критерии качества зависят от коллекции: у споров и тёплых историй свои,
  // у пользовательских коллекций — только базовые восемь (все по шкале 0..100).
  const collectionCriteria =
    item.collection === 'debate'
      ? `    "ambiguity": 0..100,
    "bothSidesArgument": 0..100,
    "debatePotential": 0..100,
`
      : item.collection === 'romantic'
        ? `    "warmth": 0..100,
    "naturalness": 0..100,
    "detailStrength": 0..100,
    "relatability": 0..100,
    "antiSaccharine": 0..100,
`
        : '';

  const systemInstruction = `Ты — исследователь зарубежного игрового контента и сценарист базы GTA6_DEBATES.
Отвечай строго валидным JSON-объектом. Не выдумывай факты исходного материала, даты, авторов или цитаты.
Пиши живым русским языком, без канцелярита и без длинных тире (—/–) в сюжетных описаниях.`;

  const prompt = `Проанализируй найденный игровой материал строго на основе приведённых фактов.
Разделяй:
1) Фактический пересказ материала (sourceSummary, mainSituation, participants, relationshipType, mainConflict, positionsOfParticipants).
2) Аналитические выводы (emotionalMechanism, hiddenExpectation, unexpectedDetail, possibleTwist, readerReactionPotential, storyMechanic, originalityAssessment, researchNotes).
${
  generateIdea
    ? `3) Создай самостоятельную русскую сюжетную заготовку (generatedPlot) для коллекции "${collectionName}", переосмыслив механику в новых российских игровых и бытовых обстоятельствах (без перевода и без копирования текста).
Допустимые категории: ${categories.slice(0, 30).join(', ')}.
Допустимые механики: ${PLOT_MECHANICS.join(', ')}.`
    : 'Поле generatedPlot верни как null.'
}

Исходный материал:
- Источник: ${item.sourceName} (${item.sourceUrl})
- Заголовок: ${item.sourceTitle}
- Автор (если известен): ${item.sourceAuthor || 'unknown'}
- Дата (если известна): ${item.sourceDate || 'unknown'}
- Выдержка: ${item.sourceExcerpt || item.sourceSummary || item.sourceTitle}
- Глубина разбора: ${depth}

Верни JSON-объект со структурой:
{
  "sourceSummary": "...",
  "mainSituation": "...",
  "participants": "...",
  "relationshipType": "...",
  "mainConflict": "...",
  "positionsOfParticipants": "...",
  "emotionalMechanism": "...",
  "hiddenExpectation": "...",
  "unexpectedDetail": "...",
  "possibleTwist": "...",
  "readerReactionPotential": "...",
  "storyMechanic": "...",
  "keywords": ["..."],
  "researchNotes": "...",
  "originalityAssessment": "...",
  "qualityExplanation": "...",
  "qualityBreakdown": {
    "originality": 0..100,
    "realism": 0..100,
    "specificity": 0..100,
    "emotionalExpressiveness": 0..100,
    "readerInterest": 0..100,
    "diversity": 0..100,
    "discussionPotential": 0..100,
    "mechanicQuality": 0..100,
${collectionCriteria}  },
  "generatedPlot": ${
    generateIdea
      ? `{
    "category": "...",
    "subcategory": "...",
    "title": "...",
    "shortDescription": "...",
    "fullPlot": "...",
    "participants": "...",
    "setting": "...",
    "coreConflictOrAction": "...",
    "sideAPosition": "...",
    "sideBPosition": "...",
    "emotionalMechanism": "...",
    "hiddenExpectation": "...",
    "unexpectedNuance": "...",
    "possibleTwist": "...",
    "mainTriggerQuestion": "...",
    "additionalQuestions": ["...", "..."],
    "keywords": ["..."],
    "mainTheme": "...",
    "plotMechanic": "...",
    "uniqueDetails": "..."
  }`
      : 'null'
  }
}`;

  try {
    const parsed = await callChatCompletionJson<{
      sourceSummary?: string;
      mainSituation?: string;
      participants?: string;
      relationshipType?: string;
      mainConflict?: string;
      positionsOfParticipants?: string;
      emotionalMechanism?: string;
      hiddenExpectation?: string;
      unexpectedDetail?: string;
      possibleTwist?: string;
      readerReactionPotential?: string;
      storyMechanic?: string;
      keywords?: string[];
      researchNotes?: string;
      originalityAssessment?: string;
      qualityExplanation?: string;
      qualityBreakdown?: ResearchQualityScore['breakdown'];
      generatedPlot?: ResearchGeneratedPlotDraft | null;
    }>({
      systemInstruction,
      userPrompt: prompt,
      temperature: 0.45,
      maxTokens: 3200,
      timeoutMs: 60_000,
      signal,
    });

    const quality = calculateResearchQuality(
      item.collection,
      parsed.qualityBreakdown,
      parsed.qualityExplanation
    );

    const gp = generateIdea && parsed.generatedPlot?.title
      ? {
          ...parsed.generatedPlot,
          title: sanitizeKramarovskyDashes(parsed.generatedPlot.title),
          shortDescription: sanitizeKramarovskyDashes(parsed.generatedPlot.shortDescription || ''),
          fullPlot: sanitizeKramarovskyDashes(parsed.generatedPlot.fullPlot || ''),
          mainTriggerQuestion: sanitizeKramarovskyDashes(parsed.generatedPlot.mainTriggerQuestion || ''),
        }
      : null;

    return {
      analysis: {
        sourceSummary: parsed.sourceSummary || item.sourceExcerpt,
        mainSituation: parsed.mainSituation || item.sourceTitle,
        participants: parsed.participants || 'unknown',
        relationshipType: parsed.relationshipType || 'fan_community',
        mainConflict: parsed.mainConflict || '',
        positionsOfParticipants: parsed.positionsOfParticipants || '',
        emotionalMechanism: parsed.emotionalMechanism || '',
        hiddenExpectation: parsed.hiddenExpectation || '',
        unexpectedDetail: parsed.unexpectedDetail || '',
        possibleTwist: parsed.possibleTwist || '',
        readerReactionPotential: parsed.readerReactionPotential || '',
        storyMechanic: parsed.storyMechanic || 'Неожиданный конфликт ценностей',
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
        researchNotes: parsed.researchNotes || '',
        originalityAssessment: parsed.originalityAssessment || quality.tierLabel,
      },
      generatedPlot: gp,
      quality,
    };
  } catch (err) {
    throw formatAiError(err);
  }
}
