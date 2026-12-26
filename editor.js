const sidebar = document.getElementById("sidebar");
const canvas = document.getElementById("canvas");
const eWorldDiv = document.getElementById("e-world");
const eImg = document.getElementById("e-img");
const eOverlay = document.getElementById("e-overlay");

const eImageInput = document.getElementById("e-image");
const eLoadImageBtn = document.getElementById("e-load-image");
const eWorldList = document.getElementById("e-world-list");
const eAddWorld = document.getElementById("e-add-world");
const eWorldForm = document.getElementById("e-world-form");

const eName = document.getElementById("e-name");
const eDesc = document.getElementById("e-desc");
const ePlot = document.getElementById("e-plot");
const eChars = document.getElementById("e-chars");
const ePhotos = document.getElementById("e-photos");
const eClearPoints = document.getElementById("e-clear-points");
const eDeleteWorld = document.getElementById("e-delete-world");
const eExport = document.getElementById("e-export");

let data = loadData();
let selectedId = null;

function loadData() {
  const saved = localStorage.getItem("map-editor-data");
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  if (window.MAP_DATA) return JSON.parse(JSON.stringify(window.MAP_DATA));
  return { image: "img/map.png", worlds: [] };
}

function saveData() {
  localStorage.setItem("map-editor-data", JSON.stringify(data));
}

function init() {
  eImageInput.value = data.image || "img/map.png";
  if (data.image) loadImage(data.image);
  renderWorldList();
  renderOverlay();
}

function loadImage(src) {
  eImg.onload = () => {
    eWorldDiv.style.width = eImg.naturalWidth + "px";
    eWorldDiv.style.height = eImg.naturalHeight + "px";
    eOverlay.setAttribute("viewBox", `0 0 ${eImg.naturalWidth} ${eImg.naturalHeight}`);
    eOverlay.setAttribute("width", eImg.naturalWidth);
    eOverlay.setAttribute("height", eImg.naturalHeight);
    fitImage();
    renderOverlay();
  };
  eImg.onerror = () => alert("Не удалось загрузить картинку: " + src);
  eImg.src = src;
}

// Масштаб, чтобы картинка влезла в canvas
let viewScale = 1, viewTx = 0, viewTy = 0;

function applyView() {
  eWorldDiv.style.transform = `translate(${viewTx}px, ${viewTy}px) scale(${viewScale})`;
}

function fitImage() {
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  const w = eImg.naturalWidth;
  const h = eImg.naturalHeight;
  if (!w || !h) return;
  viewScale = Math.min(1, cw / w, ch / h) * 0.95;
  viewTx = (cw - w * viewScale) / 2;
  viewTy = (ch - h * viewScale) / 2;
  applyView();
}

function renderWorldList() {
  eWorldList.innerHTML = "";
  data.worlds.forEach(w => {
    const item = document.createElement("div");
    item.className = "world-item" + (w.id === selectedId ? " active" : "");
    item.textContent = w.name || "Без названия";
    item.addEventListener("click", () => selectWorld(w.id));
    eWorldList.appendChild(item);
  });
}

function selectWorld(id) {
  selectedId = id;
  const w = data.worlds.find(x => x.id === id);
  if (!w) return;

  eName.value = w.name || "";
  eDesc.value = w.desc || "";
  ePlot.value = w.plot || "";
  eChars.value = w.chars || w.characters || "";
  ePhotos.value = (w.photos || []).join("\n");

  eWorldForm.style.display = "block";
  renderWorldList();
  renderOverlay();
}

eAddWorld.addEventListener("click", () => {
  const id = "world-" + Date.now();
  data.worlds.push({
    id,
    name: "Новый мир",
    desc: "",
    plot: "",
    chars: "",
    photos: [],
    polygon: []
  });
  saveData();
  selectWorld(id);
  renderWorldList();
});

eName.addEventListener("input", () => {
  const w = data.worlds.find(x => x.id === selectedId);
  if (!w) return;
  w.name = eName.value;
  saveData();
  renderWorldList();
});

eDesc.addEventListener("input", () => {
  const w = data.worlds.find(x => x.id === selectedId);
  if (!w) return;
  w.desc = eDesc.value;
  saveData();
});

ePlot.addEventListener("input", () => {
  const w = data.worlds.find(x => x.id === selectedId);
  if (!w) return;
  w.plot = ePlot.value;
  saveData();
});

eChars.addEventListener("input", () => {
  const w = data.worlds.find(x => x.id === selectedId);
  if (!w) return;
  w.chars = eChars.value;
  saveData();
});

ePhotos.addEventListener("input", () => {
  const w = data.worlds.find(x => x.id === selectedId);
  if (!w) return;
  w.photos = ePhotos.value.split("\n").map(s => s.trim()).filter(Boolean);
  saveData();
});

eClearPoints.addEventListener("click", () => {
  const w = data.worlds.find(x => x.id === selectedId);
  if (!w) return;
  w.polygon = [];
  saveData();
  renderOverlay();
});

eDeleteWorld.addEventListener("click", () => {
  if (!selectedId) return;
  data.worlds = data.worlds.filter(w => w.id !== selectedId);
  selectedId = null;
  eWorldForm.style.display = "none";
  saveData();
  renderWorldList();
  renderOverlay();
});

eLoadImageBtn.addEventListener("click", () => {
  const src = eImageInput.value.trim();
  if (!src) return;
  data.image = src;
  saveData();
  loadImage(src);
});

// === КЛИК ПО КАРТЕ — ДОБАВИТЬ ВЕРШИНУ ===
function screenToImage(clientX, clientY) {
  const rect = eOverlay.getBoundingClientRect();
  const x = (clientX - rect.left) / rect.width * eImg.naturalWidth;
  const y = (clientY - rect.top) / rect.height * eImg.naturalHeight;
  return [Math.round(x), Math.round(y)];
}

canvas.addEventListener("click", (e) => {
  if (!selectedId) return;
  const w = data.worlds.find(x => x.id === selectedId);
  if (!w) return;
  const pt = screenToImage(e.clientX, e.clientY);
  w.polygon = w.polygon || [];
  w.polygon.push(pt);
  saveData();
  renderOverlay();
});

// === ПЕРЕРИСОВКА SVG ===
function renderOverlay() {
  eOverlay.innerHTML = "";
  data.worlds.forEach(w => {
    if (!Array.isArray(w.polygon) || w.polygon.length < 2) return;
    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    poly.setAttribute("points", w.polygon.map(p => p[0] + "," + p[1]).join(" "));
    if (w.id === selectedId) poly.setAttribute("class", "active");
    eOverlay.appendChild(poly);
  });

  const sel = data.worlds.find(w => w.id === selectedId);
  if (sel && Array.isArray(sel.polygon)) {
    sel.polygon.forEach(p => {
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", p[0]);
      c.setAttribute("cy", p[1]);
      c.setAttribute("r", 5);
      eOverlay.appendChild(c);
    });
  }
}

// === ЗУМ В РЕДАКТОРЕ ===
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  const factor = 1.1;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  const prev = viewScale;
  viewScale = e.deltaY < 0 ? viewScale * factor : viewScale / factor;
  viewScale = Math.min(Math.max(viewScale, 0.2), 8);

  viewTx = mx - (mx - viewTx) * (viewScale / prev);
  viewTy = my - (my - viewTy) * (viewScale / prev);
  applyView();
}, { passive: false });

// === ЭКСПОРТ ===
eExport.addEventListener("click", () => {
  const out = {
    image: data.image,
    worlds: data.worlds.map(w => ({
      id: w.id,
      name: w.name || "",
      desc: w.desc || "",
      plot: w.plot || "",
      characters: w.chars || "",
      photos: w.photos || [],
      polygon: w.polygon || []
    }))
  };
  const content = "window.MAP_DATA = " + JSON.stringify(out, null, 2) + ";\n";
  const blob = new Blob([content], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "hotspots.js";
  a.click();
  URL.revokeObjectURL(url);
});

// === СТАРТ ===
init();
window.addEventListener("resize", fitImage);
