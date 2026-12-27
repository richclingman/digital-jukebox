# digital-jukebox

Rich Clingman, Ozark, Missouri, USA

A large touchscreen jukebox for elderly residents in assisted living. It plays Top 100, Country, Rock & Roll, and R&B chart songs from 1900 to the present, using lists from [playback.fm](https://playback.fm/).

The live player is published at [https://jukebox.richclingman.com/](https://jukebox.richclingman.com/). Opening `/jukebox` redirects to `/`. Background about the project is at `/about`.

## Motivation

My 94 & 96-year-old parents want to purchase a Jukebox for their assisted living home.
I wanted something that looked like a jukebox from the 1940's/50's, but
would stream from an Internet playlist.
I needed something that a 96-year-old with limited vision and low technical
understanding could operate.

I could find $1,000-$2,000 jukeboxes that were really just very fancy Bluetooth speakers,
no actual playback mechanism.
For $10,000+ I could find real jukeboxes, but I'd also need to fill them with a hundred 45 RPM records.
I looked for digital jukeboxes that would stream from the internet.
These seemed focused on bars and similar businesses, and had coin boxes for pay-per-play.

I also looked at digital karaoke machines. These also did not meet my needs.

## Decision

After seeing a 36" touch screen display at a furniture store,
I thought, *Why not?*

I began envisioning a digital jukebox based on a touch screen, large buttons, and a simple four-step flow: genre, decade, year, then song.

## How the player works

1. Choose a genre, decade, and year.
2. Tap a song tile once. The persistent YouTube player loads and starts that song from the same tap.
3. Use the large **Play / Pause**, **Stop**, and **Volume − / +** controls beside the video.
4. Use **▲ Up** and **▼ Down** to page through the song list without drag-scrolling.

Songs with missing or unplayable YouTube IDs stay in the list and are labeled **Not currently available**. Playback continues while browsing other years. After 15 minutes of inactivity, and only when nothing is actively playing, the kiosk returns to Country / 1974.

The song catalog lives in `static/data/songList.json`. During build and generate, that file is copied to `public/data/songList.json` and fetched by the player so the 4.7 MB catalog is not bundled into the main JavaScript.

## Research

I did a quick search for documentation on
* YouTube API
* Spotify API
* Amazon Music API

I decided that YouTube would be my first music source.
Because it's free.

I asked "Mr. Smartypants" (AKA Co-Pilot)
where I could find Top 100 play lists.
He recommended
[playback.fm](https://playback.fm/)

There are several ways to retrieve the charts...

* https://playback.fm/charts/top-100-songs/1974
* https://playback.fm/charts/rock/1974
* https://playback.fm/charts/country/1974
* https://playback.fm/charts/rnb/1974
* https://playback.fm/charts/brasil/1974

## Development

```bash
npm install
npm run dev
```

The touchscreen player is served at `/`. Useful scripts:

```bash
npm run dev                 # local Nuxt dev server
npm run generate            # static production build in .output/public
npm run preview             # preview the production build
npm run test:unit           # Vitest unit tests
npm run test:e2e            # Playwright tests against a stubbed static build
npm run validate:youtube    # optional YouTube ID checks
```

## Netlify deploy

Netlify builds with `npm run generate` and publishes `.output/public`, as configured in `netlify.toml`.

```bash
npx nuxt generate
```

`/` is the kiosk URL. `/jukebox` permanently redirects to `/`.

For a manual production deploy after generate:

```bash
npm run deploy-prod
```

## Tests

Unit tests use Vitest and Vue Test Utils:

```bash
npm run test:unit
```

Playwright end-to-end tests use a 1920×1080 touch viewport. Local runs generate a static build with a stubbed YouTube player and serve `.output/public`, including the `/jukebox` redirect to `/`:

```bash
npx playwright install chromium
npm run test:e2e
```

To run the same suite against the live site after deploy:

```bash
BASE_URL=https://jukebox.richclingman.com npm run test:e2e
```

## YouTube ID validation

Some catalog entries have missing or unplayable YouTube IDs. The app keeps those songs in the list and labels them **Not currently available**.

Check ID formats and, optionally, YouTube's public oEmbed endpoint:

```bash
# Format-only scan of the full catalog
npm run validate:youtube:missing

# Small network sample
npm run validate:youtube:sample

# Filtered or full oEmbed checks
npm run validate:youtube -- --genre rnb --year 1985 --limit 10 --dry-run
npm run validate:youtube -- --full --out static/data/unavailableYoutubeIds.json
```

The validator supports `--genre`, `--year`, `--limit`, `--concurrency`, `--delay-ms`, `--missing-only`, `--dry-run`, and `--full`. Results written to `static/data/unavailableYoutubeIds.json` are copied to `public/data/` and read by the jukebox so matching songs show as unavailable.

The optional utility tests are excluded from the default unit-test run:

```bash
npm run test:youtube-ids
```

## Other Resources

* [Jukebox Png](https://pngtree.com/freepng/jukebox_8676230.html)
* Chart lists from [playback.fm](https://playback.fm/)
