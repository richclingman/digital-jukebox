export function pageScrollOffset({
  scrollTop = 0,
  clientHeight = 0,
  scrollHeight = 0,
  direction = 'down',
} = {}) {
  const pageSize = Math.max(Math.floor(clientHeight * 0.9), 180);
  const maxScroll = Math.max(0, scrollHeight - clientHeight);
  if (direction === 'up') {
    return Math.max(0, scrollTop - pageSize);
  }
  return Math.min(maxScroll, scrollTop + pageSize);
}

export function canPage({
  scrollTop = 0,
  clientHeight = 0,
  scrollHeight = 0,
  direction = 'down',
} = {}) {
  if (direction === 'up') {
    return scrollTop > 4;
  }
  return scrollTop + clientHeight < scrollHeight - 4;
}
