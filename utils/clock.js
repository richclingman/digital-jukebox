const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function getPartOfDay(hour) {
  if (hour > 21 || hour < 6) {
    return 'Night';
  }
  if (hour < 12) {
    return 'Morning';
  }
  if (hour < 18) {
    return 'Afternoon';
  }
  return 'Evening';
}

export function formatHour12(hour) {
  const hour12 = hour % 12;
  return hour12 === 0 ? 12 : hour12;
}

export function formatClockTime(date = new Date()) {
  const hour = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const amPm = hour >= 12 ? 'PM' : 'AM';
  return `${formatHour12(hour)}:${minutes} ${amPm}`;
}

export function formatClockDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function getClockSnapshot(date = new Date()) {
  const hour = date.getHours();
  return {
    dayOfWeek: DAYS[date.getDay()],
    partOfDay: getPartOfDay(hour),
    time: formatClockTime(date),
    date: formatClockDate(date),
  };
}

export function millisecondsUntilNextMinute(date = new Date()) {
  return (60 - date.getSeconds()) * 1000 - date.getMilliseconds();
}
