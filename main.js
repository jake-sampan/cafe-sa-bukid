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
