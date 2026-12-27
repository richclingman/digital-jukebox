<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { getClockSnapshot, millisecondsUntilNextMinute } from '~/utils/clock';

defineProps(['location', 'city', 'state']);

// Keep SSR/prerender markup timezone-agnostic. Netlify bakes the build
// server's UTC clock into static HTML; filling these on mount avoids a
// Vue hydration mismatch when the browser is in local time.
const dayOfWeek = ref('');
const partOfDay = ref('');
const time = ref('');
const date = ref('');
const clockReady = ref(false);

let minuteTimeoutId = null;
let minuteIntervalId = null;

function updateClock() {
  const next = getClockSnapshot();
  dayOfWeek.value = next.dayOfWeek;
  partOfDay.value = next.partOfDay;
  time.value = next.time;
  date.value = next.date;
  clockReady.value = true;
}

onMounted(() => {
  updateClock();
  minuteTimeoutId = setTimeout(() => {
    updateClock();
    minuteIntervalId = setInterval(updateClock, 60_000);
  }, millisecondsUntilNextMinute());
});

onUnmounted(() => {
  if (minuteTimeoutId) {
    clearTimeout(minuteTimeoutId);
  }
  if (minuteIntervalId) {
    clearInterval(minuteIntervalId);
  }
});
</script>

<template>
  <div class="clock" data-testid="dementia-clock" :data-clock-ready="clockReady ? 'true' : 'false'">
    <div class="text-4xl">{{ dayOfWeek || '\u00a0' }}</div>
    <div class="text-2xl">{{ partOfDay || '\u00a0' }}</div>
    <div class="text-4xl pt-2" data-testid="clock-time">{{ time || '\u00a0' }}</div>
    <div class="text-2xl">{{ date || '\u00a0' }}</div>

    <div class="text-lg pt-2">{{ location }}</div>
    <div class="text-lg">{{ city }}, {{ state }}</div>
  </div>
</template>

<style scoped lang="sass">
$background-color: #f0f0f0
$box-background-color: #ccc
$box-selected-background-color: aliceblue
$box-border-color: #999
$left-bar-color: burlywood

.clock
  border: 5px solid $box-border-color
  min-height: 250px
  height: auto
  padding: 8px 6px 10px
  overflow: hidden
  text-align: center
  font-weight: bold
  font-size: 1.1em
  line-height: 1.25em

  .time
    font-size: 3em
    line-height: 1.5em

  .day-of-week
    font-size: 1.5em

  .part-of-day
    font-size: 1.5em
</style>
