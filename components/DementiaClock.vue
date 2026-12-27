<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { getClockSnapshot, millisecondsUntilNextMinute } from '~/utils/clock';

defineProps(['location', 'city', 'state']);

const snapshot = getClockSnapshot();
const dayOfWeek = ref(snapshot.dayOfWeek);
const partOfDay = ref(snapshot.partOfDay);
const time = ref(snapshot.time);
const date = ref(snapshot.date);

let minuteTimeoutId = null;
let minuteIntervalId = null;

function updateClock() {
  const next = getClockSnapshot();
  dayOfWeek.value = next.dayOfWeek;
  partOfDay.value = next.partOfDay;
  time.value = next.time;
  date.value = next.date;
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
  <div class="clock" data-testid="dementia-clock">
    <div class="text-5xl">{{ dayOfWeek }}</div>
    <div class="text-3xl">{{ partOfDay }}</div>
    <div class="text-5xl pt-3" data-testid="clock-time">{{ time }}</div>
    <div class="text-3xl">{{ date }}</div>

    <div class="text-xl pt-3">{{ location }}</div>
    <div class="text-xl">{{ city }}, {{ state }}</div>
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
  height: 270px
  text-align: center
  font-weight: bold
  font-size: 1.2em
  line-height: 1.5em

  .time
    font-size: 3em
    line-height: 1.5em

  .day-of-week
    font-size: 1.5em

  .part-of-day
    font-size: 1.5em
</style>
