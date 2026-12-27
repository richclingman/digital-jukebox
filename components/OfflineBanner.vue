<script setup>
defineProps({
  offline: { type: Boolean, default: false },
});
</script>

<template>
  <div
    v-if="offline"
    class="offline-banner"
    data-testid="offline-banner"
    role="alert"
  >
    No internet connection
  </div>
</template>

<style scoped lang="sass">
.offline-banner
  position: fixed
  top: 0
  left: 0
  right: 0
  z-index: 50
  padding: 18px 16px
  background: #9b2226
  color: #fff
  text-align: center
  font-size: 2em
  font-weight: bold
  border-bottom: 6px solid #5c1012
</style>
