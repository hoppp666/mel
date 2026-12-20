import { ResearchSource, ResearchSourceStatus } from '../src/shared/types.js';

export interface DiscoveredPublicArticle {
  url: string;
  title: string;
  author: string;
  publishedAt: string;
  excerpt: string;
  sourceId: string;
  sourceName: string;
}

/**
 * Нормализует ссылку на публичный Telegram-канал:
 * t.me/<channel>, telegram.me/<channel>, https://t.me/s/<channel>, @<channel>.
 * Возвращает канонический url страницы канала и rssUrl (лента t.me/s/<channel>).
 */
export function normalizeTelegramSourceUrl(rawUrl: string): {
  url: string;
  rssUrl: string;
  channel: string;
} | null {
  const raw = (rawUrl || '').trim();
  if (!raw) return null;
  let channel = '';
  const patterns = [
    /^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/s\/([A-Za-z0-9_]{3,64})\/?$/i,
    /^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/([A-Za-z0-9_]{3,64})\/?$/i,
    /^@([A-Za-z0-9_]{3,64})$/,
    /^([A-Za-z0-9_]{3,64})$/,
  ];
  for (const re of patterns) {
    const m = raw.match(re);
    if (m) {
      channel = m[1];
      break;
    }
  }
  if (!channel) return null;
  return {
    url: `https://t.me/${channel}`,
    rssUrl: `https://t.me/s/${channel}`,
    channel,
  };
}

const REQUEST_HEADERS = {
  'User-Agent': 'GTA6_DEBATES_ResearchBot/1.0 (+respectful-editorial-reader)',
  Accept: 'text/html,application/xhtml+xml,application/xml,text/plain;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

async function fetchWithTimeout(url: string, timeoutMs = 9000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: REQUEST_HEADERS,
      redirect: 'follow',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function isPathAllowedByRobots(robotsTxt: string, targetPath: string): boolean {
  const lines = robotsTxt.split(/\r?\n/);
  let inStarBlock = false;
  const disallows: string[] = [];
  const allows: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();

    if (key === 'user-agent') {
      inStarBlock = val === '*';
    } else if (inStarBlock && key === 'disallow' && val) {
      disallows.push(val);
    } else if (inStarBlock && key === 'allow' && val) {
      allows.push(val);
    }
  }

  for (const a of allows) {
    if (a === '/' || targetPath.startsWith(a)) return true;
  }
  for (const d of disallows) {
    if (d === '/') return false;
    if (d && targetPath.startsWith(d)) return false;
  }
  return true;
}

export async function checkResearchSourceAvailability(
  source: ResearchSource
): Promise<ResearchSource> {
  const now = new Date().toISOString();
  try {
    const parsed = new URL(source.url);
    const origin = parsed.origin;
    const robotsUrl = `${origin}/robots.txt`;

    let robotsAllowed: boolean | null = true;
    try {
      const rResp = await fetchWithTimeout(robotsUrl, 6000);
      if (rResp.ok) {
        const robotsText = await rResp.text();
        robotsAllowed = isPathAllowedByRobots(robotsText, parsed.pathname || '/');
      }
    } catch {
      robotsAllowed = null;
    }

    if (robotsAllowed === false) {
      return {
        ...source,
        status: 'restricted',
        robotsAllowed: false,
        lastHttpStatus: null,
        lastError: 'robots.txt запрещает автоматический обход данного пути; доступен только поиск через Google Search Grounding.',
        lastCheckedAt: now,
      };
    }

    const tgFeedUrl =
      source.sourceType === 'telegram'
        ? source.rssUrl || normalizeTelegramSourceUrl(source.url)?.rssUrl || source.url
        : source.rssUrl || source.url;
    const pageResp = await fetchWithTimeout(tgFeedUrl, 8000);
    const httpStatus = pageResp.status;

    let status: ResearchSourceStatus = 'unavailable';
    let lastError: string | undefined;

    if (httpStatus >= 200 && httpStatus < 300) {
      status = 'available';
    } else if (httpStatus === 401 || httpStatus === 403 || httpStatus === 429) {
      status = 'restricted';
      lastError = `HTTP ${httpStatus}: источник ограничивает прямой доступ; используйте Google Search Grounding.`;
    } else {
      status = 'unavailable';
      lastError = `HTTP ${httpStatus}: страница недоступна для чтения.`;
    }

    return {
      ...source,
      status,
      robotsAllowed,
      lastHttpStatus: httpStatus,
      lastError,
      lastCheckedAt: now,
    };
  } catch (err) {
    return {
      ...source,
      status: 'unavailable',
      robotsAllowed: null,
      lastHttpStatus: null,
      lastError: err instanceof Error ? err.message : 'Сетевая ошибка при проверке источника',
      lastCheckedAt: now,
    };
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_m, dec: string) => String.fromCodePoint(parseInt(dec, 10)));
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = xml.match(re);
  return m ? stripTags(m[1]) : '';
}

function parseRssOrAtom(
  xml: string,
  source: ResearchSource,
  limit: number
): DiscoveredPublicArticle[] {
  const items: DiscoveredPublicArticle[] = [];
  const itemMatches = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];

  for (const block of itemMatches.slice(0, limit * 2)) {
    const title = extractTag(block, 'title');
    let link = extractTag(block, 'link');
    if (!link) {
      const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
      if (hrefMatch) link = hrefMatch[1].trim();
    }
    const author =
      extractTag(block, 'dc:creator') ||
      extractTag(block, 'author') ||
      extractTag(block, 'name');
    const publishedAt =
      extractTag(block, 'pubDate') ||
      extractTag(block, 'published') ||
      extractTag(block, 'updated');
    const rawDesc =
      extractTag(block, 'content:encoded') ||
      extractTag(block, 'description') ||
      extractTag(block, 'summary');

    if (title && link && link.startsWith('http')) {
      items.push({
        url: link,
        title,
        author: author || '',
        publishedAt: publishedAt || '',
        excerpt: rawDesc.slice(0, 1200),
        sourceId: source.id,
        sourceName: source.name,
      });
    }
    if (items.length >= limit) break;
  }

  return items;
}

/**
 * Парсер публичной веб-ленты Telegram-канала (https://t.me/s/<channel>).
 * Извлекает текстовые посты: data-post="<channel>/<id>", текст сообщения,
 * дату <time datetime>. Посты без текста (только медиа) пропускаются.
 */
function parseTelegramPreviewPage(
  html: string,
  source: ResearchSource,
  limit: number
): DiscoveredPublicArticle[] {
  const channel = normalizeTelegramSourceUrl(source.url)?.channel || '';
  const items: DiscoveredPublicArticle[] = [];
  const postMarker = /data-post="([A-Za-z0-9_]+\/(?:\d+))"/g;
  const marks: Array<{ id: string; start: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = postMarker.exec(html)) !== null) {
    marks.push({ id: m[1], start: m.index, end: m.index + m[0].length });
  }

  for (let i = 0; i < marks.length && items.length < limit; i++) {
    const blockStart = marks[i].end;
    const blockEnd = i + 1 < marks.length ? marks[i + 1].start : Math.min(html.length, marks[i].end + 12000);
    const block = html.slice(blockStart, blockEnd);

    const postUrl = `https://t.me/${marks[i].id}`;

    let textHtml = '';
    const textMatch = block.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    if (textMatch) textHtml = textMatch[1];
    if (!textHtml.trim()) continue; // медиа-пост без текста — не несёт истории

    const text = decodeHtmlEntities(
      textHtml
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\r/g, '')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
    ).trim();
    if (text.length < 40) continue; // слишком короткие стикеры/реплики пропускаем

    const timeMatch = block.match(/<time[^>]*datetime="([^"]+)"/i);
    const publishedAt = timeMatch ? timeMatch[1] : '';

    const firstLine = text.split('\n').find((l) => l.trim().length > 0) || text;
    const title = firstLine.length > 110 ? `${firstLine.slice(0, 107)}...` : firstLine;

    items.push({
      url: postUrl,
      title,
      author: channel || source.name,
      publishedAt,
      excerpt: text.slice(0, 1200),
      sourceId: source.id,
      sourceName: source.name,
    });
  }

  return items;
}

export async function fetchPublicArticlesFromSource(
  source: ResearchSource,
  limit: number
): Promise<DiscoveredPublicArticle[]> {
  if (source.status === 'restricted' || source.status === 'unavailable' || source.robotsAllowed === false) {
    return [];
  }

  if (source.sourceType === 'telegram') {
    const tgUrl = source.rssUrl || normalizeTelegramSourceUrl(source.url)?.rssUrl || source.url;
    const resp = await fetchWithTimeout(tgUrl, 12_000);
    if (!resp.ok) return [];
    const html = await resp.text();
    return parseTelegramPreviewPage(html, source, limit);
  }

  const targetUrl = source.rssUrl || source.url;
  const resp = await fetchWithTimeout(targetUrl, 10_000);
  if (!resp.ok) return [];

  const text = await resp.text();
  if (text.includes('<rss') || text.includes('<feed') || text.includes('<item')) {
    return parseRssOrAtom(text, source, limit);
  }

  // Fallback for open editorial HTML index: extract clean article links
  const baseOrigin = new URL(source.url).origin;
  const linkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const seen = new Set<string>();
  const results: DiscoveredPublicArticle[] = [];
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    const href = match[1].trim();
    const label = stripTags(match[2]);
    if (label.length < 28 || label.length > 180) continue;
    let absUrl = href;
    if (href.startsWith('/')) absUrl = `${baseOrigin}${href}`;
    if (!absUrl.startsWith('http') || seen.has(absUrl)) continue;
    if (/login|signup|subscribe|privacy|terms|tag\/|category\//i.test(absUrl)) continue;
    seen.add(absUrl);

    results.push({
      url: absUrl,
      title: label,
      author: '',
      publishedAt: '',
      excerpt: label,
      sourceId: source.id,
      sourceName: source.name,
    });
    if (results.length >= limit) break;
  }

  return results;
}
