<script setup>
import { ref } from 'vue';
import { UNAVAILABLE_SONG_LABEL } from '~/utils/youtube';
import { shouldIgnoreSongTap } from '~/utils/player';

const props = defineProps(['song', 'selected', 'noPlay', 'genre', 'year', 'index', 'unavailable']);
const emit = defineEmits(['select']);
const lastTapAt = ref(null);

function onSelect() {
  if (props.noPlay) {
    return;
  }
  const now = Date.now();
  if (shouldIgnoreSongTap(lastTapAt.value, now)) {
    return;
  }
  lastTapAt.value = now;
  emit('select', props.index);
}
</script>

<template>
  <button
    v-if="song.title && !noPlay"
    type="button"
    class="song"
    :class="{ selected: selected, unavailable: unavailable }"
    data-testid="song-button"
    :data-song-index="index"
    :data-song-title="song.title"
    :data-song-rank="song.rank"
    :data-unavailable="unavailable ? 'true' : 'false'"
    :aria-pressed="selected ? 'true' : 'false'"
    :aria-label="`${song.rank}: ${song.title} by ${song.artist}`"
    @click="onSelect"
  >
    <div class="rank">{{ song.rank }}</div>
    <div class="copy">
      <div class="songTitle">{{ song.title }}</div>
      <div class="songArtist">{{ song.artist }}</div>
      <div v-if="unavailable" class="unavailable-badge" data-testid="unavailable-label">
        {{ UNAVAILABLE_SONG_LABEL }}
      </div>
      <div v-else class="play-label">{{ selected ? 'PLAYING' : 'PLAY' }}</div>
    </div>
  </button>

  <div
    v-else-if="song.title"
    class="song no-play selected"
    data-testid="now-playing-song"
  >
    <div class="copy">
      <div class="songTitle">{{ year }}: {{ genre }}</div>
      <div class="songTitle">{{ song.rank }}: {{ song.title }}</div>
      <div class="songArtist">{{ song.artist }}</div>
    </div>
  </div>
</template>

<style scoped lang="sass">
.song
  width: calc(33.333% - 12px)
  min-height: 132px
  margin: 6px
  padding: 12px
  display: flex
  gap: 12px
  align-items: stretch
  text-align: left
  border: 4px solid #1f2933
  border-radius: 14px
  background: #fffef8
  color: #102a43
  cursor: pointer
  box-shadow: 0 2px 0 #1f2933

  &:focus-visible
    outline: 5px solid #f4a261
    outline-offset: 2px

  .rank
    flex: 0 0 58px
    display: flex
    align-items: center
    justify-content: center
    border-radius: 10px
    background: #1d4e89
    color: #fff
    font-size: 1.8em
    font-weight: bold

  .copy
    min-width: 0
    flex: 1

  .songTitle
    font-size: 1.45em
    font-weight: bold
    line-height: 1.2em
    color: #102a43
    display: -webkit-box
    -webkit-line-clamp: 2
    -webkit-box-orient: vertical
    overflow: hidden

  .songArtist
    margin-top: 6px
    font-size: 1.2em
    line-height: 1.2em
    color: #243b53
    display: -webkit-box
    -webkit-line-clamp: 2
    -webkit-box-orient: vertical
    overflow: hidden

  .play-label
    margin-top: 8px
    display: inline-block
    padding: 4px 10px
    border-radius: 8px
    background: #0b6e4f
    color: #fff
    font-weight: bold
    font-size: 1.05em

  .unavailable-badge
    margin-top: 8px
    padding: 6px 8px
    color: #fff
    background: #8b0000
    border-radius: 8px
    font-weight: bold
    font-size: 1.05em
    line-height: 1.15em
    text-align: center

  &.unavailable
    background: #fde8e8
    border-color: #7a0000

    .rank
      background: #7a0000

  &.selected
    background: #fff3bf
    border-color: #0b6e4f
    box-shadow: inset 0 0 0 3px #0b6e4f

    .rank
      background: #0b6e4f

  &.no-play
    width: 100%
    min-height: 0
    cursor: default
</style>
