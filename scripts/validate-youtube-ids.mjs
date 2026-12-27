#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isValidYoutubeIdFormat, youtubeOembedUrl } from '../utils/youtube.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_CATALOG = resolve(ROOT, 'static/data/songList.json');
const DEFAULT_OUT = resolve(ROOT, 'static/data/unavailableYoutubeIds.json');

function printHelp() {
  console.log(`Validate song YouTube IDs against YouTube's public oEmbed endpoint.

Usage:
  node scripts/validate-youtube-ids.mjs [options]

Options:
  --genre <key>         Filter by genre key (top-100-songs, country, rock, rnb)
  --year <yyyy>         Filter by chart year
  --limit <n>           Check only the first N matching songs
  --concurrency <n>     Parallel oEmbed requests (default: 4)
  --delay-ms <n>        Delay between request starts in ms (default: 120)
  --catalog <path>      Song catalog JSON (default: static/data/songList.json)
  --out <path>          Write invalid/missing results JSON (default: static/data/unavailableYoutubeIds.json)
  --full                Check the full catalog (required when no --genre/--year/--limit is given)
  --missing-only        Skip network checks and only report missing/invalid ID formats
  --dry-run             Print results without writing the output file
  --help                Show this help
`);
}

function parseArgs(argv) {
  const options = {
    genre: null,
    year: null,
    limit: null,
    concurrency: 4,
    delayMs: 120,
    catalog: DEFAULT_CATALOG,
    out: DEFAULT_OUT,
    full: false,
    missingOnly: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      const value = argv[i + 1];
      if (value == null || value.startsWith('--')) {
        throw new Error(`Missing value for ${arg}`);
      }
      i += 1;
      return value;
    };

    switch (arg) {
      case '--genre':
        options.genre = next();
        break;
      case '--year':
        options.year = Number.parseInt(next(), 10);
        break;
      case '--limit':
        options.limit = Number.parseInt(next(), 10);
        break;
      case '--concurrency':
        options.concurrency = Number.parseInt(next(), 10);
        break;
      case '--delay-ms':
        options.delayMs = Number.parseInt(next(), 10);
        break;
      case '--catalog':
        options.catalog = resolve(next());
        break;
      case '--out':
        options.out = resolve(next());
        break;
      case '--full':
        options.full = true;
        break;
      case '--missing-only':
        options.missingOnly = true;
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

export function collectSongs(catalog, { genre = null, year = null, limit = null } = {}) {
  const songs = [];

  for (const [genreKey, decades] of Object.entries(catalog || {})) {
    if (genre && genreKey !== genre) {
      continue;
    }
    for (const years of Object.values(decades || {})) {
      for (const [yearKey, yearSongs] of Object.entries(years || {})) {
        if (year && Number.parseInt(yearKey, 10) !== year) {
          continue;
        }
        for (const song of yearSongs || []) {
          songs.push({
            genre: genreKey,
            year: Number.parseInt(yearKey, 10),
            rank: song.rank,
            title: song.title,
            artist: song.artist,
            ytVideoId: typeof song.ytVideoId === 'string' ? song.ytVideoId.trim() : '',
          });
          if (limit && songs.length >= limit) {
            return songs;
          }
        }
      }
    }
  }

  return songs;
}

function sleep(ms) {
  return new Promise((resolveSleep) => {
    setTimeout(resolveSleep, ms);
  });
}

export async function checkYoutubeId(id, { fetchImpl = fetch, retries = 3 } = {}) {
  if (!isValidYoutubeIdFormat(id)) {
    return { ok: false, reason: id ? 'invalid-format' : 'missing-id', status: null };
  }

  let lastError = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetchImpl(youtubeOembedUrl(id), {
        headers: { Accept: 'application/json' },
      });

      if (response.status === 200) {
        return { ok: true, reason: null, status: 200 };
      }

      if (response.status === 401 || response.status === 403) {
        return { ok: false, reason: 'embedding-disabled', status: response.status };
      }

      if (response.status === 400 || response.status === 404) {
        return { ok: false, reason: 'not-found', status: response.status };
      }

      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(`YouTube oEmbed HTTP ${response.status}`);
        await sleep(400 * (attempt + 1));
        continue;
      }

      return { ok: false, reason: `http-${response.status}`, status: response.status };
    } catch (error) {
      lastError = error;
      await sleep(400 * (attempt + 1));
    }
  }

  return {
    ok: false,
    reason: 'request-failed',
    status: null,
    error: lastError ? String(lastError.message || lastError) : 'unknown error',
  };
}

async function mapPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function run() {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(items[current], current);
    }
  }

  const workers = Array.from({ length: Math.max(1, concurrency) }, () => run());
  await Promise.all(workers);
  return results;
}

export async function validateSongs(songs, options = {}) {
  const {
    concurrency = 4,
    delayMs = 120,
    missingOnly = false,
    fetchImpl = fetch,
    onProgress = null,
  } = options;

  const uniqueIds = [...new Set(songs.map((song) => song.ytVideoId).filter((id) => isValidYoutubeIdFormat(id)))];
  const idResults = new Map();

  if (!missingOnly) {
    let started = 0;
    await mapPool(uniqueIds, concurrency, async (id) => {
      if (delayMs > 0 && started > 0) {
        await sleep(delayMs);
      }
      started += 1;
      const result = await checkYoutubeId(id, { fetchImpl });
      idResults.set(id, result);
      if (onProgress) {
        onProgress({ checked: idResults.size, total: uniqueIds.length, id, result });
      }
      return result;
    });
  }

  const unavailableSongs = [];
  for (const song of songs) {
    if (!isValidYoutubeIdFormat(song.ytVideoId)) {
      unavailableSongs.push({
        ...song,
        reason: song.ytVideoId ? 'invalid-format' : 'missing-id',
      });
      continue;
    }

    if (missingOnly) {
      continue;
    }

    const result = idResults.get(song.ytVideoId);
    if (result && !result.ok) {
      unavailableSongs.push({
        ...song,
        reason: result.reason,
        status: result.status,
      });
    }
  }

  const ids = [...new Set(unavailableSongs.map((song) => song.ytVideoId).filter(Boolean))];
  return {
    generatedAt: new Date().toISOString(),
    checkedSongs: songs.length,
    checkedIds: missingOnly ? 0 : uniqueIds.length,
    ids,
    songs: unavailableSongs,
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const hasFilter = Boolean(options.genre || options.year || options.limit || options.missingOnly);
  if (!options.full && !hasFilter) {
    throw new Error('Refusing to scan the full catalog without --full. Use --limit/--genre/--year for a sample run.');
  }

  const catalog = JSON.parse(readFileSync(options.catalog, 'utf8'));
  const songs = collectSongs(catalog, options);
  console.log(`Checking ${songs.length} song(s)${options.missingOnly ? ' (format only)' : ''}...`);

  const report = await validateSongs(songs, {
    concurrency: options.concurrency,
    delayMs: options.delayMs,
    missingOnly: options.missingOnly,
    onProgress: ({ checked, total, id, result }) => {
      const status = result.ok ? 'ok' : result.reason;
      console.log(`[${checked}/${total}] ${id} ${status}`);
    },
  });

  console.log(`Unavailable songs: ${report.songs.length}`);
  for (const song of report.songs) {
    console.log(`- ${song.genre}/${song.year} #${song.rank} ${song.title} (${song.ytVideoId || 'no id'}): ${song.reason}`);
  }

  if (!options.dryRun) {
    writeFileSync(options.out, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`Wrote ${options.out}`);
  }
}

const isDirectRun = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((error) => {
    console.error(error.message || error);
    process.exitCode = 1;
  });
}
