<script setup>
defineProps(['year', 'selected', 'isValid']);
</script>

<template>
  <button
    type="button"
    class="year"
    :class="{ selected: selected }"
    :data-testid="`year-${year}`"
    :aria-pressed="selected ? 'true' : 'false'"
    :disabled="!isValid"
    @click="$emit('click')"
  >
    {{ year }}
  </button>
</template>

<style lang="sass" scoped>
.year
  flex: 1
  min-height: 72px
  margin: 0 3px
  border: 4px solid #1d3557
  border-radius: 12px
  background: #1d4e89
  color: #fff
  font-weight: bold
  font-size: 1.5em
  cursor: pointer

  &:focus-visible
    outline: 5px solid #f4a261
    outline-offset: 2px

  &.selected
    background: #0b6e4f
    border-color: #084c37
    box-shadow: inset 0 0 0 3px #d8f3dc

  &:disabled
    background: #d9e2ec
    border-color: #9fb3c8
    color: #627d98
    cursor: not-allowed
</style>
