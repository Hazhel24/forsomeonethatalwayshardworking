const book = document.getElementById("book");
const coverButton = document.getElementById("coverButton");
const prevButton = document.getElementById("prevPage");
const nextButton = document.getElementById("nextPage");
const progressText = document.getElementById("progressText");
const leftPage = document.getElementById("leftPage");
const rightPage = document.getElementById("rightPage");
const leftPageNumber = document.getElementById("leftPageNumber");
const rightPageNumber = document.getElementById("rightPageNumber");
const pageTemplate = document.getElementById("pages");

const pages = Array.from(
  pageTemplate.content.querySelectorAll(".page-copy"),
).map((p) => p.cloneNode(true));

let spreadIndex = 0;
let isAnimating = false;
const FLIP_MS = 1000; // durasi sama dengan cover (1.3s terlalu lama, 1s pas)

/* ─────────────────────────────────────────
   HELPERS
───────────────────────────────────────── */
function isMobile() {
  return window.matchMedia("(max-width: 760px)").matches;
}
function pageStep() {
  return isMobile() ? 1 : 2;
}
function maxSpread() {
  return Math.max(0, Math.ceil(pages.length / pageStep()) - 1);
}

/* ─────────────────────────────────────────
   RENDER — tulis konten ke halaman kiri/kanan
───────────────────────────────────────── */
function renderSpread(index) {
  const step = pageStep();
  const start = index * step;
  const vis = pages.slice(start, start + step);

  leftPage.replaceChildren();
  rightPage.replaceChildren();

  if (isMobile()) {
    rightPage.append(vis[0]?.cloneNode(true) ?? "");
    leftPageNumber.textContent = "";
    rightPageNumber.textContent = String(start + 1);
  } else {
    leftPage.append(vis[0]?.cloneNode(true) ?? "");
    rightPage.append(vis[1]?.cloneNode(true) ?? "");
    leftPageNumber.textContent = String(start + 1);
    rightPageNumber.textContent = vis[1] ? String(start + 2) : "";
  }

  const last = Math.min(start + step, pages.length);
  progressText.textContent = book.classList.contains("is-open")
    ? `Halaman ${start + 1}–${last} dari ${pages.length}`
    : "Cover";

  prevButton.disabled = !book.classList.contains("is-open");
  nextButton.disabled =
    !book.classList.contains("is-open") || index === maxSpread();
}

/* ─────────────────────────────────────────
   FLIPPER — elemen overlay yang benar-benar flip
   Posisi & pivot sama persis dengan .cover
───────────────────────────────────────── */
function buildFlipper(frontNode, backNode) {
  const wrap = document.createElement("div");
  wrap.className = "page-flipper";

  const front = document.createElement("div");
  front.className = "flip-face flip-front";
  if (frontNode) front.appendChild(frontNode.cloneNode(true));

  const back = document.createElement("div");
  back.className = "flip-face flip-back";
  if (backNode) back.appendChild(backNode.cloneNode(true));

  wrap.appendChild(front);
  wrap.appendChild(back);
  return wrap;
}

/* Ganti fungsi runFlip yang lama dengan ini */

function runFlip(direction, onDone) {
  if (isAnimating) return;
  isAnimating = true;

  const step = pageStep();
  const curStart = spreadIndex * step;
  const nextSpread = direction === "next" ? spreadIndex + 1 : spreadIndex - 1;
  const nxtStart = nextSpread * step;

  const frontSrc = isMobile() ? pages[curStart] : pages[curStart + 1];
  const backSrc = isMobile() ? pages[nxtStart] : pages[nxtStart];

  const flipper = buildFlipper(
    direction === "next" ? frontSrc : backSrc,
    direction === "next" ? backSrc : frontSrc,
  );

  book.appendChild(flipper);

  if (direction === "prev") {
    // Set posisi awal -180deg TANPA transisi dulu
    flipper.style.transition = "none";
    flipper.style.transform = "rotateY(-180deg)";
  }

  // Paksa browser membaca layout (reflow) sebelum transisi dimulai
  flipper.getBoundingClientRect();

  // Aktifkan transisi lalu gerakkan ke posisi tujuan
  flipper.style.transition = `transform ${FLIP_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`;
  flipper.style.transform =
    direction === "next" ? "rotateY(-180deg)" : "rotateY(0deg)";

  // Di tengah: update spread asli di belakang flipper
  setTimeout(() => {
    spreadIndex = nextSpread;
    renderSpread(spreadIndex);
  }, FLIP_MS * 0.5);

  // Selesai: hapus flipper
  setTimeout(() => {
    flipper.remove();
    isAnimating = false;
    if (onDone) onDone();
  }, FLIP_MS + 50);
}

/* ─────────────────────────────────────────
   BUKA BUKU
───────────────────────────────────────── */
function openBook() {
  if (isAnimating) return;
  book.classList.add("is-open");
  spreadIndex = 0;
  coverButton.setAttribute("aria-label", "Buku sudah terbuka");
  renderSpread(0);
}

/* ─────────────────────────────────────────
   TUTUP BUKU (kembali ke cover)
───────────────────────────────────────── */
function closeBook() {
  book.classList.add("closing");
  setTimeout(() => {
    book.classList.remove("is-open", "closing");
    progressText.textContent = "Cover";
    prevButton.disabled = true;
    nextButton.disabled = false;
    coverButton.setAttribute("aria-label", "Buka buku");
  }, 1200);
}

/* ─────────────────────────────────────────
   EVENT LISTENERS
───────────────────────────────────────── */
coverButton.addEventListener("click", openBook);

nextButton.addEventListener("click", () => {
  if (!book.classList.contains("is-open")) {
    openBook();
    return;
  }
  if (spreadIndex >= maxSpread() || isAnimating) return;
  runFlip("next");
});

prevButton.addEventListener("click", () => {
  if (isAnimating) return;
  if (spreadIndex === 0) {
    closeBook();
    return;
  }
  runFlip("prev");
});

window.addEventListener("resize", () => {
  if (isAnimating) return;
  spreadIndex = Math.min(spreadIndex, maxSpread());
  renderSpread(spreadIndex);
});

/* ─────────────────────────────────────────
   INIT
───────────────────────────────────────── */
renderSpread(0);
