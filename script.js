// === ДАННЫЕ ===
const FALLBACK_SHAPE = "M100,10 C150,10 190,50 190,100 C190,150 150,190 100,190 C50,190 10,150 10,100 C10,50 50,10 100,10 Z";
const FALLBACK_IMG = "data:image/svg+xml;utf8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">
     <rect width="200" height="200" fill="#2a2a5a"/>
     <text x="100" y="105" font-size="16" fill="#8cf" text-anchor="middle" font-family="Arial">?</text>
   </svg>`
);

const DEFAULT_POINTS = [
  {
    id: "lololoshka",
    img: "img/lololoshka.png",
    x: 500, y: 400,
    w: 180, h: 180,
    title: "Лололошка",
    desc: "Главный герой вселенной.",
    plot: "Сюжет этого мира...",
    characters: "Персонажи этого мира...",
    photos: [],
    shape: FALLBACK_SHAPE
  }
];

const DEFAULT_CONNECTIONS = [];

let points = loadPoints();
let connections = loadConnections();
let selectedId = null;
let editorOpen = false;
let placingPointId = null;
let dragPointId = null;
let dragOffsetX = 0, dragOffsetY = 0;
let dragMoved = false;

const map = document.getElementById("map");
const viewport = document.getElementById("viewport");
const pointsLayer = document.getElementById("points-layer");
const connectionsLayer = document.getElementById("connections-layer");
const infoPanel = document.getElementById("info-panel");
const infoTitle = document.getElementById("info-title");
const infoDesc = document.getElementById("info-desc");
const infoPlot = document.getElementById("info-plot");
const infoChars = document.getElementById("info-chars");
const infoPhotos = document.getElementById("info-photos");
const infoClose = document.getElementById("info-close");

// === ЗАГРУЗКА / СОХРАНЕНИЕ ===
function loadPoints() {
  const saved = localStorage.getItem("lololoshka-points");
  if (saved) {
    try {
      const arr = JSON.parse(saved);
      if (Array.isArray(arr)) {
        return arr.map(p => ({
          ...p,
          shape: p.shape || FALLBACK_SHAPE,
          w: p.w || 160,
          h: p.h || 160,
          img: p.img || FALLBACK_IMG,
          plot: p.plot || "",
          characters: p.characters || "",
          photos: Array.isArray(p.photos) ? p.photos : []
        }));
      }
    } catch (e) {}
  }
  return JSON.parse(JSON.stringify(DEFAULT_POINTS));
}

function loadConnections() {
  const saved = localStorage.getItem("lololoshka-connections");
  if (saved) { try { return JSON.parse(saved); } catch (e) {} }
  return JSON.parse(JSON.stringify(DEFAULT_CONNECTIONS));
}

function saveAll() {
  localStorage.setItem("lololoshka-points", JSON.stringify(points));
  localStorage.setItem("lololoshka-connections", JSON.stringify(connections));
}

// === ОТРИСОВКА ===
function renderAll() {
  renderConnections();
  renderPoints();
}

function renderConnections() {
  connectionsLayer.innerHTML = "";
  connections.forEach(c => {
    const from = points.find(p => p.id === c.from);
    const to = points.find(p => p.id === c.to);
    if (!from || !to) return;

    const x1 = from.x + from.w / 2;
    const y1 = from.y + from.h / 2;
    const x2 = to.x + to.w / 2;
    const y2 = to.y + to.h / 2;
    const color = c.color || "#66ccff";

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    line.setAttribute("stroke", color);
    line.setAttribute("stroke-width", c.width || 2);
    connectionsLayer.appendChild(line);

    if (c.label) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", mx);
      text.setAttribute("y", my - 14);
      text.setAttribute("fill", color);
      text.textContent = c.label;
      connectionsLayer.appendChild(text);
    }
  });
}

function renderPoints() {
  pointsLayer.innerHTML = "";
  points.forEach((p, i) => {
    const el = document.createElement("div");
    el.className = "point" + (p.id === selectedId ? " selected" : "");
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";
    el.style.width = p.w + "px";
    el.style.height = p.h + "px";
    el.dataset.id = p.id;

    const clipId = "clip-" + p.id + "-" + i;
    const shape = p.shape || FALLBACK_SHAPE;
    const imgSrc = p.img || FALLBACK_IMG;

    el.innerHTML = `
      <svg viewBox="0 0 200 200">
        <defs>
          <clipPath id="${clipId}">
            <path d="${shape}" />
          </clipPath>
        </defs>
        <image href="${imgSrc}" width="200" height="200"
               preserveAspectRatio="xMidYMid slice"
               clip-path="url(#${clipId})" />
      </svg>
    `;

    el.addEventListener("pointerdown", (e) => {
      if (!editorOpen) return;
      e.stopPropagation();
      if (placingPointId) return;
      selectPoint(p.id);
      startDragPoint(e, p.id);
    });

    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!editorOpen) {
        showInfo(p);
        return;
      }
      if (placingPointId) {
        placingPointId = null;
        document.body.classList.remove("placing");
      }
    });

    pointsLayer.appendChild(el);
  });
}

// === ПАНЕЛЬ ИНФОРМАЦИИ ===
function showInfo(p) {
  infoTitle.textContent = p.title || "Без названия";
  infoDesc.textContent = p.desc || "—";
  infoPlot.textContent = p.plot || "—";
  infoChars.textContent = p.characters || "—";

  infoPhotos.innerHTML = "";
  const photos = Array.isArray(p.photos) ? p.photos : [];
  if (photos.length === 0) {
    infoPhotos.innerHTML = `<p style="color:#888;">Нет фото</p>`;
  } else {
    photos.forEach(src => {
      const img = document.createElement("img");
      img.src = src;
      img.alt = p.title || "";
      img.addEventListener("click", () => window.open(src, "_blank"));
      infoPhotos.appendChild(img);
    });
  }

  document.querySelectorAll(".info-tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".info-tab-content").forEach(t => t.classList.remove("active"));
  const descTab = document.querySelector(".info-tab[data-tab='desc']");
  if (descTab) descTab.classList.add("active");
  const descContent = document.getElementById("tab-desc");
  if (descContent) descContent.classList.add("active");

  infoPanel.style.display = "block";
}

// Вкладки
document.querySelectorAll(".info-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".info-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".info-tab-content").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    const target = document.getElementById("tab-" + tab.dataset.tab);
    if (target) target.classList.add("active");
  });
});

infoClose.addEventListener("click", () => {
  infoPanel.style.display = "none";
});

// === ПЕРЕТАСКИВАНИЕ ТОЧЕК ===
function startDragPoint(e, id) {
  const p = points.find(x => x.id === id);
  if (!p) return;

  dragPointId = id;
  dragMoved = false;

  const mapRect = map.getBoundingClientRect();
  const mouseMapX = (e.clientX - mapRect.left) / scale;
  const mouseMapY = (e.clientY - mapRect.top) / scale;

  dragOffsetX = mouseMapX - p.x;
  dragOffsetY = mouseMapY - p.y;

  const el = pointsLayer.querySelector(`[data-id="${p.id}"]`);
  if (el) {
    el.classList.add("dragging");
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
  }

  document.addEventListener("pointermove", onDragPointMove);
  document.addEventListener("pointerup", onDragPointUp);
}

function onDragPointMove(e) {
  if (!dragPointId) return;
  const p = points.find(x => x.id === dragPointId);
  if (!p) return;

  const mapRect = map.getBoundingClientRect();
  const mouseMapX = (e.clientX - mapRect.left) / scale;
  const mouseMapY = (e.clientY - mapRect.top) / scale;

  const newX = Math.round(mouseMapX - dragOffsetX);
  const newY = Math.round(mouseMapY - dragOffsetY);

  if (newX !== p.x || newY !== p.y) dragMoved = true;

  p.x = newX;
  p.y = newY;

  const el = pointsLayer.querySelector(`[data-id="${p.id}"]`);
  if (el) {
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";
  }
  renderConnections();

  if (selectedId === p.id) {
    const fx = document.getElementById("f-x");
    const fy = document.getElementById("f-y");
    if (fx) fx.value = p.x;
    if (fy) fy.value = p.y;
  }
}

function onDragPointUp() {
  if (dragPointId) {
    const el = pointsLayer.querySelector(`[data-id="${dragPointId}"]`);
    if (el) el.classList.remove("dragging");
  }
  if (dragPointId && dragMoved) {
    saveAll();
  }
  dragPointId = null;
  document.removeEventListener("pointermove", onDragPointMove);
  document.removeEventListener("pointerup", onDragPointUp);
}

// === ПЕРЕМЕЩЕНИЕ МИРА КЛИКОМ ПО КАРТЕ ===
function placeSelectedAt(clientX, clientY) {
  if (!placingPointId) return false;
  const p = points.find(x => x.id === placingPointId);
  if (!p) return false;

  const mapRect = map.getBoundingClientRect();
  const mapX = (clientX - mapRect.left) / scale;
  const mapY = (clientY - mapRect.top) / scale;

  p.x = Math.round(mapX - p.w / 2);
  p.y = Math.round(mapY - p.h / 2);

  const fx = document.getElementById("f-x");
  const fy = document.getElementById("f-y");
  if (fx) fx.value = p.x;
  if (fy) fy.value = p.y;

  placingPointId = null;
  document.body.classList.remove("placing");
  saveAll();
  renderAll();
  return true;
}

let wasPanning = false;

viewport.addEventListener("click", (e) => {
  const wasPan = wasPanning;
  wasPanning = false;
  if (wasPan) return;
  if (e.target.closest(".point")) return;
  if (placingPointId) {
    placeSelectedAt(e.clientX, e.clientY);
  }
});

// === ЗУМ И ПЕРЕТАСКИВАНИЕ КАРТЫ ===
let scale = 1, tx = 0, ty = 0;
let isPanning = false, panStartX = 0, panStartY = 0;
let panMoved = false;

function applyTransform() {
  map.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
}

viewport.addEventListener("mousedown", (e) => {
  if (e.target.closest(".point")) return;
  if (placingPointId) return;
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
  if (isPanning && panMoved) wasPanning = true;
  isPanning = false;
  viewport.classList.remove("grabbing");
});

viewport.addEventListener("wheel", (e) => {
  e.preventDefault();
  const zoomFactor = 1.1;
  const rect = viewport.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  const prevScale = scale;
  scale = e.deltaY < 0 ? scale * zoomFactor : scale / zoomFactor;
  scale = Math.min(Math.max(scale, 0.3), 5);

  tx = mouseX - (mouseX - tx) * (scale / prevScale);
  ty = mouseY - (mouseY - ty) * (scale / prevScale);

  applyTransform();
}, { passive: false });

// === РЕДАКТОР ===
const editorToggle = document.getElementById("editor-toggle");
const editorPanel = document.getElementById("editor-panel");
const pointList = document.getElementById("point-list");
const connectionList = document.getElementById("connection-list");
const pointForm = document.getElementById("point-form");
const addPointBtn = document.getElementById("add-point");

const fTitle = document.getElementById("f-title");
const fDesc = document.getElementById("f-desc");
const fPlot = document.getElementById("f-plot");
const fChars = document.getElementById("f-chars");
const fImg = document.getElementById("f-img");
const fFile = document.getElementById("f-file");
const fPhotos = document.getElementById("f-photos");
const fW = document.getElementById("f-w");
const fH = document.getElementById("f-h");
const fX = document.getElementById("f-x");
const fY = document.getElementById("f-y");
const fShape = document.getElementById("f-shape");
const savePointBtn = document.getElementById("save-point");
const deletePointBtn = document.getElementById("delete-point");
const movePointBtn = document.getElementById("move-point");

const cFrom = document.getElementById("c-from");
const cTo = document.getElementById("c-to");
const cLabel = document.getElementById("c-label");
const cWidth = document.getElementById("c-width");
const cColor = document.getElementById("c-color");
const addConnectionBtn = document.getElementById("add-connection");

editorToggle.addEventListener("click", () => {
  editorOpen = !editorOpen;
  editorPanel.style.display = editorOpen ? "block" : "none";
  editorToggle.textContent = editorOpen ? "✕ Закрыть" : "✎ Редактор";
  if (!editorOpen) {
    selectedId = null;
    placingPointId = null;
    document.body.classList.remove("placing");
    pointForm.style.display = "none";
    renderPoints();
  }
  renderPointList();
  renderConnectionList();
  fillSelects();
});

function renderPointList() {
  pointList.innerHTML = "";
  points.forEach(p => {
    const item = document.createElement("div");
    item.className = "point-item" + (p.id === selectedId ? " active" : "");
    item.innerHTML = `<span>${p.title || "Без названия"}</span>
      <button class="del" data-del="${p.id}">✕</button>`;
    item.addEventListener("click", (e) => {
      if (e.target.classList.contains("del")) return;
      selectPoint(p.id);
    });
    item.querySelector(".del").addEventListener("click", (e) => {
      e.stopPropagation();
      deletePoint(p.id);
    });
    pointList.appendChild(item);
  });
}

function renderConnectionList() {
  connectionList.innerHTML = "";
  connections.forEach(c => {
    const from = points.find(p => p.id === c.from);
    const to = points.find(p => p.id === c.to);
    if (!from || !to) return;
    const item = document.createElement("div");
    item.className = "connection-item";
    item.innerHTML = `<span style="color:${c.color || "#66ccff"}">${from.title || "?"} → ${to.title || "?"}${c.label ? " (" + c.label + ")" : ""}</span>
      <button class="del" data-del="${c.id}">✕</button>`;
    item.querySelector(".del").addEventListener("click", (e) => {
      e.stopPropagation();
      deleteConnection(c.id);
    });
    connectionList.appendChild(item);
  });
}

function fillSelects() {
  cFrom.innerHTML = "";
  cTo.innerHTML = "";
  points.forEach(p => {
    const o1 = document.createElement("option");
    o1.value = p.id;
    o1.textContent = p.title || p.id;
    cFrom.appendChild(o1);

    const o2 = document.createElement("option");
    o2.value = p.id;
    o2.textContent = p.title || p.id;
    cTo.appendChild(o2);
  });
}

function selectPoint(id) {
  selectedId = id;
  placingPointId = null;
  document.body.classList.remove("placing");
  const p = points.find(x => x.id === id);
  if (!p) return;

  fTitle.value = p.title || "";
  fDesc.value = p.desc || "";
  fPlot.value = p.plot || "";
  fChars.value = p.characters || "";
  fImg.value = p.img || "";
  fPhotos.value = (p.photos || []).join("\n");
  fW.value = p.w;
  fH.value = p.h;
  fX.value = p.x;
  fY.value = p.y;
  fShape.value = p.shape || FALLBACK_SHAPE;

  pointForm.style.display = "block";
  renderPointList();
  renderPoints();
}

movePointBtn.addEventListener("click", () => {
  if (!selectedId) return;
  placingPointId = selectedId;
  document.body.classList.add("placing");
});

addPointBtn.addEventListener("click", () => {
  const id = "point-" + Date.now();
  const newPoint = {
    id,
    img: FALLBACK_IMG,
    x: 300, y: 300,
    w: 160, h: 160,
    title: "Новый мир",
    desc: "Описание...",
    plot: "",
    characters: "",
    photos: [],
    shape: FALLBACK_SHAPE
  };
  points.push(newPoint);
  saveAll();
  renderAll();
  renderPointList();
  fillSelects();
  selectPoint(id);
});

savePointBtn.addEventListener("click", () => {
  const p = points.find(x => x.id === selectedId);
  if (!p) return;

  p.title = fTitle.value;
  p.desc = fDesc.value;
  p.plot = fPlot.value;
  p.characters = fChars.value;
  p.img = fImg.value || FALLBACK_IMG;
  p.photos = fPhotos.value.split("\n").map(s => s.trim()).filter(Boolean);
  p.w = Number(fW.value) || 160;
  p.h = Number(fH.value) || 160;
  p.x = Number(fX.value) || 0;
  p.y = Number(fY.value) || 0;
  p.shape = fShape.value || FALLBACK_SHAPE;

  saveAll();
  renderAll();
  renderPointList();
  fillSelects();
});

deletePointBtn.addEventListener("click", () => {
  if (!selectedId) return;
  deletePoint(selectedId);
});

function deletePoint(id) {
  points = points.filter(x => x.id !== id);
  connections = connections.filter(c => c.from !== id && c.to !== id);
  if (selectedId === id) {
    selectedId = null;
    pointForm.style.display = "none";
  }
  if (placingPointId === id) {
    placingPointId = null;
    document.body.classList.remove("placing");
  }
  saveAll();
  renderAll();
  renderPointList();
  renderConnectionList();
  fillSelects();
}

fFile.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    fImg.value = reader.result;
  };
  reader.readAsDataURL(file);
});

// === СВЯЗИ ===
addConnectionBtn.addEventListener("click", () => {
  const from = cFrom.value;
  const to = cTo.value;
  if (!from || !to || from === to) {
    alert("Выбери два разных мира");
    return;
  }

  connections.push({
    id: "conn-" + Date.now(),
    from,
    to,
    label: cLabel.value,
    width: Math.min(Math.max(Number(cWidth.value) || 2, 1), 10),
    color: cColor.value || "#66ccff"
  });

  cLabel.value = "";
  saveAll();
  renderConnections();
  renderConnectionList();
});

function deleteConnection(id) {
  connections = connections.filter(c => c.id !== id);
  saveAll();
  renderConnections();
  renderConnectionList();
}

// === ЭКСПОРТ / ИМПОРТ JSON ===
document.getElementById("export-json").addEventListener("click", () => {
  const data = { points, connections };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "lololoshka-map.json";
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("import-json").addEventListener("click", () => {
  document.getElementById("import-file").click();
});

document.getElementById("import-file").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.points && Array.isArray(data.points)) {
        points = data.points.map(p => ({
          ...p,
          id: p.id || ("point-" + Math.random().toString(36).slice(2)),
          shape: p.shape || FALLBACK_SHAPE,
          w: p.w || 160,
          h: p.h || 160,
          img: p.img || FALLBACK_IMG,
          plot: p.plot || "",
          characters: p.characters || "",
          photos: Array.isArray(p.photos) ? p.photos : []
        }));
        const ids = new Set(points.map(p => p.id));
        connections = (Array.isArray(data.connections) ? data.connections : [])
          .filter(c => ids.has(c.from) && ids.has(c.to))
          .map(c => ({
            ...c,
            id: c.id || ("conn-" + Math.random().toString(36).slice(2)),
            color: c.color || "#66ccff",
            width: c.width || 2
          }));
        saveAll();
        renderAll();
        renderPointList();
        renderConnectionList();
        fillSelects();
        selectedId = null;
        placingPointId = null;
        document.body.classList.remove("placing");
        pointForm.style.display = "none";
      } else {
        alert("Неверный формат JSON");
      }
    } catch (err) {
      alert("Ошибка чтения JSON");
    }
  };
  reader.readAsText(file);
});

// === СТАРТ ===
renderAll();
renderPointList();
renderConnectionList();
fillSelects();
applyTransform();
