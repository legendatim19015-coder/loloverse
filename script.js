const viewport = document.getElementById("viewport");
const world = document.getElementById("world");
const img = document.getElementById("map-img");
const svg = document.getElementById("overlay");

const infoPanel = document.getElementById("info-panel");
const infoTitle = document.getElementById("info-title");
const infoDesc = document.getElementById("info-desc");
const infoPlot = document.getElementById("info-plot");
const infoChars = document.getElementById("info-chars");
const infoPhotos = document.getElementById("info-photos");
const infoClose = document.getElementById("info-close");

let scale = 1, tx = 0, ty = 0;

function applyTransform() {
  world.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
}

function fitToScreen() {
  const vw = viewport.clientWidth;
  const vh = viewport.clientHeight;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return;
  scale = Math.min(1, vw / w, vh / h);
  tx = (vw - w * scale) / 2;
  ty = (vh - h * scale) / 2;
  applyTransform();
}

function buildHotspots(worlds) {
  svg.innerHTML = "";
  worlds.forEach(w => {
    if (!Array.isArray(w.polygon) || w.polygon.length < 3) return;
    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    poly.setAttribute("points", w.polygon.map(p => p[0] + "," + p[1]).join(" "));
    poly.setAttribute("class", "hotspot");
    poly.addEventListener("click", (e) => {
      e.stopPropagation();
      showInfo(w);
    });
    svg.appendChild(poly);
  });
}

function showInfo(w) {
  infoTitle.textContent = w.name || "Без названия";
  infoDesc.textContent = w.desc || "—";
  infoPlot.textContent = w.plot || "—";
  infoChars.textContent = w.characters || "—";

  infoPhotos.innerHTML = "";
  const photos = Array.isArray(w.photos) ? w.photos : [];
  if (photos.length === 0) {
    infoPhotos.innerHTML = `<p style="color:#888;">Нет фото</p>`;
  } else {
    photos.forEach(src => {
      const im = document.createElement("img");
      im.src = src;
      im.alt = w.name || "";
      im.addEventListener("click", () => window.open(src, "_blank"));
      infoPhotos.appendChild(im);
    });
  }

  document.querySelectorAll(".info-tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".info-tab-content").forEach(t => t.classList.remove("active"));
  document.querySelector(".info-tab[data-tab='desc']").classList.add("active");
  document.getElementById("tab-desc").classList.add("active");

  infoPanel.style.display = "block";
}

document.querySelectorAll(".info-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".info-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".info-tab-content").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById("tab-" + tab.dataset.tab).classList.add("active");
  });
});

infoClose.addEventListener("click", () => {
  infoPanel.style.display = "none";
});

// === ПАНОРАМИРОВАНИЕ И ЗУМ ===
let isPanning = false, panStartX = 0, panStartY = 0, panMoved = false;

viewport.addEventListener("mousedown", (e) => {
  if (e.target.closest(".hotspot")) return;
  isPanning = true;
  panMoved = false;
  viewport.classList.add("grabbing");
  panStartX = e.clientX - tx;
  panStartY = e.clientY - ty;
});

window.addEventListener("mousemove", (e) => {
  if (!isPanning) return;
  const newTx = e.clientX - panStartX;
  const newTy = e.clientY - panStartY;
  if (newTx !== tx || newTy !== ty) panMoved = true;
  tx = newTx;
  ty = newTy;
  applyTransform();
});

window.addEventListener("mouseup", () => {
  isPanning = false;
  viewport.classList.remove("grabbing");
});

viewport.addEventListener("wheel", (e) => {
  e.preventDefault();
  const factor = 1.1;
  const rect = viewport.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  const prev = scale;
  scale = e.deltaY < 0 ? scale * factor : scale / factor;
  scale = Math.min(Math.max(scale, 0.2), 8);

  tx = mx - (mx - tx) * (scale / prev);
  ty = my - (my - ty) * (scale / prev);
  applyTransform();
}, { passive: false });

// === СТАРТ ===
function start() {
  const data = window.MAP_DATA;
  if (!data || !data.image) {
    alert("Нет данных карты. Проверь hotspots.js");
    return;
  }
  img.src = data.image;
  img.onload = () => {
    world.style.width = img.naturalWidth + "px";
    world.style.height = img.naturalHeight + "px";
    svg.setAttribute("viewBox", `0 0 ${img.naturalWidth} ${img.naturalHeight}`);
    svg.setAttribute("width", img.naturalWidth);
    svg.setAttribute("height", img.naturalHeight);
    buildHotspots(data.worlds || []);
    fitToScreen();
  };
  img.onerror = () => {
    alert("Не удалось загрузить картинку: " + data.image);
  };
}

start();
