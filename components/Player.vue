<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import PlaybackControls from '~/components/PlaybackControls.vue';
import { UNAVAILABLE_SONG_LABEL, isValidYoutubeIdFormat } from '~/utils/youtube';
import {
  DEFAULT_VOLUME,
  PLACEHOLDER_VIDEO_ID,
  YOUTUBE_PRELOAD_VARS,
  pausePlayer,
  playVideoId,
  resolvePlayerInstance,
  setPlayerVolume,
  stopPlayer,
} from '~/utils/player';

const props = defineProps({
  genre: { type: String, default: '' },
  year: { type: [Number, String], default: '' },
  song: { type: Object, default: () => ({}) },
  unavailable: { type: Boolean, default: false },
  stubPlayer: { type: Boolean, default: false },
  playNonce: { type: Number, default: 0 },
});

const emit = defineEmits(['playback-error', 'playback-state']);

const isLoaded = ref(false);
const playerState = ref('idle');
const video = ref();
const clientMounted = ref(false);
const volume = ref(DEFAULT_VOLUME);
const pendingGesturePlay = ref(false);
const placeholderVideoId = PLACEHOLDER_VIDEO_ID;
let kickPlayTimer = null;

const hasSong = computed(() => Boolean(props.song?.title));
const videoId = computed(() => (typeof props.song?.ytVideoId === 'string' ? props.song.ytVideoId.trim() : ''));
const canPlay = computed(() => hasSong.value && !props.unavailable && isValidYoutubeIdFormat(videoId.value));

const playerVars = computed(() => ({
  ...YOUTUBE_PRELOAD_VARS,
  origin: typeof window !== 'undefined' ? window.location.origin : undefined,
}));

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
  if (playerState.value === 'stopped') {
    return 'Stopped';
  }
  if (playerState.value === 'loading' || (!isLoaded.value && !props.stubPlayer && canPlay.value)) {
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

const controlStatusText = computed(() => {
  if (!canPlay.value) {
    return hasSong.value ? UNAVAILABLE_SONG_LABEL : 'Choose a song';
  }
  if (playerState.value === 'playing' || playerState.value === 'buffering') {
    return 'Playing';
  }
  if (playerState.value === 'paused') {
    return 'Paused';
  }
  if (playerState.value === 'stopped') {
    return 'Stopped';
  }
  if (playerState.value === 'ended') {
    return 'Finished';
  }
  return statusLabel.value;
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

function currentPlayer() {
  return resolvePlayerInstance(video.value);
}

function emitPlaybackState() {
  emit('playback-state', {
    state: playerState.value,
    volume: volume.value,
    playing: playerState.value === 'playing' || playerState.value === 'buffering',
  });
}

function setPlayerState(next) {
  playerState.value = next;
  emitPlaybackState();
}

function resetForSong() {
  if (!hasSong.value) {
    setPlayerState('idle');
    return;
  }
  if (!canPlay.value) {
    setPlayerState('error');
    stopPlayback();
    return;
  }
  setPlayerState('loading');
  if (props.stubPlayer) {
    isLoaded.value = true;
    setPlayerState('playing');
  }
}

function startPlaybackFromGesture(song = props.song) {
  const nextId = typeof song?.ytVideoId === 'string' ? song.ytVideoId.trim() : '';
  if (!song?.title || props.unavailable || !isValidYoutubeIdFormat(nextId)) {
    pendingGesturePlay.value = false;
    resetForSong();
    return false;
  }

  pendingGesturePlay.value = true;
  setPlayerState(props.stubPlayer ? 'playing' : 'loading');

  if (props.stubPlayer) {
    isLoaded.value = true;
    pendingGesturePlay.value = false;
    setPlayerState('playing');
    return true;
  }

  const player = currentPlayer();
  if (!player) {
    return false;
  }

  const started = playVideoId(player, nextId);
  setPlayerVolume(player, volume.value);
  if (started) {
    pendingGesturePlay.value = false;
    kickPlay(player);
  }
  return started;
}

function kickPlay(player) {
  if (kickPlayTimer) {
    clearInterval(kickPlayTimer);
  }
  let attempts = 0;
  kickPlayTimer = setInterval(() => {
    attempts += 1;
    try {
      player?.playVideo?.();
    } catch {
      // Keep trying briefly if the iframe is still settling.
    }
    if (attempts >= 8 || playerState.value === 'playing') {
      clearInterval(kickPlayTimer);
      kickPlayTimer = null;
    }
  }, 250);
}

function pausePlayback() {
  if (props.stubPlayer) {
    if (canPlay.value) {
      setPlayerState('paused');
    }
    return;
  }
  pausePlayer(currentPlayer());
  if (canPlay.value) {
    setPlayerState('paused');
  }
}

function resumePlayback() {
  if (!canPlay.value) {
    return;
  }
  if (props.stubPlayer) {
    setPlayerState('playing');
    return;
  }
  const player = currentPlayer();
  playVideoId(player, videoId.value);
  setPlayerState('playing');
}

function togglePlayback() {
  if (playerState.value === 'playing' || playerState.value === 'buffering') {
    pausePlayback();
    return;
  }
  resumePlayback();
}

function stopPlayback() {
  pendingGesturePlay.value = false;
  if (props.stubPlayer) {
    if (hasSong.value && canPlay.value) {
      setPlayerState('stopped');
    }
    return;
  }
  stopPlayer(currentPlayer());
  if (hasSong.value && canPlay.value) {
    setPlayerState('stopped');
  }
}

function changeVolume(delta) {
  volume.value = setPlayerVolume(currentPlayer(), volume.value + delta);
  emitPlaybackState();
  return volume.value;
}

function stateChange(event) {
  const code = event?.data;
  if (code === 1) {
    setPlayerState('playing');
  } else if (code === 2) {
    setPlayerState('paused');
  } else if (code === 0) {
    setPlayerState('ended');
  } else if (code === 3) {
    setPlayerState('buffering');
  } else if (code === 5) {
    if (playerState.value !== 'stopped') {
      setPlayerState('paused');
    }
  }
}

function handleReady() {
  isLoaded.value = true;
  const player = currentPlayer();
  // YouTube reports 100% until we set a volume. Keep the kiosk default of 80%.
  volume.value = setPlayerVolume(player, DEFAULT_VOLUME);

  if (pendingGesturePlay.value && canPlay.value) {
    playVideoId(player, videoId.value);
    pendingGesturePlay.value = false;
    kickPlay(player);
    return;
  }

  if (!canPlay.value) {
    pausePlayer(player);
    try {
      player?.mute?.();
    } catch {
      // Ignore mute failures on a warming player.
    }
  }
}

function handleError(event) {
  if (!canPlay.value) {
    return;
  }
  const code = event?.data;
  const videoUnavailable = code === 2 || code === 5 || code === 100 || code === 101 || code === 150;
  setPlayerState(videoUnavailable ? 'error' : 'player-error');
  if (videoUnavailable) {
    emit('playback-error', {
      song: props.song,
      videoId: videoId.value,
      code,
    });
  }
}

watch(
  () => [props.song?.ytVideoId, props.song?.title, props.unavailable, props.stubPlayer, props.playNonce],
  () => {
    resetForSong();
    if (canPlay.value && props.playNonce > 0) {
      startPlaybackFromGesture(props.song);
    }
  },
  { immediate: true, flush: 'sync' },
);

onMounted(() => {
  clientMounted.value = true;
});

onUnmounted(() => {
  if (kickPlayTimer) {
    clearInterval(kickPlayTimer);
    kickPlayTimer = null;
  }
});

defineExpose({
  startPlaybackFromGesture,
  pausePlayback,
  resumePlayback,
  togglePlayback,
  stopPlayback,
  changeVolume,
  playerState,
  volume,
  statusLabel,
});
</script>

<template>
  <div class="player" data-testid="player" :data-player-state="playerState">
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

    <PlaybackControls
      :disabled="!canPlay"
      :playing="playerState === 'playing' || playerState === 'buffering'"
      :paused="playerState === 'paused' || playerState === 'stopped' || playerState === 'ended'"
      :volume="volume"
      :status-text="controlStatusText"
      @toggle="togglePlayback"
      @stop="stopPlayback"
      @volume-down="changeVolume(-10)"
      @volume-up="changeVolume(10)"
    />

    <div v-if="canPlay && stubPlayer" class="stub-player" data-testid="stub-player">
      Playing {{ song.title }}
    </div>

    <div v-else-if="!stubPlayer" class="video-shell" data-testid="youtube-player-shell">
      <ScriptYouTubePlayer
        v-if="clientMounted"
        ref="video"
        trigger="immediate"
        :video-id="placeholderVideoId"
        :player-vars="playerVars"
        :width="420"
        :height="236"
        class="group youtube-player"
        data-testid="youtube-player"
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
      <div
        v-if="!canPlay"
        class="player-cover"
        :data-testid="hasSong ? 'player-unavailable' : 'player-cover'"
      >
        {{ hasSong ? UNAVAILABLE_SONG_LABEL : 'Tap a song to play' }}
      </div>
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

  &.paused, &.ended, &.ready, &.stopped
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

.video-shell
  position: relative
  margin: 8px 10px
  min-height: 236px
  background: #000
  border: 4px solid #333
  border-radius: 10px
  overflow: hidden

  :deep(iframe)
    pointer-events: none !important

.video-shell::after
  content: ''
  position: absolute
  inset: 0
  z-index: 3
  background: transparent

.player-cover
  position: absolute
  inset: 0
  display: flex
  align-items: center
  justify-content: center
  text-align: center
  padding: 16px
  background: #111
  color: #fff
  font-size: 1.5em
  font-weight: bold
  z-index: 4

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
