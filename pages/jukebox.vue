<script setup>
import { computed, onMounted, ref } from 'vue';
import songList from '/static/data/songList.json';
import unavailableCatalog from '/static/data/unavailableYoutubeIds.json';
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
const unavailableIds = new Set(collectUnavailableIds(unavailableCatalog));
const runtimeUnavailableKeys = ref(new Set());

const state = ref(createInitialJukeboxState(songList, STARTUP_SETTINGS));
const clientReady = ref(false);
const playerRef = ref(null);
const playNonce = ref(0);

onMounted(() => {
  clientReady.value = true;
});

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
    unavailableIds,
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

const changeGenre = (genre) => {
  state.value = applyGenreChange(songList, state.value, genre);
};

const changeDecade = (decade) => {
  state.value = applyDecadeChange(songList, state.value, decade);
};

const changeYear = (year) => {
  state.value = applyYearChange(songList, state.value, year);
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
</script>

<template>
  <div class="jukebox" :data-ready="clientReady ? 'true' : 'false'">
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

      <div class="songs" data-testid="song-list">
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
$background-color: #f0f0f0
$box-background-color: #ccc
$box-selected-background-color: aliceblue
$box-border-color: #999
$left-bar-color: burlywood

.jukebox
  display: grid
  grid-template-columns: 225px 1fr 450px
  column-gap: 0
  height: 100vh
  width: 100vw

  .left-bar
    height: 100vh
    background-color: $left-bar-color

    img
      margin-top: 5px

    .brand
      width: 100%
      text-align: center
      font-weight: bolder
      font-size: 20px
      margin-bottom: 15px

  .main
    width: 100%
    display: flex
    flex-direction: column
    height: 100vh

    .songs
      border-top: 4px solid dodgerblue
      display: flex
      flex: 1 1 auto
      overflow-y: auto
      overflow-x: hidden
      align-content: stretch
      flex-direction: row
      flex-wrap: wrap
</style>
