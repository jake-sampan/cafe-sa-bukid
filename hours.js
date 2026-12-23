// Opening hours. Edit REGULAR for the normal day and SPECIAL for holidays (null = closed).
const REGULAR = { open: 7, close: 19 };
const SPECIAL = {
  "2026-12-23": { open: 7, close: 17 },
  "2026-12-24": null,
  "2026-12-25": null,
};

const DAY = 864e5;
// Philippine time is always UTC+8, so shift the clock and read the UTC fields.
const manila = (date) => new Date(+date + 8 * 36e5);
const hoursOn = (local) => {
  const key = local.toISOString().slice(0, 10);
  return key in SPECIAL ? SPECIAL[key] : REGULAR;
};
const clock = (h) => {
  const total = Math.round(h * 60);
  const hour = Math.floor(total / 60);
  const min = total % 60;
  return `${hour % 12 || 12}${min ? ":" + String(min).padStart(2, "0") : ""} ${hour < 12 ? "AM" : "PM"}`;
};

function cafeStatus(date) {
  const local = manila(date);
  const now = local.getUTCHours() + local.getUTCMinutes() / 60;
  const today = hoursOn(local);
  if (today && now >= today.open && now < today.close) {
    return { open: true, text: `Open now until ${clock(today.close)}` };
  }
  for (let i = today && now < today.open ? 0 : 1; i < 60; i++) {
    const day = new Date(+local + i * DAY);
    const hours = hoursOn(day);
    if (!hours) continue;
    const when = i === 0 ? "today" : i === 1 ? "tomorrow"
      : day.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
    return { open: false, text: `Closed now. Opens ${clock(hours.open)} ${when}` };
  }
  return { open: false, text: "Closed for now. Please call ahead" };
}

// The next `count` days from today; `open` is false once today's closing time has passed.
function nextDays(date, count) {
  const local = manila(date);
  const now = local.getUTCHours() + local.getUTCMinutes() / 60;
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(+local + i * DAY);
    const hours = hoursOn(day);
    return { day, hours, open: Boolean(hours) && !(i === 0 && now >= hours.close) };
  });
}

if (typeof module !== "undefined") module.exports = { cafeStatus, clock, nextDays };
