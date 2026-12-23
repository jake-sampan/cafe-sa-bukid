const root = document.documentElement;
const slider = document.getElementById("time");
const readout = document.getElementById("time-readout");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Light on the balcony photo: [hour, top colour, bottom colour, strength]. */
const SKY = [
  [7, [255, 206, 160], [255, 230, 196], 0.7],
  [9, [255, 240, 220], [255, 246, 232], 0],
  [15, [255, 236, 200], [255, 240, 214], 0],
  [17, [255, 206, 150], [255, 214, 150], 0.7],
  [18, [150, 116, 160], [255, 156, 100], 0.85],
  [19, [28, 38, 82], [70, 62, 110], 0.9],
];
const mix = (a, b, f) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(" ")})`;

function paint(hour) {
  const i = Math.max(1, SKY.findIndex(([h]) => h >= hour));
  const [h0, top0, low0, a0] = SKY[i - 1];
  const [h1, top1, low1, a1] = SKY[i];
  const f = (hour - h0) / (h1 - h0);
  root.style.setProperty("--sky-top", mix(top0, top1, f));
  root.style.setProperty("--sky-low", mix(low0, low1, f));
  root.style.setProperty("--tint", (a0 + (a1 - a0) * f).toFixed(3));
  readout.textContent = clock(hour);
  slider.setAttribute("aria-valuetext", clock(hour));
}

const local = manila(new Date());
const nowHour = Math.min(19, Math.max(7, local.getUTCHours() + local.getUTCMinutes() / 60));
let frame;
const show = (hour) => { slider.value = hour; paint(hour); };

slider.addEventListener("input", () => { cancelAnimationFrame(frame); paint(+slider.value); });

if (calm) {
  show(nowHour);
} else {
  // On arrival the day runs from opening time to the current hour in Lantapan.
  const start = performance.now();
  const step = (t) => {
    const p = Math.min(1, Math.max(0, (t - start) / 1800));
    show(7 + (nowHour - 7) * (1 - (1 - p) ** 3));
    if (p < 1) frame = requestAnimationFrame(step);
  };
  show(7);
  frame = requestAnimationFrame(step);
}

/* Opening status and the dated holiday notice. */
const refresh = () => {
  const { open, text } = cafeStatus(new Date());
  document.querySelectorAll("[data-status]").forEach((el) => {
    el.textContent = text;
    el.classList.toggle("is-open", open);
  });
  document.querySelectorAll("[data-until]").forEach((el) => {
    el.hidden = manila(new Date()).toISOString().slice(0, 10) > el.dataset.until;
  });
};
refresh();
setInterval(refresh, 60000);

/* Footer: one lantern for each of the next seven days. */
const lanterns = document.getElementById("lanterns");
const format = (day, options) => day.toLocaleDateString("en-US", { timeZone: "UTC", ...options });
const stamp = (day) => day.toISOString().slice(0, 10).replaceAll("-", "");
const week = nextDays(new Date(), 7);

function choose(i) {
  const { day, hours, open } = week[i];
  const weekend = [0, 6].includes(day.getUTCDay());
  const save = document.getElementById("day-save");
  document.getElementById("day-name").textContent = format(day, { weekday: "long", month: "long", day: "numeric" });
  document.getElementById("day-hours").textContent = open
    ? `Open ${clock(hours.open)} to ${clock(hours.close)}`
    : hours ? "Closed for the rest of today" : "Closed all day";
  document.getElementById("day-tip").textContent = !open ? "Pick a lit lantern to see a day we are open."
    : weekend ? "Weekends are busier. Call ahead if you have your heart set on a dish."
    : "Weekdays are the quieter time to come.";
  document.getElementById("day-hours").classList.toggle("shut", !open);
  save.hidden = !open;
  if (open) {
    save.href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
      action: "TEMPLATE",
      text: "Café sa Bukid",
      dates: `${stamp(day)}/${stamp(new Date(+day + DAY))}`,
      details: `Open ${clock(hours.open)} to ${clock(hours.close)}. Call 0930 400 9175.`,
      location: "Café sa Bukid, Kibangay, Lantapan, Bukidnon",
    });
  }
}

const first = Math.max(0, week.findIndex((d) => d.open));
week.forEach(({ day, hours, open }, i) => {
  const x = (i + 0.5) / week.length;
  const state = !open ? "Closed" : hours.close < REGULAR.close ? `Till ${clock(hours.close).replace(" PM", "")}` : "Open";
  const label = document.createElement("label");
  label.className = open ? "lantern lit" : "lantern";
  label.style.setProperty("--drop", 4 * x * (1 - x)); // follows the sag of the rope
  label.style.setProperty("--i", i);
  label.innerHTML = `<input type="radio" name="day"><span class="lamp">${day.getUTCDate()}</span><span class="day">${i ? format(day, { weekday: "short" }) : "Today"}</span><span class="state">${state}</span>`;
  const input = label.firstChild;
  input.setAttribute("aria-label", `${format(day, { weekday: "long", month: "long", day: "numeric" })}, ${state.toLowerCase()}`);
  input.checked = i === first;
  input.addEventListener("change", () => choose(i));
  lanterns.append(label);
});
choose(first);
lanterns.hidden = false;

if (!calm) {
  // The lanterns light one after another the first time they come into view.
  lanterns.classList.add("waiting");
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    lanterns.classList.remove("waiting");
    observer.disconnect();
  }, { threshold: 0.4 }).observe(lanterns);
}
