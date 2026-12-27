<script setup>
defineProps(['song', 'genre', 'year', 'unavailable']);
</script>

<template>
  <div v-if="song?.title" class="songs" data-testid="now-playing">
    <SongButton
      :no-play="true"
      :selected="true"
      :song="song"
      :genre="genre"
      :year="year"
      :unavailable="unavailable"
    />
  </div>
</template>

<style scoped lang="sass">
</style>
