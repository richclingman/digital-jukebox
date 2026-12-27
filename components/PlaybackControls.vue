<script setup>
defineProps({
  disabled: { type: Boolean, default: false },
  playing: { type: Boolean, default: false },
  paused: { type: Boolean, default: false },
  volume: { type: Number, default: 80 },
  statusText: { type: String, default: 'Ready' },
});

defineEmits(['toggle', 'stop', 'volume-down', 'volume-up']);
</script>

<template>
  <div class="playback-controls" data-testid="playback-controls">
    <div class="playback-state" data-testid="playback-state-label">
      {{ statusText }}
    </div>

    <div class="control-row">
      <button
        type="button"
        class="control play-pause"
        data-testid="control-play-pause"
        :disabled="disabled"
        :aria-label="playing ? 'Pause' : 'Play'"
        @click="$emit('toggle')"
      >
        {{ playing ? 'Pause' : 'Play' }}
      </button>

      <button
        type="button"
        class="control stop"
        data-testid="control-stop"
        :disabled="disabled"
        aria-label="Stop"
        @click="$emit('stop')"
      >
        Stop
      </button>
    </div>

    <div class="control-row volume-row">
      <button
        type="button"
        class="control volume"
        data-testid="control-volume-down"
        :disabled="disabled || volume <= 0"
        aria-label="Volume down"
        @click="$emit('volume-down')"
      >
        Volume −
      </button>

      <div class="volume-readout" data-testid="volume-readout" aria-live="polite">
        Volume {{ volume }}%
      </div>

      <button
        type="button"
        class="control volume"
        data-testid="control-volume-up"
        :disabled="disabled || volume >= 100"
        aria-label="Volume up"
        @click="$emit('volume-up')"
      >
        Volume +
      </button>
    </div>
  </div>
</template>

<style scoped lang="sass">
.playback-controls
  margin: 8px 10px 12px
  padding: 10px
  border: 4px solid #222
  border-radius: 12px
  background: #fffef6

.playback-state
  text-align: center
  font-size: 1.5em
  font-weight: bold
  margin-bottom: 8px
  color: #111

.control-row
  display: flex
  gap: 10px
  margin-top: 8px

.control
  flex: 1
  min-height: 72px
  border: 4px solid #1d3557
  border-radius: 12px
  background: #1d4e89
  color: #fff
  font-size: 1.6em
  font-weight: bold
  cursor: pointer

  &:focus-visible
    outline: 4px solid #f4a261
    outline-offset: 2px

  &:disabled
    background: #9aa5b1
    border-color: #6b7280
    color: #f3f4f6
    cursor: not-allowed

.play-pause
  background: #0b6e4f
  border-color: #084c37

.stop
  background: #9b2226
  border-color: #6a1518

.volume-row
  align-items: stretch

.volume-readout
  flex: 1.1
  min-height: 72px
  display: flex
  align-items: center
  justify-content: center
  border: 4px solid #222
  border-radius: 12px
  background: #fff3c4
  color: #111
  font-size: 1.35em
  font-weight: bold
  text-align: center
</style>
