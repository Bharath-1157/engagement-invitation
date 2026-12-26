"use strict";

const invitation = document.getElementById("invitation");
const paper = document.querySelector(".paper-card");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const envelope = document.getElementById("envelope");
const envelopePhoto = envelope.querySelector(".envelope-photo");
const seal = envelope.querySelector(".envelope-seal");
const canSplitPhoto = window.CSS && CSS.supports("clip-path", "inset(0 50% 0 0)");
const canDragSeal = "PointerEvent" in window;
let opening = false;
let drag = null;
let suppressPointerClick = false;

if (canSplitPhoto) {
  const rightDoor = envelopePhoto.cloneNode(false);
  rightDoor.setAttribute("aria-hidden", "true");
  rightDoor.classList.add("envelope-door", "envelope-door-right");
  envelopePhoto.classList.add("envelope-door", "envelope-door-left");
  envelopePhoto.after(rightDoor);
  envelope.querySelector(".envelope-insert").hidden = false;
}

function alignSeal() {
  const width = envelope.clientWidth;
  const height = envelope.clientHeight;
  // The photo dimensions below are the source ratio, before object-fit crops the image.
  const sourceWidth = Number(envelopePhoto.getAttribute("width"));
  const sourceHeight = Number(envelopePhoto.getAttribute("height"));
  const coverScale = Math.max(width / sourceWidth, height / sourceHeight);
  const artWidth = sourceWidth * coverScale;
  const artHeight = sourceHeight * coverScale;
  const photoPosition = parseFloat(getComputedStyle(envelopePhoto).objectPosition.split(" ")[1]);
  const verticalPosition = Number.isFinite(photoPosition) ? photoPosition / 100 : 0.52;
  envelope.style.setProperty("--seal-x", `${(width - artWidth) * 0.5 + artWidth * 0.48}px`);
  envelope.style.setProperty("--seal-y", `${(height - artHeight) * verticalPosition + artHeight * 0.505}px`);
  envelope.style.setProperty("--seal-size", `${Math.max(56, Math.min(104, artWidth * 0.2))}px`);
}

function clearDrag() {
  if (!drag) return;
  const pointerId = drag.pointerId;
  drag = null;
  envelope.classList.remove("is-dragging");
  envelope.style.removeProperty("--envelope-spread");
  envelope.style.removeProperty("--seal-travel");
  if (seal.hasPointerCapture(pointerId)) seal.releasePointerCapture(pointerId);
}

function openInvitation() {
  if (opening) return;
  opening = true;
  const animate = canSplitPhoto && !reducedMotion.matches;
  clearDrag();
  if (animate) envelope.classList.add("is-unsealed");

  function showDetails() {
    if (window.location.hash !== "#invitation") {
      window.history.pushState(null, "", "#invitation");
    }
    invitation.focus({ preventScroll: true });
    invitation.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
    if (!animate) {
      opening = false;
      return;
    }
    paper.classList.add("arriving");
    window.setTimeout(() => {
      envelope.classList.add("reset-envelope");
      envelope.classList.remove("is-unsealed");
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => envelope.classList.remove("reset-envelope"));
      });
      opening = false;
    }, 850);
  }

  if (animate) window.setTimeout(showDetails, 540);
  else showDetails();
}

document.querySelector(".open-invitation").addEventListener("click", (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openInvitation();
});
document.querySelector(".skip-link").addEventListener("click", (event) => {
  if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    invitation.focus({ preventScroll: true });
  }
});

if (canDragSeal) {
  alignSeal();
  if ("ResizeObserver" in window) new ResizeObserver(alignSeal).observe(envelope);
  else window.addEventListener("resize", alignSeal);
  seal.hidden = false;
  document.getElementById("envelope-hint").hidden = false;

  seal.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || opening || drag) return;
    suppressPointerClick = false;
    drag = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      threshold: Math.max(55, Math.min(envelope.clientWidth * 0.2, 110)),
      direction: "",
    };
    seal.setPointerCapture(event.pointerId);
  });

  function trackSeal(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.direction && Math.hypot(dx, dy) >= 8) {
      drag.direction = Math.abs(dx) > Math.abs(dy) ? "sideways" : "vertical";
      suppressPointerClick = true;
    }
    if (drag.direction !== "sideways" || reducedMotion.matches) return;
    const progress = Math.min(Math.abs(dx) / drag.threshold, 1);
    envelope.classList.add("is-dragging");
    if (canSplitPhoto) envelope.style.setProperty("--envelope-spread", `${progress * 28}%`);
    envelope.style.setProperty("--seal-travel", `${Math.sign(dx) * progress * drag.threshold}px`);
  }

  seal.addEventListener("pointermove", trackSeal);
  seal.addEventListener("pointerup", (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    trackSeal(event);
    const completed = drag.direction === "sideways" && Math.abs(event.clientX - drag.x) >= drag.threshold;
    clearDrag();
    if (completed) openInvitation();
  });
  function cancelDrag(event) {
    if (drag && drag.pointerId === event.pointerId) {
      suppressPointerClick = true;
      clearDrag();
    }
  }
  seal.addEventListener("pointercancel", cancelDrag);
  seal.addEventListener("lostpointercapture", cancelDrag);
  seal.addEventListener("click", (event) => {
    if (event.detail !== 0 && suppressPointerClick) return;
    openInvitation();
  });
}
paper.addEventListener("animationend", () => paper.classList.remove("arriving"));

const countdown = document.getElementById("countdown");
const timer = countdown.querySelector("[role=timer]");
const remainingFields = ["days", "hours", "minutes", "seconds"].map((id) => document.getElementById(id));
const eventTime = Date.parse("2027-01-24T11:00:00+05:30");
let countdownTimeout;

function tick() {
  window.clearTimeout(countdownTimeout);
  const milliseconds = eventTime - Date.now();
  if (milliseconds <= 0) {
    timer.hidden = true;
    document.getElementById("countdown-label").hidden = true;
    countdown.querySelector(".countdown-end").hidden = false;
    return;
  }

  const seconds = Math.ceil(milliseconds / 1000);
  const parts = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];
  remainingFields.forEach((field, index) => {
    const value = index === 0 ? String(parts[index]) : String(parts[index]).padStart(2, "0");
    if (field.textContent !== value) field.textContent = value;
  });

  if (!document.hidden) {
    countdownTimeout = window.setTimeout(tick, (milliseconds % 1000 || 1000) + 25);
  }
}
countdown.hidden = false;
tick();
document.addEventListener("visibilitychange", tick);

const copyButton = document.getElementById("copy-address");
const copyFeedback = document.getElementById("copy-feedback");
const address = "Sky Mahal, 28/4, Venkateshwara Nagar Main Road, Moolakadai, Chennai – 600 011";
copyButton.hidden = false;

function copyWithSelection(value) {
  const input = document.createElement("textarea");
  input.value = value;
  input.readOnly = true;
  input.style.cssText = "position:fixed;left:0;top:0;opacity:0;font-size:16px";
  document.body.append(input);
  try {
    input.select();
    input.setSelectionRange(0, value.length);
    return document.execCommand("copy");
  } finally {
    input.remove();
    copyButton.focus();
  }
}

copyButton.addEventListener("click", async () => {
  let copied = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(address);
      copied = true;
    } else {
      copied = copyWithSelection(address);
    }
  } catch {
    try { copied = copyWithSelection(address); } catch { copied = false; }
  }
  copyFeedback.textContent = copied
    ? "Address copied. Paste it in your Maps app."
    : "Press and hold the address above to copy it.";
});

const blessing = document.getElementById("bless");
const blessingMessage = document.getElementById("blessing-message");
const blessingTemplate = document.getElementById("blessing-template");
let petals;
let petalTimeout;
document.getElementById("blessing-controls").hidden = false;

blessing.addEventListener("click", () => {
  blessingMessage.replaceChildren(blessingTemplate.content.cloneNode(true));
  if (reducedMotion.matches) return;
  if (petals) petals.remove();
  window.clearTimeout(petalTimeout);

  petals = document.createElement("div");
  petals.className = "petals";
  petals.setAttribute("aria-hidden", "true");
  const colors = ["#b55d71", "#d1969b", "#b78858", "#ebc4c1"];
  for (let index = 0; index < 20; index += 1) {
    const petal = document.createElement("span");
    petal.className = "petal";
    petal.style.setProperty("--left", `${Math.random() * 100}%`);
    petal.style.setProperty("--size", `${9 + Math.random() * 12}px`);
    petal.style.setProperty("--drift", `${Math.random() * 150 - 75}px`);
    petal.style.setProperty("--color", colors[index % colors.length]);
    petal.style.setProperty("--duration", `${2.1 + Math.random() * 1.1}s`);
    petal.style.setProperty("--delay", `${Math.random() * .5}s`);
    petals.append(petal);
  }
  document.body.append(petals);
  petalTimeout = window.setTimeout(() => {
    petals.remove();
    petals = undefined;
  }, 4000);
});
