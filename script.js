const WORD_BANK = [
  "algorithm", "async", "aura", "binary", "cache", "callback", "clean", "clutch",
  "component", "console", "cooked", "cursor", "cyber", "debug", "deploy", "energy",
  "filter", "focus", "frame", "function", "glow", "graph", "hack", "hash", "hyper",
  "index", "input", "java", "kernel", "layout", "linear", "logic", "loop", "matrix",
  "memory", "method", "module", "motion", "neon", "node", "object", "parse", "pixel",
  "pointer", "promise", "protocol", "pulse", "query", "queue", "react", "render",
  "return", "rhythm", "route", "runtime", "script", "search", "server", "signal",
  "socket", "speed", "stack", "state", "stream", "string", "style", "syntax", "system",
  "target", "terminal", "thread", "timer", "token", "turbo", "update", "vector", "vibe"
];

const SPEEDRUN_WORDS = [
  "go", "fast", "run", "hit", "tap", "zap", "win", "now", "top", "max", "pro",
  "ace", "jet", "zip", "pop", "lit", "gg", "fps", "key", "bit", "ram", "api",
  "dev", "ops", "bug", "fix", "git", "css", "dom", "jsx", "rgb", "led", "raw"
];

const QUOTES = [
  "First, solve the problem. Then, write the code and ship it fast.",
  "Locked in focus beats raw talent when you actually put in the reps.",
  "Simplicity is the soul of efficiency. Clean code hits different.",
  "The only way to get cracked at coding is to build things every day.",
  "Talk is cheap. Show me the build."
];

const CODE_SNIPPETS = [
  "const sum = (arr) => arr.reduce((a, b) => a + b, 0);",
  "useEffect(() => { const id = setInterval(() => setTime(t => t - 1), 1000); return () => clearInterval(id); }, []);",
  "const activeUsers = users.filter(u => u.online).map(u => u.name.toLowerCase());",
  "function fastPow(a, b) { let res = 1; while (b > 0) { if (b & 1) res *= a; a *= a; b >>= 1; } return res; }"
];

// State
let mode = "words";
let duration = 30;
let timeLeft = 30;
let text = "";
let userInput = "";
let status = "idle";
let timerId = null;
let tabPressed = false;
let soundEnabled = true;
let combo = 0;
let maxCombo = 0;
let audioCtx = null;

// DOM Elements
const htmlEl = document.documentElement;
const appEl = document.getElementById("app");
const typingView = document.getElementById("typing-view");
const resultsView = document.getElementById("results-view");
const textContainer = document.getElementById("text-container");
const textDisplay = document.getElementById("text-display");
const hiddenInput = document.getElementById("hidden-input");

const timeLeftEl = document.getElementById("time-left");
const liveWpmEl = document.getElementById("live-wpm");
const liveAccEl = document.getElementById("live-acc");
const comboCountEl = document.getElementById("combo-count");
const comboCard = document.getElementById("combo-card");
const hypeText = document.getElementById("hype-text");
const audioWave = document.getElementById("audio-wave");

const resWpmEl = document.getElementById("res-wpm");
const resAccEl = document.getElementById("res-acc");
const resRawEl = document.getElementById("res-raw");
const resComboEl = document.getElementById("res-combo");
const resRankEl = document.getElementById("res-rank");
const resCorrectEl = document.getElementById("res-correct");
const resIncorrectEl = document.getElementById("res-incorrect");
const resModeEl = document.getElementById("res-mode");
const resTimeEl = document.getElementById("res-time");

// Particle Canvas
const canvas = document.getElementById("particle-canvas");
const ctx = canvas.getContext("2d");
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function spawnSparks(x, y, isError = false) {
  const styles = getComputedStyle(htmlEl);
  const color = isError
    ? styles.getPropertyValue("--error").trim()
    : styles.getPropertyValue("--primary").trim();

  for (let i = 0; i < (isError ? 5 : 4); i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.2 + Math.random() * 2.8;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      life: 1,
      size: 2 + Math.random() * 2.5,
      color
    });
  }
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.08;
    p.life -= 0.04;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(animateParticles);
}
animateParticles();

// Web Audio Mechanical SFX
function playSound(type) {
  if (!soundEnabled) return;
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;
  if (type === "error") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === "combo") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.start(now);
    osc.stop(now + 0.14);
  } else {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(280 + Math.random() * 80, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.035);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.start(now);
    osc.stop(now + 0.04);
  }
}

// Helpers
function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function getRank(wpm) {
  if (wpm >= 110) return "RANK: GODSPEED ⚡";
  if (wpm >= 85) return "RANK: CRACKED 🔥";
  if (wpm >= 60) return "RANK: SPEEDSTER 🚀";
  if (wpm >= 40) return "RANK: LOCKED IN ✨";
  return "RANK: WARMUP 🥱";
}

function getHypeMessage(c) {
  if (c >= 80) return "UNSTOPPABLE — LITERALLY GODSPEED ⚡";
  if (c >= 45) return `STREAK x${c} 🔥 KEEP COOKING!`;
  if (c >= 20) return `STREAK x${c} ✨ LOCKED IN`;
  if (c > 0) return `STREAK x${c} — CLEAN FLOW`;
  return status === "running" ? "LOCK IN & RECOVER" : "READY TO COOK? START TYPING";
}

function generateText(selectedMode, wordCount = 45) {
  if (selectedMode === "quotes") {
    return QUOTES[Math.floor(Math.random() * QUOTES.length)];
  }
  if (selectedMode === "code") {
    return CODE_SNIPPETS[Math.floor(Math.random() * CODE_SNIPPETS.length)];
  }
  const bank = selectedMode === "speedrun" ? SPEEDRUN_WORDS : WORD_BANK;
  const count = selectedMode === "speedrun" ? 65 : wordCount;
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(bank[Math.floor(Math.random() * bank.length)]);
  }
  return out.join(" ");
}

function renderText() {
  textDisplay.innerHTML = "";
  const frag = document.createDocumentFragment();
  for (let i = 0; i < text.length; i++) {
    const span = document.createElement("span");
    span.className = "char";
    span.textContent = text[i];
    if (i === 0) span.classList.add("current");
    frag.appendChild(span);
  }
  textDisplay.appendChild(frag);
}

function computeStats() {
  let correct = 0;
  let incorrect = 0;
  for (let i = 0; i < userInput.length; i++) {
    if (userInput[i] === text[i]) correct++;
    else incorrect++;
  }
  const acc =
    userInput.length > 0 ? Math.round((correct / userInput.length) * 100) : 100;
  const elapsed = duration - timeLeft;
  const minutes = elapsed > 0 ? elapsed / 60 : 1 / 60;
  const wpm = status === "idle" ? 0 : Math.round(correct / 5 / minutes);
  const rawWpm = status === "idle" ? 0 : Math.round(userInput.length / 5 / minutes);
  return { correct, incorrect, acc, wpm, rawWpm, elapsed };
}

function updateUI() {
  const chars = textDisplay.children;
  for (let i = 0; i < chars.length; i++) {
    const el = chars[i];
    el.className = "char";
    if (i < userInput.length) {
      el.classList.add(userInput[i] === text[i] ? "correct" : "incorrect");
    } else if (i === userInput.length) {
      el.classList.add("current");
    }
  }

  const activeChar = chars[userInput.length];
  if (activeChar) {
    const cr = activeChar.getBoundingClientRect();
    const tr = textContainer.getBoundingClientRect();
    if (cr.bottom > tr.bottom - 20 || cr.top < tr.top + 10) {
      activeChar.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  const stats = computeStats();
  timeLeftEl.textContent = formatTime(timeLeft);
  liveWpmEl.textContent = stats.wpm;
  liveAccEl.textContent = `${stats.acc}%`;
  comboCountEl.textContent = combo;
  hypeText.textContent = getHypeMessage(combo);
}

function finishTest() {
  clearInterval(timerId);
  timerId = null;
  status = "finished";
  audioWave.classList.add("hidden");

  const stats = computeStats();
  resWpmEl.textContent = stats.wpm;
  resAccEl.textContent = `${stats.acc}%`;
  resRawEl.textContent = stats.rawWpm;
  resComboEl.textContent = `x${maxCombo}`;
  resRankEl.textContent = getRank(stats.wpm);
  resCorrectEl.textContent = stats.correct;
  resIncorrectEl.textContent = stats.incorrect;
  resModeEl.textContent = mode;
  resTimeEl.textContent = `${stats.elapsed || duration}s`;

  typingView.classList.add("hidden");
  resultsView.classList.remove("hidden");
}

function startTimer() {
  audioWave.classList.remove("hidden");
  timerId = setInterval(() => {
    timeLeft--;
    const stats = computeStats();
    timeLeftEl.textContent = formatTime(timeLeft);
    liveWpmEl.textContent = stats.wpm;
    liveAccEl.textContent = `${stats.acc}%`;
    if (timeLeft <= 0) finishTest();
  }, 1000);
}

function resetTest(keepText = false) {
  clearInterval(timerId);
  timerId = null;
  status = "idle";
  userInput = "";
  hiddenInput.value = "";
  timeLeft = duration;
  combo = 0;
  maxCombo = 0;
  audioWave.classList.add("hidden");

  if (!keepText) {
    text = generateText(mode);
    renderText();
  }

  typingView.classList.remove("hidden");
  resultsView.classList.add("hidden");
  textContainer.scrollTop = 0;
  updateUI();
  setTimeout(() => hiddenInput.focus(), 0);
}

// Typing Input Handler
hiddenInput.addEventListener("input", (e) => {
  if (status === "finished") return;

  const val = e.target.value;
  const prevLen = userInput.length;

  if (status === "idle" && val.length > 0) {
    status = "running";
    startTimer();
  }

  if (val.length <= text.length) {
    userInput = val;
  } else {
    hiddenInput.value = userInput;
    return;
  }

  if (userInput.length > prevLen) {
    const idx = userInput.length - 1;
    const isCorrect = userInput[idx] === text[idx];
    const charEl = textDisplay.children[idx];

    if (charEl) {
      const rect = charEl.getBoundingClientRect();
      spawnSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, !isCorrect);
    }

    if (isCorrect) {
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      if (combo > 0 && combo % 20 === 0) {
        playSound("combo");
      } else {
        playSound("click");
      }
      comboCard.classList.remove("combo-pop");
      void comboCard.offsetWidth;
      comboCard.classList.add("combo-pop");
    } else {
      combo = 0;
      playSound("error");
    }
  }

  updateUI();
  if (userInput.length >= text.length) finishTest();
});

// UI Controls
document.querySelectorAll("#theme-selector .theme-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    document.querySelectorAll("#theme-selector .theme-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    htmlEl.setAttribute("data-theme", btn.dataset.theme);
    hiddenInput.focus();
  });
});

document.getElementById("sound-toggle").addEventListener("click", (e) => {
  e.stopPropagation();
  soundEnabled = !soundEnabled;
  document.getElementById("sound-icon").textContent = soundEnabled ? "🔊" : "🔇";
  hiddenInput.focus();
});

document.querySelectorAll("#mode-buttons .pill").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    document.querySelectorAll("#mode-buttons .pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    mode = btn.dataset.mode;
    resetTest(false);
  });
});

document.querySelectorAll("#time-buttons .pill").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    document.querySelectorAll("#time-buttons .pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    duration = Number(btn.dataset.time);
    resetTest(false);
  });
});

document.getElementById("restart-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  resetTest(false);
});
document.getElementById("retry-same-btn").addEventListener("click", () => resetTest(true));
document.getElementById("new-test-btn").addEventListener("click", () => resetTest(false));

appEl.addEventListener("click", () => {
  if (status !== "finished") hiddenInput.focus();
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    resetTest(false);
  } else if (e.key === "Tab") {
    e.preventDefault();
    tabPressed = true;
  } else if (e.key === "Enter" && tabPressed) {
    e.preventDefault();
    tabPressed = false;
    resetTest(false);
  } else {
    tabPressed = false;
  }
});

// Start
resetTest(false);

