<script setup>
defineProps(['genre', 'selected']);
</script>

<template>
  <button
    type="button"
    class="genre"
    :class="{ selected: selected }"
    :data-testid="`genre-${genre.key}`"
    :aria-pressed="selected ? 'true' : 'false'"
    @click="$emit('click')"
  >
    {{ genre.name }}
  </button>
</template>

<style lang="sass" scoped>
.genre
  min-width: 170px
  min-height: 76px
  padding: 8px 16px
  border: 4px solid #1d3557
  border-radius: 12px
  background: #1d4e89
  color: #fff
  font-weight: bold
  font-size: 1.7em
  cursor: pointer

  &:focus-visible
    outline: 5px solid #f4a261
    outline-offset: 2px

  &.selected
    background: #0b6e4f
    border-color: #084c37
    box-shadow: inset 0 0 0 3px #d8f3dc
</style>
