<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import OfflineBanner from '~/components/OfflineBanner.vue';
import { useKioskMode } from '~/composables/useKioskMode';
import { CATALOG_URL, UNAVAILABLE_CATALOG_URL, catalogLoadErrorMessage } from '~/utils/catalog';
import {
  DECADES,
  GENRES,
  STARTUP_SETTINGS,
  applyDecadeChange,
  applyGenreChange,
  applySongSelection,
  applyYearChange,
  createInitialJukeboxState,
  playingIndexInCurrentList,
} from '~/utils/jukebox';
import { canPage, pageScrollOffset } from '~/utils/paging';
import {
  collectUnavailableIds,
  isSongUnavailable,
  songUnavailableKey,
} from '~/utils/youtube';

definePageMeta({
  layout: 'clean',
});

const runtimeConfig = useRuntimeConfig();
const stubPlayer = computed(() => Boolean(runtimeConfig.public.stubYoutubePlayer));

const genres = GENRES;
const decades = DECADES;
const songList = ref({});
const unavailableIds = ref(new Set());
const runtimeUnavailableKeys = ref(new Set());
const catalogLoading = ref(true);
const catalogError = ref('');
const offline = ref(false);

const state = ref(createInitialJukeboxState({}, STARTUP_SETTINGS));
const clientReady = ref(false);
const playerRef = ref(null);
const playNonce = ref(0);
const songListRef = ref(null);
const playbackActive = ref(false);
const canScrollUp = ref(false);
const canScrollDown = ref(false);

const selectedGenre = computed(() => state.value.selectedGenre);
const selectedDecade = computed(() => state.value.selectedDecade);
const selectedYear = computed(() => state.value.selectedYear);
const validDecades = computed(() => state.value.validDecades);
const validYears = computed(() => state.value.validYears);
const years = computed(() => state.value.years);
const songs = computed(() => state.value.songs);
const playing = computed(() => state.value.playing);
const selectedSongIndex = computed(() => playingIndexInCurrentList(state.value));
const playingSong = computed(() => playing.value?.song || {});

function songContext(song, index, genreKey = selectedGenre.value.key, year = selectedYear.value) {
  return {
    genreKey,
    year,
    index,
    song,
  };
}

function unavailableFor(song, context) {
  return isSongUnavailable(song, {
    unavailableIds: unavailableIds.value,
    runtimeUnavailableKeys: runtimeUnavailableKeys.value,
    context,
  });
}

const playingUnavailable = computed(() => {
  if (!playing.value) {
    return false;
  }
  return unavailableFor(playing.value.song, {
    genreKey: playing.value.genreKey,
    year: playing.value.year,
  });
});

const isDecadeValid = (decade) => validDecades.value.includes(decade);
const isYearValid = (year) => validYears.value.includes(year);

function updatePagingState() {
  const el = songListRef.value;
  if (!el) {
    canScrollUp.value = false;
    canScrollDown.value = false;
    return;
  }
  canScrollUp.value = canPage({
    scrollTop: el.scrollTop,
    clientHeight: el.clientHeight,
    scrollHeight: el.scrollHeight,
    direction: 'up',
  });
  canScrollDown.value = canPage({
    scrollTop: el.scrollTop,
    clientHeight: el.clientHeight,
    scrollHeight: el.scrollHeight,
    direction: 'down',
  });
}

function pageSongs(direction) {
  const el = songListRef.value;
  if (!el) {
    return;
  }
  el.scrollTo({
    top: pageScrollOffset({
      scrollTop: el.scrollTop,
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
      direction,
    }),
    behavior: 'smooth',
  });
  window.setTimeout(updatePagingState, 250);
}

const changeGenre = (genre) => {
  state.value = applyGenreChange(songList.value, state.value, genre);
};

const changeDecade = (decade) => {
  state.value = applyDecadeChange(songList.value, state.value, decade);
};

const changeYear = (year) => {
  state.value = applyYearChange(songList.value, state.value, year);
};

const selectSong = (songIndex) => {
  state.value = applySongSelection(state.value, songIndex);
  playNonce.value += 1;
  playerRef.value?.startPlaybackFromGesture?.(state.value.playing?.song);
};

const handlePlaybackError = () => {
  if (!playing.value) {
    return;
  }
  const next = new Set(runtimeUnavailableKeys.value);
  next.add(songUnavailableKey(playing.value.song, {
    genreKey: playing.value.genreKey,
    year: playing.value.year,
  }));
  if (playing.value.song?.ytVideoId) {
    next.add(playing.value.song.ytVideoId);
  }
  runtimeUnavailableKeys.value = next;
};

function handlePlaybackState(payload) {
  playbackActive.value = Boolean(payload?.playing);
}

function resetIdleJukebox() {
  playerRef.value?.stopPlayback?.();
  playbackActive.value = false;
  playNonce.value = 0;
  state.value = createInitialJukeboxState(songList.value, STARTUP_SETTINGS);
}

function updateOnlineStatus() {
  offline.value = typeof navigator !== 'undefined' ? !navigator.onLine : false;
}

async function loadCatalog() {
  catalogLoading.value = true;
  catalogError.value = '';
  try {
    const [catalog, unavailableCatalog] = await Promise.all([
      $fetch(CATALOG_URL),
      $fetch(UNAVAILABLE_CATALOG_URL).catch(() => ({ ids: [] })),
    ]);
    songList.value = catalog || {};
    unavailableIds.value = new Set(collectUnavailableIds(unavailableCatalog));
    state.value = createInitialJukeboxState(songList.value, STARTUP_SETTINGS);
  } catch (error) {
    catalogError.value = catalogLoadErrorMessage(error);
  } finally {
    catalogLoading.value = false;
  }
}

useKioskMode({
  isActivelyPlaying: playbackActive,
  onIdleReset: resetIdleJukebox,
});

watch(
  () => [selectedGenre.value.key, selectedYear.value, songs.value.length],
  async () => {
    await nextTick();
    if (songListRef.value) {
      songListRef.value.scrollTop = 0;
    }
    updatePagingState();
    window.setTimeout(updatePagingState, 50);
  },
);

onMounted(async () => {
  updateOnlineStatus();
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  await loadCatalog();
  clientReady.value = true;
  await nextTick();
  updatePagingState();
  window.setTimeout(updatePagingState, 50);
});

onUnmounted(() => {
  window.removeEventListener('online', updateOnlineStatus);
  window.removeEventListener('offline', updateOnlineStatus);
});
</script>

<template>
  <OfflineBanner :offline="offline" />
  <div v-if="catalogLoading" class="catalog-status" data-testid="catalog-loading">Loading songs…</div>
  <div v-else-if="catalogError" class="catalog-status error" data-testid="catalog-error">{{ catalogError }}</div>
  <div v-else class="jukebox" :data-ready="clientReady ? 'true' : 'false'">
    <div class="left-bar">
      <img src="/img/jukebox_8676230.png" alt="Image of jukebox"/>
      <div class="brand">
        Gene &amp; Gigi's
        <br>
        Digital Jukebox
      </div>
    </div>

    <div class="main">
      <Instruction number="1">Select a Genre</Instruction>

      <GenreList :genres="genres" :selectedGenre="selectedGenre"
                  @changeGenre="changeGenre"/>

      <Instruction number="2">Select a Decade</Instruction>

      <DecadeList :decades="decades" :selectedDecade="selectedDecade"
                  @changeDecade="changeDecade" :isDecadeValid="isDecadeValid"/>

      <Instruction number="3">Select a Year</Instruction>

      <YearList :years="years" :selectedYear="selectedYear"
                @changeYear="changeYear" :isYearValid="isYearValid"/>

      <Instruction number="4">Choose a Song</Instruction>

      <div class="song-toolbar">
        <button
          type="button"
          class="page-button"
          data-testid="song-page-up"
          :disabled="!canScrollUp"
          @click="pageSongs('up')"
        >
          ▲ Up
        </button>
        <button
          type="button"
          class="page-button"
          data-testid="song-page-down"
          :disabled="!canScrollDown"
          @click="pageSongs('down')"
        >
          ▼ Down
        </button>
      </div>

      <div
        ref="songListRef"
        class="songs"
        data-testid="song-list"
        @scroll="updatePagingState"
      >
        <SongButton
          v-for="(song, index) in songs"
          :key="`${selectedGenre.key}-${selectedYear}-${index}-${song.title}`"
          :song="song"
          :index="index"
          :selected="selectedSongIndex === index"
          :unavailable="unavailableFor(song, songContext(song, index))"
          @select="selectSong"
        />
      </div>
    </div>

    <div class="right-bar">
      <DementiaClock :location="STARTUP_SETTINGS.location"
                     :city="STARTUP_SETTINGS.city"
                     :state="STARTUP_SETTINGS.state"/>

      <Player
        ref="playerRef"
        :genre="playing?.genreName || selectedGenre.name"
        :year="playing?.year || selectedYear"
        :song="playingSong"
        :unavailable="playingUnavailable"
        :stub-player="stubPlayer"
        :play-nonce="playNonce"
        @playback-error="handlePlaybackError"
        @playback-state="handlePlaybackState"
      />

      <Playlist
        :song="playingSong"
        :genre="playing?.genreName"
        :year="playing?.year"
        :unavailable="playingUnavailable"
      />
    </div>
  </div>
</template>

<style scoped lang="sass">
$left-bar-color: burlywood

.catalog-status
  height: 100vh
  display: flex
  align-items: center
  justify-content: center
  font-size: 2.4em
  font-weight: bold
  color: #102a43
  background: lightcyan

  &.error
    color: #7a0000
    background: #ffd6d6

.jukebox
  display: grid
  grid-template-columns: 225px 1fr 470px
  column-gap: 0
  height: 100vh
  width: 100vw
  overflow: hidden

  .left-bar
    height: 100vh
    background-color: $left-bar-color

    img
      margin-top: 5px

    .brand
      width: 100%
      text-align: center
      font-weight: bolder
      font-size: 22px
      margin-bottom: 15px

  .main
    width: 100%
    display: flex
    flex-direction: column
    height: 100vh
    min-width: 0

    .song-toolbar
      display: flex
      gap: 12px
      padding: 8px 10px 4px

    .page-button
      flex: 1
      min-height: 72px
      border: 4px solid #1d3557
      border-radius: 12px
      background: #1d4e89
      color: #fff
      font-size: 1.8em
      font-weight: bold
      cursor: pointer

      &:disabled
        background: #d9e2ec
        border-color: #9fb3c8
        color: #627d98
        cursor: not-allowed

      &:focus-visible
        outline: 5px solid #f4a261
        outline-offset: 2px

    .songs
      border-top: 4px solid #1d4e89
      display: flex
      flex: 1 1 auto
      overflow-y: auto
      overflow-x: hidden
      align-content: flex-start
      flex-direction: row
      flex-wrap: wrap
      padding: 4px 6px 12px

  .right-bar
    height: 100vh
    overflow-y: auto
    background: #f7fbff
</style>
