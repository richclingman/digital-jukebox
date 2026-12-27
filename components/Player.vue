<script setup>
import { computed, ref, watch } from 'vue';
import { UNAVAILABLE_SONG_LABEL, isValidYoutubeIdFormat } from '~/utils/youtube';

const props = defineProps({
  genre: { type: String, default: '' },
  year: { type: [Number, String], default: '' },
  song: { type: Object, default: () => ({}) },
  unavailable: { type: Boolean, default: false },
  stubPlayer: { type: Boolean, default: false },
});

const emit = defineEmits(['playback-error']);

const isLoaded = ref(false);
const playerState = ref('idle');
const video = ref();

const hasSong = computed(() => Boolean(props.song?.title));
const videoId = computed(() => (typeof props.song?.ytVideoId === 'string' ? props.song.ytVideoId.trim() : ''));
const canPlay = computed(() => hasSong.value && !props.unavailable && isValidYoutubeIdFormat(videoId.value));

const statusLabel = computed(() => {
  if (!hasSong.value) {
    return 'Tap a song to play';
  }
  if (props.unavailable || !isValidYoutubeIdFormat(videoId.value) || playerState.value === 'error') {
    return UNAVAILABLE_SONG_LABEL;
  }
  if (playerState.value === 'player-error') {
    return 'Could not start this song. Please try again.';
  }
  if (playerState.value === 'loading' || !isLoaded.value) {
    return 'Loading song…';
  }
  if (playerState.value === 'playing') {
    return 'Now playing';
  }
  if (playerState.value === 'paused') {
    return 'Paused';
  }
  if (playerState.value === 'ended') {
    return 'Song finished';
  }
  if (playerState.value === 'buffering') {
    return 'Loading song…';
  }
  return 'Ready to play';
});

const statusKind = computed(() => {
  if (!hasSong.value) {
    return 'idle';
  }
  if (props.unavailable || playerState.value === 'error' || playerState.value === 'player-error' || !isValidYoutubeIdFormat(videoId.value)) {
    return 'error';
  }
  return playerState.value;
});

function resetForSong() {
  isLoaded.value = false;
  if (!hasSong.value) {
    playerState.value = 'idle';
    return;
  }
  if (!canPlay.value) {
    playerState.value = 'error';
    return;
  }
  playerState.value = 'loading';
  if (props.stubPlayer) {
    isLoaded.value = true;
    playerState.value = 'playing';
  }
}

function stateChange(event) {
  const code = event?.data;
  if (code === 1) {
    playerState.value = 'playing';
  } else if (code === 2) {
    playerState.value = 'paused';
  } else if (code === 0) {
    playerState.value = 'ended';
  } else if (code === 3) {
    playerState.value = 'buffering';
  } else if (code === 5) {
    playerState.value = 'paused';
  }
}

function handleReady() {
  isLoaded.value = true;
  if (playerState.value === 'loading') {
    playerState.value = 'playing';
  }
  try {
    video.value?.player?.playVideo?.();
  } catch {
    // Autoplay can be blocked; resident can still use the large player controls.
  }
}

function handleError(event) {
  const code = event?.data;
  const videoUnavailable = code === 2 || code === 5 || code === 100 || code === 101 || code === 150;
  playerState.value = videoUnavailable ? 'error' : 'player-error';
  if (videoUnavailable) {
    emit('playback-error', {
      song: props.song,
      videoId: videoId.value,
      code,
    });
  }
}

watch(
  () => [props.song?.ytVideoId, props.song?.title, props.unavailable, props.stubPlayer],
  () => {
    resetForSong();
  },
  { immediate: true },
);
</script>

<template>
  <div class="player" data-testid="player">
    <div
      class="status"
      :class="statusKind"
      data-testid="playback-status"
      role="status"
      aria-live="polite"
    >
      {{ statusLabel }}
    </div>

    <div v-if="hasSong" class="now-playing-meta" data-testid="player-song-title">
      {{ song.title }}
      <span v-if="song.artist"> — {{ song.artist }}</span>
    </div>

    <div v-if="canPlay && stubPlayer" class="stub-player" data-testid="stub-player">
      Playing {{ song.title }}
    </div>

    <div v-else-if="canPlay" class="flex items-center justify-center p-5">
      <ScriptYouTubePlayer
        :key="videoId"
        ref="video"
        trigger="immediate"
        :video-id="videoId"
        class="group"
        @ready="handleReady"
        @state-change="stateChange"
        @error="handleError"
      >
        <template #awaitingLoad>
          <div class="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 h-[48px] w-[68px]">
            <svg height="100%" version="1.1" viewBox="0 0 68 48" width="100%">
              <path
                d="M66.52,7.74c-0.78-2.93-2.49-5.41-5.42-6.19C55.79,.13,34,0,34,0S12.21,.13,6.9,1.55 C3.97,2.33,2.27,4.81,1.48,7.74C0.06,13.05,0,24,0,24s0.06,10.95,1.48,16.26c0.78,2.93,2.49,5.41,5.42,6.19 C12.21,47.87,34,48,34,48s21.79-0.13,27.1-1.55c2.93-0.78,4.64-3.26,5.42-6.19C67.94,34.95,68,24,68,24S67.94,13.05,66.52,7.74z"
                fill="#f00"
              />
              <path d="M 45,24 27,14 27,34" fill="#fff" />
            </svg>
          </div>
        </template>
      </ScriptYouTubePlayer>
    </div>

    <div v-else-if="hasSong" class="unavailable-panel" data-testid="player-unavailable">
      {{ UNAVAILABLE_SONG_LABEL }}
    </div>
  </div>
</template>

<style scoped lang="sass">
.player
  margin-top: 12px

.status
  margin: 8px 10px
  padding: 12px 10px
  border: 4px solid #333
  border-radius: 10px
  text-align: center
  font-size: 1.8em
  font-weight: bold
  line-height: 1.2em
  background: #fff8dc
  color: #1a1a1a

  &.playing
    background: #d9f7d9
    color: #0b4d0b

  &.paused, &.ended, &.ready
    background: #fff3c4

  &.loading, &.buffering
    background: #dcecff

  &.error
    background: #ffd6d6
    color: #7a0000
    border-color: #7a0000

  &.idle
    background: #eef6ff

.now-playing-meta
  margin: 0 12px 8px
  text-align: center
  font-size: 1.3em
  font-weight: bold

.stub-player, .unavailable-panel
  margin: 10px
  min-height: 180px
  display: flex
  align-items: center
  justify-content: center
  text-align: center
  font-size: 1.6em
  font-weight: bold
  border: 4px solid #333
  border-radius: 10px
  padding: 16px

.unavailable-panel
  background: #ffd6d6
  color: #7a0000
  border-color: #7a0000
</style>
