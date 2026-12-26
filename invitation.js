"use strict";

const invitation = document.getElementById("invitation");
const paper = document.querySelector(".paper-card");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

document.querySelectorAll('a[href="#invitation"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Keep the link's normal fragment navigation and move keyboard focus to its destination.
    invitation.focus({ preventScroll: true });
    if (!reducedMotion.matches) {
      paper.classList.remove("arriving");
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => paper.classList.add("arriving"));
      });
    }
  });
});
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
