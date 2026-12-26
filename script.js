// === ДАННЫЕ ===
const DEFAULT_POINTS = [
  {
    id: "lololoshka",
    img: "img/lololoshka.png",
    x: 500, y: 400,
    w: 180, h: 180,
    title: "Лололошка",
    desc: "Главный герой вселенной.",
    shape: "M100,10 C150,10 190,50 190,100 C190,150 150,190 100,190 C50,190 10,150 10,100 C10,50 50,10 100,10 Z"
  }
];

let points = loadPoints();
let selectedId = null;

const map = document.getElementById("map");
const viewport = document.getElementById("viewport");
const infoPanel = document.getElementById("info-panel");
const infoTitle = document.getElementById("info-title");
const infoDesc = document.getElementById("info-desc");
const infoClose = document.getElementById("info-close");

// === ЗАГРУЗКА / СОХРАНЕНИЕ ===
function loadPoints() {
  const saved = localStorage.getItem("lololoshka-map");
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  return JSON.parse(JSON.stringify(DEFAULT_POINTS));
}

function savePoints() {
  localStorage.setItem("lololoshka-map", JSON.stringify(points));
}

// === ОТРИСОВКА ТОЧЕК ===
function renderPoints() {
  map.innerHTML = "";
  points.forEach((p, i) => {
    const el = document.createElement("div");
    el.className = "point" + (p.id === selectedId ? " selected" : "");
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";
    el.style.width = p.w + "px";
    el.style.height = p.h + "px";
    el.dataset.id = p.id;

    const clipId = "clip-" + p.id + "-" + i;
    el.innerHTML = `
      <svg viewBox="0 0 200 200">
        <defs>
          <clipPath id="${clipId}">
            <path d="${p.shape}" />
          </clipPath>
        </defs>
        <image href="${p.img}" width="200" height="200"
               preserveAspectRatio="xMidYMid slice"
               clip-path="url(#${clipId})" />
      </svg>
    `;

    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (editorOpen) {
        selectPoint(p.id);
      } else {
        showInfo(p);
      }
    });

    map.appendChild(el);
  });
}

function showInfo(p) {
  infoTitle.textContent = p.title;
  infoDesc.textContent = p.desc;
  infoPanel.style.display = "block";
}

infoClose.addEventListener("click", () => {
  infoPanel.style.display = "none";
});

// === ЗУМ И ПЕРЕТАСКИВАНИЕ ===
let scale = 1, tx = 0, ty = 0;
let isDragging = false, startX = 0, startY = 0;

function applyTransform() {
  map.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
}

viewport.addEventListener("mousedown", (e) => {
  if (e.target.closest(".point")) return;
  isDragging = true;
  viewport.classList.add("grabbing");
  startX = e.clientX - tx;
  startY = e.clientY - ty;
});

window.addEventListener("mousemove", (e) => {
  if (!isDragging) return;
  tx = e.clientX - startX;
  ty = e.clientY - startY;
  applyTransform();
});

window.addEventListener("mouseup", () => {
  isDragging = false;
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
let editorOpen = false;
const editorToggle = document.getElementById("editor-toggle");
const editorPanel = document.getElementById("editor-panel");
const pointList = document.getElementById("point-list");
const pointForm = document.getElementById("point-form");
const addPointBtn = document.getElementById("add-point");

const fTitle = document.getElementById("f-title");
const fDesc = document.getElementById("f-desc");
const fImg = document.getElementById("f-img");
const fFile = document.getElementById("f-file");
const fX = document.getElementById("f-x");
const fY = document.getElementById("f-y");
const fW = document.getElementById("f-w");
const fH = document.getElementById("f-h");
const fShape = document.getElementById("f-shape");
const savePointBtn = document.getElementById("save-point");
const deletePointBtn = document.getElementById("delete-point");

editorToggle.addEventListener("click", () => {
  editorOpen = !editorOpen;
  editorPanel.style.display = editorOpen ? "block" : "none";
  editorToggle.textContent = editorOpen ? "✕ Закрыть" : "✎ Редактор";
  if (!editorOpen) {
    selectedId = null;
    pointForm.style.display = "none";
    renderPoints();
  }
  renderPointList();
});

function renderPointList() {
  pointList.innerHTML = "";
  points.forEach(p => {
    const item = document.createElement("div");
    item.className = "point-item" + (p.id === selectedId ? " active" : "");
    item.innerHTML = `<span>${p.title || "Без названия"}</span>`;
    item.addEventListener("click", () => selectPoint(p.id));
    pointList.appendChild(item);
  });
}

function selectPoint(id) {
  selectedId = id;
  const p = points.find(x => x.id === id);
  if (!p) return;

  fTitle.value = p.title;
  fDesc.value = p.desc;
  fImg.value = p.img;
  fX.value = p.x;
  fY.value = p.y;
  fW.value = p.w;
  fH.value = p.h;
  fShape.value = p.shape;

  pointForm.style.display = "block";
  renderPointList();
  renderPoints();
}

addPointBtn.addEventListener("click", () => {
  const id = "point-" + Date.now();
  const newPoint = {
    id,
    img: "img/placeholder.png",
    x: 300, y: 300,
    w: 160, h: 160,
    title: "Новая точка",
    desc: "Описание...",
    shape: "M100,10 C150,10 190,50 190,100 C190,150 150,190 100,190 C50,190 10,150 10,100 C10,50 50,10 100,10 Z"
  };
  points.push(newPoint);
  savePoints();
  renderPoints();
  renderPointList();
  selectPoint(id);
});

savePointBtn.addEventListener("click", () => {
  const p = points.find(x => x.id === selectedId);
  if (!p) return;

  p.title = fTitle.value;
  p.desc = fDesc.value;
  p.img = fImg.value;
  p.x = Number(fX.value);
  p.y = Number(fY.value);
  p.w = Number(fW.value);
  p.h = Number(fH.value);
  p.shape = fShape.value;

  savePoints();
  renderPoints();
  renderPointList();
});

deletePointBtn.addEventListener("click", () => {
  points = points.filter(x => x.id !== selectedId);
  selectedId = null;
  pointForm.style.display = "none";
  savePoints();
  renderPoints();
  renderPointList();
});

// Загрузка файла как картинки (в base64, чтобы сохранялось в localStorage)
fFile.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    fImg.value = reader.result;
  };
  reader.readAsDataURL(file);
});

// === ЭКСПОРТ / ИМПОРТ JSON ===
document.getElementById("export-json").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(points, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "map-points.json";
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
      if (Array.isArray(data)) {
        points = data;
        savePoints();
        renderPoints();
        renderPointList();
        selectedId = null;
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
renderPoints();
renderPointList();
applyTransform();
