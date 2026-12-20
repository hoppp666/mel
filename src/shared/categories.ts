import { CollectionType, CustomCollection, ResearchSource } from './types.js';

export const DEBATE_COLLECTION_KEY = 'debate';
export const ROMANTIC_COLLECTION_KEY = 'romantic';

export const DEBATE_CATEGORIES: string[] = [
  'Цена игры и издания',
  'Предзаказы и ожидание',
  'Переносы релиза',
  'Первые часы после релиза',
  'Оценки критиков',
  'Отзывы игроков',
  'Спойлеры и первые дни',
  'Стримы и контент-мейкеры',
  'Люсия и Джейсон',
  'Сюжет и главы',
  'Продолжительность и 100%',
  'Побочные активности',
  'Карта и Леонида',
  'Ностальгия по Вайс-Сити',
  'Сравнение с GTA V',
  'Сравнение с RDR2',
  'Графика и FPS',
  'Реализм и физика',
  'Бензин и бытовые мелочи',
  'Полиция и розыск',
  'Радио и саундтрек',
  'Фестиваль и события релиза',
  'Консоли и платформы',
  'PC-версия',
  'Системные требования',
  'GTA Online и будущее',
  'Моды и сообщество',
  'Rockstar и разработка',
  'Кранч и этика индустрии',
  'Бюджет и рекорды продаж',
  'Микротранзакции и экономика',
  'Утечки и хакеры',
  'Трейлеры и маркетинг',
  'Слухи и инсайдеры',
  'Отпуск и больничный на релиз',
  'Игра и отношения в семье',
  'Игра и работа',
  'Друзья и релизная ночь',
  'Очереди и запуск по поясам',
  'Диски и цифровые версии',
  'Возвраты и права покупателей',
  'Локализация и перевод',
  'Рейтинг и дети в игре',
  'Этика контента',
  'Наследие серии',
];

export const ROMANTIC_CATEGORIES: string[] = [
  'Тёплые моменты игры',
  'Релизные ночи',
  'Ностальгия по первой игре',
  'Совместные сессии',
  'Память о мелочах',
  'Игры и семья',
  'Дружба через серию',
  'Поддержка близких',
  'Первое знакомство с серией',
  'Неуклюжие игровые моменты',
  'Путешествия по Леониде',
  'Неожиданные встречи',
  'Примирение после ссоры',
  'Совместные мечты',
  'Домашние вечера с игрой',
  'Смешные баги и казусы',
  'Любимые машины и трюки',
  'Маленькие сюрпризы',
  'Радио и музыка',
  'Скриншоты и воспоминания',
  'Детство и GTA',
  'Поддержка без слов',
  'Уважение к вкусу игрока',
  'Гейминг на расстоянии',
  'Серия в мелочах',
  'Совместная жизнь с игрой',
  'Ожидание и терпение',
  'Взрослая ностальгия',
  'Забота во время релиза',
  'Мечты о дополнениях',
  'Совместные ритуалы',
  'Спонтанные игровые вечера',
  'Маленькие победы',
  'Сюрпризы без повода',
  'Игровые традиции',
  'Возвращение в Вайс-Сити',
  'Умение слушать',
  'Тихая поддержка',
  'Проявления внимания',
  'Семейные традиции',
  'Тёплые случайности',
  'Утренние сессии',
  'Памятные вещи',
  'Первое прохождение',
  'Мир вокруг игры',
];

export const PLOT_MECHANICS: string[] = [
  'Неожиданный конфликт ценностей',
  'Противоречивое ожидание',
  'Неочевидная личная граница',
  'Странный бытовой поступок',
  'Неожиданная реакция близкого',
  'Скрытая причина поведения',
  'Конфликт между словами и действиями',
  'Моральная дилемма без простого ответа',
  'Эмоциональный парадокс',
  'Ситуация разделения читателей на два лагеря',
  'Тихая забота вместо громких слов',
  'Память о незначительной детали',
  'Спонтанный шаг вопреки усталости',
  'Игровой ритуал как язык уважения',
  'Принятие уязвимости другого человека',
];

export interface ReferenceSourcePlatform {
  name: string;
  url: string;
  type: 'reddit' | 'media' | 'community';
  focus: CollectionType | 'both';
  notes: string;
}

export const REFERENCE_FOREIGN_PLATFORMS: ReferenceSourcePlatform[] = [
  {
    name: 'Reddit r/GTA6',
    url: 'https://www.reddit.com/r/GTA6/',
    type: 'reddit',
    focus: 'debate',
    notes: 'Крупнейшее сообщество споров о Grand Theft Auto VI: цена, переносы, оценки и фанатские дилеммы (доступ через Google Search Grounding).',
  },
  {
    name: 'Reddit r/GrandTheftAuto_V',
    url: 'https://www.reddit.com/r/GrandTheftAuto_V/',
    type: 'reddit',
    focus: 'both',
    notes: 'Многолетние обсуждения серии, сравнения с GTA V и тёплые истории игроков.',
  },
  {
    name: 'Reddit r/rockstar',
    url: 'https://www.reddit.com/r/rockstar/',
    type: 'reddit',
    focus: 'debate',
    notes: 'Споры о решениях Rockstar Games, политике релизов и поддержке игр.',
  },
  {
    name: 'Reddit r/Games',
    url: 'https://www.reddit.com/r/Games/',
    type: 'reddit',
    focus: 'both',
    notes: 'Дискуссии о новостях индустрии и релизах с подробными аргументами сторон.',
  },
  {
    name: 'Reddit r/pcgaming',
    url: 'https://www.reddit.com/r/pcgaming/',
    type: 'reddit',
    focus: 'debate',
    notes: 'Горячие споры о PC-версии GTA VI, системных требованиях и правах покупателей.',
  },
  {
    name: 'GTAForums',
    url: 'https://gtaforums.com/',
    type: 'community',
    focus: 'both',
    notes: 'Старейший форум серии с многолетними темами ожидания, утечками и разбором трейлеров.',
  },
  {
    name: 'Rockstar Newswire',
    url: 'https://www.rockstargames.com/newswire',
    type: 'media',
    focus: 'both',
    notes: 'Официальные анонсы Rockstar Games: даты, трейлеры, события и релизные материалы.',
  },
  {
    name: 'IGN',
    url: 'https://www.ign.com/topics/gta-6',
    type: 'media',
    focus: 'both',
    notes: 'Рецензии, разборы трейлеров и материалы релизной недели Grand Theft Auto VI.',
  },
  {
    name: 'GameSpot',
    url: 'https://www.gamespot.com/games/grand-theft-auto-vi/',
    type: 'media',
    focus: 'both',
    notes: 'Новости, гайды и обсуждения механик новой части серии.',
  },
  {
    name: 'PC Gamer',
    url: 'https://www.pcgamer.com/grand-theft-auto-6/',
    type: 'media',
    focus: 'debate',
    notes: 'Точка зрения ПК-сообщества: ожидание версии для компьютера и системные требования.',
  },
  {
    name: 'Eurogamer',
    url: 'https://www.eurogamer.net/grand-theft-auto-6',
    type: 'media',
    focus: 'both',
    notes: 'Аналитические материалы о технологиях, FPS-режимах и игровом мире Леониды.',
  },
  {
    name: 'Video Games Chronicle',
    url: 'https://videogameschronicle.com/grand-theft-auto-6/',
    type: 'media',
    focus: 'both',
    notes: 'Инсайдерские материалы о разработке Rockstar и хроника переносов релиза.',
  },
  {
    name: 'GamesRadar+',
    url: 'https://www.gamesradar.com/grand-theft-auto-6/',
    type: 'media',
    focus: 'both',
    notes: 'Публичная лента новостей, сравнения с прошлыми частями и сюжетные теории фанатов.',
  },
];

export const DEFAULT_RESEARCH_SOURCES: ResearchSource[] = [
  {
    id: 'SRC-REDDIT-GTA6',
    name: 'Reddit r/GTA6',
    url: 'https://www.reddit.com/r/GTA6/',
    sourceType: 'reddit',
    defaultCollection: 'debate',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-REDDIT-GTAV',
    name: 'Reddit r/GrandTheftAuto_V',
    url: 'https://www.reddit.com/r/GrandTheftAuto_V/',
    sourceType: 'reddit',
    defaultCollection: 'both',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-REDDIT-ROCKSTAR',
    name: 'Reddit r/rockstar',
    url: 'https://www.reddit.com/r/rockstar/',
    sourceType: 'reddit',
    defaultCollection: 'debate',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-REDDIT-GAMES',
    name: 'Reddit r/Games',
    url: 'https://www.reddit.com/r/Games/',
    sourceType: 'reddit',
    defaultCollection: 'both',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-REDDIT-PCGAMING',
    name: 'Reddit r/pcgaming',
    url: 'https://www.reddit.com/r/pcgaming/',
    sourceType: 'reddit',
    defaultCollection: 'debate',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-GTAFORUMS',
    name: 'GTAForums',
    url: 'https://gtaforums.com/',
    sourceType: 'community',
    defaultCollection: 'both',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-ROCKSTAR-NEWSWIRE',
    name: 'Rockstar Newswire',
    url: 'https://www.rockstargames.com/newswire',
    sourceType: 'media',
    defaultCollection: 'both',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-IGN-GTA6',
    name: 'IGN — Grand Theft Auto VI',
    url: 'https://www.ign.com/topics/gta-6',
    rssUrl: 'https://feeds.ign.com/ign/games-all',
    sourceType: 'media',
    defaultCollection: 'both',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-PCGAMER-GTA6',
    name: 'PC Gamer — Grand Theft Auto 6',
    url: 'https://www.pcgamer.com/grand-theft-auto-6/',
    rssUrl: 'https://www.pcgamer.com/rss/',
    sourceType: 'media',
    defaultCollection: 'debate',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-EUROGAMER-GTA6',
    name: 'Eurogamer — Grand Theft Auto 6',
    url: 'https://www.eurogamer.net/grand-theft-auto-6',
    rssUrl: 'https://www.eurogamer.net/feed',
    sourceType: 'media',
    defaultCollection: 'both',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-VGC-GTA6',
    name: 'Video Games Chronicle — GTA 6',
    url: 'https://videogameschronicle.com/grand-theft-auto-6/',
    rssUrl: 'https://videogameschronicle.com/feed/',
    sourceType: 'media',
    defaultCollection: 'both',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-GAMESRADAR-GTA6',
    name: 'GamesRadar+ — Grand Theft Auto 6',
    url: 'https://www.gamesradar.com/grand-theft-auto-6/',
    rssUrl: 'https://www.gamesradar.com/feed/',
    sourceType: 'media',
    defaultCollection: 'both',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
  {
    id: 'SRC-GAMESPOT-GTA6',
    name: 'GameSpot — Grand Theft Auto VI',
    url: 'https://www.gamespot.com/games/grand-theft-auto-vi/',
    rssUrl: 'https://www.gamespot.com/feeds/game-news/',
    sourceType: 'media',
    defaultCollection: 'both',
    language: 'en',
    enabled: true,
    isSystem: true,
    status: 'unchecked',
    robotsAllowed: null,
    foundCount: 0,
  },
];

export function getCategoriesForCollection(
  collection: CollectionType,
  customCollections: CustomCollection[] = []
): string[] {
  if (collection === DEBATE_COLLECTION_KEY) return DEBATE_CATEGORIES;
  if (collection === ROMANTIC_COLLECTION_KEY) return ROMANTIC_CATEGORIES;
  const custom = customCollections.find((c) => c.key === collection);
  if (custom) {
    return custom.categories.length > 0 ? custom.categories : ['Общие ситуации'];
  }
  return DEBATE_CATEGORIES;
}

const BUILT_IN_COLLECTION_LABELS: Record<string, string> = {
  debate: 'Кто прав в споре о ГТА 6?',
  romantic: 'Тёплые истории фанатов',
};

export function getCollectionLabel(
  collection: CollectionType,
  customCollections: CustomCollection[] = []
): string {
  const builtIn = BUILT_IN_COLLECTION_LABELS[collection];
  if (builtIn) return builtIn;
  const custom = customCollections.find((c) => c.key === collection);
  if (custom?.name) return custom.name;
  return collection ? `Коллекция «${collection}»` : 'Коллекция';
}

export function getCollectionShortLabel(
  collection: CollectionType,
  customCollections: CustomCollection[] = []
): string {
  if (collection === DEBATE_COLLECTION_KEY) return 'Споры';
  if (collection === ROMANTIC_COLLECTION_KEY) return 'Истории фанатов';
  const custom = customCollections.find((c) => c.key === collection);
  if (custom?.name) return custom.name;
  return collection || '—';
}
