<script setup>
import { UNAVAILABLE_SONG_LABEL } from '~/utils/youtube';

defineProps(['song', 'selected', 'noPlay', 'genre', 'year', 'index', 'unavailable']);
defineEmits(['select']);
</script>

<template>
  <div
    v-if="song.title"
    class="song"
    :class="{ selected: selected, 'no-play': noPlay, unavailable: unavailable }"
    :data-testid="noPlay ? 'now-playing-song' : 'song-button'"
    :data-song-index="index"
    :data-song-title="song.title"
    :data-song-rank="song.rank"
    :data-unavailable="unavailable ? 'true' : 'false'"
    @click="!noPlay && $emit('select', index)"
  >
    <div class="background"></div>

    <div class="foreground">
      <div v-if="!noPlay && !unavailable" class="song-button">
        <div>PLAY</div>
      </div>

      <div v-if="!noPlay && unavailable" class="unavailable-badge" data-testid="unavailable-label">
        {{ UNAVAILABLE_SONG_LABEL }}
      </div>

      <div v-if="noPlay" class="songTitle ml-6 truncate leading-3">{{ year }}: {{ genre }}</div>

      <div class="songTitle ml-6 truncate text-2xl font-bold">{{ song.rank }}: {{ song.title }}</div>
      <div class="songArtist ml-10 truncate text-2xl">{{ song.artist }}</div>
    </div>
  </div>
</template>

<style scoped lang="sass">
$background-color: #f0f0f0
$box-background-color: #ccc
$box-selected-background-color: aliceblue
$box-border-color: #999
$left-bar-color: burlywood

.song
  width: 25%
  height: 150px

  .foreground
    position: relative
    top: -63px

    .songTitle, .songArtist
      color: blue

  .background
    width: 182px
    height: 66px
    background: url(/controls/rectangularButtons.png) -423px -11px
    text-align: center
    vertical-align: middle
    scale: 173% 249%
    position: relative
    left: 66px
    top: 50px

  .song-button
    width: 80px
    height: 46px
    background: url(/controls/UIbottonsKit.png) -296px -138px
    text-align: center

    div
      padding-top: 10px
      color: antiquewhite
      @apply font-bold

  .unavailable-badge
    min-height: 46px
    margin: 0 8px 4px 8px
    padding: 6px 8px
    color: #fff
    background: #8b0000
    border-radius: 6px
    font-weight: bold
    font-size: 1.15em
    line-height: 1.15em
    text-align: center

  &.unavailable
    .songTitle, .songArtist
      color: #5a1a1a

    .background
      filter: grayscale(0.7)
      opacity: 0.85

  &.selected
    background-color: $box-selected-background-color

    .background
      background: url(/controls/rectangularButtons.png) -423px -85px

    .foreground

      .songTitle, .songArtist
        color: white

      .unavailable-badge
        color: #fff
        background: #5a0000

      .song-button
        background: url(/controls/UIbottonsKit.png) -492px -138px

        div
          color: greenyellow

.song
  &.no-play
    width: 310px
    height: fit-content

    .songArtist
      line-height: 0.9em

    .foreground
      top: -17px
      left: 7px
</style>
