const root = document.documentElement;
const slider = document.getElementById("time");
const readout = document.getElementById("time-readout");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* The balcony view: sky colours at each hour, blended in between. */
const SKY = [
  [7, [255, 196, 150], [255, 232, 184]],
  [9, [116, 184, 222], [226, 242, 240]],
  [15, [104, 176, 218], [222, 240, 240]],
  [17, [122, 160, 196], [255, 214, 140]],
  [18, [104, 92, 140], [255, 146, 84]],
  [19, [20, 28, 58], [74, 62, 106]],
];
const mix = (a, b, f) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(" ")})`;

function paint(hour) {
  const i = Math.max(1, SKY.findIndex(([h]) => h >= hour));
  const [h0, top0, low0] = SKY[i - 1];
  const [h1, top1, low1] = SKY[i];
  const f = (hour - h0) / (h1 - h0);
  const day = (hour - 7) / 12;
  root.style.setProperty("--sky-top", mix(top0, top1, f));
  root.style.setProperty("--sky-low", mix(low0, low1, f));
  root.style.setProperty("--night", Math.max(0, (hour - 16.5) / 2.5).toFixed(3));
  root.style.setProperty("--sun-x", `${(12 + day * 76).toFixed(2)}%`);
  root.style.setProperty("--sun-y", `${(62 - Math.sin(Math.PI * (0.12 + day * 0.88)) * 46).toFixed(2)}%`);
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
