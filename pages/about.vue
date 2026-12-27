<template>
  <main class="about-page">
    <ContentDoc path="/about">
      <template #not-found>
        <h1>Digital Jukebox</h1>
        <p>
          Play Top 100 songs from each year.
          <NuxtLink to="/jukebox">Open the jukebox</NuxtLink>
        </p>
      </template>
    </ContentDoc>
  </main>
</template>

<style scoped>
.about-page {
  max-width: 850px;
  margin: 0 auto;
  padding: 24px;
}
</style>
