const JOBS = [
  {
    word: "LUX",
    hint: "光",
    distractors: ["A", "M", "S"],
    fact: "1450年代、マインツの工房では同じ金属活字を何度も組み替え、手書きではない本づくりを進めました。",
    chronicle: "金属活字は、同じ形の文字を大量にそろえるための部品でした。"
  },
  {
    word: "PAX",
    hint: "平和",
    distractors: ["R", "T", "E"],
    fact: "グーテンベルク聖書は、本文が多くのページで42行に組まれたため「42行聖書」と呼ばれます。",
    chronicle: "行の幅と間隔をそろえるほど、紙面は読みやすくなります。"
  },
  {
    word: "MAINZ",
    hint: "マインツ",
    distractors: ["O", "R", "T", "S"],
    fact: "グーテンベルク聖書はドイツのマインツで、1455年ごろに完成したと考えられています。",
    chronicle: "マインツは、ヨーロッパの活版印刷が大きく広がり始めた場所の一つです。"
  },
  {
    word: "LIBER",
    hint: "本",
    distractors: ["A", "O", "S", "T"],
    fact: "印刷だけで完成ではありません。赤字や装飾、製本は専門の職人が加えることも多く、1冊ごとに違いが残りました。",
    chronicle: "印刷された紙は、あとから装飾され、束ねられて本になります。"
  },
  {
    word: "BIBLIA",
    hint: "聖書",
    distractors: ["R", "T", "E", "S", "O"],
    fact: "機械式の印刷機は、知識を同じ形で広く届ける力を持ちました。そこから本の流通は大きく変わります。",
    chronicle: "1枚のページが増えるほど、同じ言葉を遠くへ運べるようになりました。"
  }
];

const STEPS = [
  { key: "compose", label: "活字を組む" },
  { key: "ink", label: "インクと圧を合わせる" },
  { key: "press", label: "レバーを引く" },
  { key: "proof", label: "校正する" }
];

const state = {
  jobIndex: 0,
  stage: "compose",
  quality: 72,
  copies: 0,
  errors: 0,
  selected: [],
  used: [],
  ink: 54,
  pressure: 60,
  timing: 0,
  timingDirection: 1,
  tray: [],
  trayJobIndex: -1,
  proof: null,
  chronicle: [],
  finished: false,
  best: Number(localStorage.getItem("gutenberg-press-1455:best") || 0)
};

const els = {
  scoreQuality: document.getElementById("scoreQuality"),
  scoreCopies: document.getElementById("scoreCopies"),
  scoreErrors: document.getElementById("scoreErrors"),
  stageLabel: document.getElementById("stageLabel"),
  jobTitle: document.getElementById("jobTitle"),
  jobText: document.getElementById("jobText"),
  targetWord: document.getElementById("targetWord"),
  targetHint: document.getElementById("targetHint"),
  stepList: document.getElementById("stepList"),
  typeLine: document.getElementById("typeLine"),
  sheetWord: document.getElementById("sheetWord"),
  printedSheet: document.getElementById("printedSheet"),
  factRibbon: document.getElementById("factRibbon"),
  controlTitle: document.getElementById("controlTitle"),
  controlMount: document.getElementById("controlMount"),
  restartBtn: document.getElementById("restartBtn"),
  chronicle: document.getElementById("chronicle"),
  platen: document.getElementById("platen"),
  lever: document.getElementById("lever"),
  toast: document.getElementById("toast")
};

let toastTimer = null;
let timingFrame = null;

function currentJob() {
  return JOBS[state.jobIndex];
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function scoreDelta(message, delta, copies = 0, error = 0) {
  state.quality = clamp(state.quality + delta, 0, 100);
  state.copies += copies;
  state.errors += error;
  showToast(message);
}

function showToast(message) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add("show");
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 1700);
}

function setStage(stage) {
  state.stage = stage;
  if (stage !== "press") cancelAnimationFrame(timingFrame);
  if (stage === "proof") prepareProof();
  render();
}

function nextJob() {
  const job = currentJob();
  state.chronicle.unshift({
    word: job.word,
    text: job.chronicle,
    quality: state.quality
  });
  state.jobIndex += 1;
  state.selected = [];
  state.used = [];
  state.tray = [];
  state.trayJobIndex = -1;
  state.proof = null;
  state.ink = 52 + Math.round(Math.random() * 16);
  state.pressure = 54 + Math.round(Math.random() * 18);

  if (state.jobIndex >= JOBS.length) {
    finishGame();
    return;
  }

  state.stage = "compose";
  render();
}

function finishGame() {
  state.finished = true;
  const finalScore = state.copies + state.quality - state.errors * 4;
  if (finalScore > state.best) {
    state.best = finalScore;
    localStorage.setItem("gutenberg-press-1455:best", String(finalScore));
  }
  cancelAnimationFrame(timingFrame);
  render();
}

function resetGame() {
  cancelAnimationFrame(timingFrame);
  state.jobIndex = 0;
  state.stage = "compose";
  state.quality = 72;
  state.copies = 0;
  state.errors = 0;
  state.selected = [];
  state.used = [];
  state.tray = [];
  state.trayJobIndex = -1;
  state.ink = 54;
  state.pressure = 60;
  state.timing = 0;
  state.timingDirection = 1;
  state.proof = null;
  state.chronicle = [];
  state.finished = false;
  render();
}

function render() {
  renderScore();
  renderJob();
  renderPress();
  renderControls();
  renderChronicle();
}

function renderScore() {
  els.scoreQuality.textContent = state.quality;
  els.scoreCopies.textContent = state.copies;
  els.scoreErrors.textContent = state.errors;
}

function renderJob() {
  if (state.finished) {
    els.stageLabel.textContent = "Finished";
    els.jobTitle.textContent = "1冊ぶんの工房仕事が終わりました";
    els.jobText.textContent = "活字を組み、圧をかけ、校正して、同じページを何枚も作りました。速さだけではなく、同じ品質で増やせることが印刷の強さです。";
    els.targetWord.textContent = "B42";
    els.targetHint.textContent = "42行聖書";
    els.factRibbon.textContent = "グーテンベルク聖書は、西ヨーロッパで現存する最初期の大部な活版印刷本として知られています。";
    renderSteps();
    return;
  }

  const job = currentJob();
  const step = STEPS.find(item => item.key === state.stage);
  els.stageLabel.textContent = `Job ${state.jobIndex + 1} / ${JOBS.length}`;
  els.jobTitle.textContent = step.label;
  els.jobText.textContent = stageText(state.stage, job);
  els.targetWord.textContent = job.word;
  els.targetHint.textContent = job.hint;
  els.factRibbon.textContent = job.fact;
  renderSteps();
}

function stageText(stage, job) {
  if (stage === "compose") return `小さな金属活字を拾って「${job.word}」を組みます。活字は紙に写るとき左右が反転するので、工房では並びの確認が大事です。`;
  if (stage === "ink") return "インクが少ないと薄く、多すぎるとにじみます。圧が弱いと写らず、強すぎると紙が傷みます。";
  if (stage === "press") return "ねじ式プレスのレバーを、力がまっすぐ乗る瞬間に引きます。合えば同じページをきれいに増やせます。";
  return "刷った紙面を見て、間違った活字を見つけます。速く作る工房ほど、校正の目が欠かせません。";
}

function renderSteps() {
  els.stepList.innerHTML = "";
  const activeIndex = state.finished ? STEPS.length : STEPS.findIndex(item => item.key === state.stage);
  STEPS.forEach((step, index) => {
    const li = document.createElement("li");
    li.textContent = step.label;
    if (index < activeIndex || state.finished) li.className = "done";
    els.stepList.appendChild(li);
  });
}

function renderPress() {
  const word = state.finished ? "B42" : currentJob().word;
  els.typeLine.innerHTML = "";
  const letters = state.selected.length ? state.selected : word.split("").map(() => "");
  const max = state.finished ? 3 : word.length;
  for (let index = 0; index < max; index += 1) {
    const slot = document.createElement("span");
    slot.className = letters[index] ? "type-block" : "type-slot";
    slot.textContent = letters[index] || "";
    els.typeLine.appendChild(slot);
  }

  els.sheetWord.textContent = state.proof ? state.proof.display.join("") : word;
  els.sheetWord.className = "sheet-word";
  if (state.stage === "ink" && state.ink < 43) els.sheetWord.classList.add("faint");
  if (state.stage === "ink" && state.ink > 74) els.sheetWord.classList.add("blotted");
}

function renderControls() {
  els.controlMount.innerHTML = "";
  if (state.finished) {
    renderResult();
    return;
  }

  if (state.stage === "compose") renderCompose();
  if (state.stage === "ink") renderInk();
  if (state.stage === "press") renderTiming();
  if (state.stage === "proof") renderProof();
}

function renderCompose() {
  els.controlTitle.textContent = "活字ケース";
  const job = currentJob();
  if (state.trayJobIndex !== state.jobIndex) {
    state.tray = shuffle([...job.word.split(""), ...job.distractors]);
    state.trayJobIndex = state.jobIndex;
  }
  const tray = document.createElement("div");
  tray.className = "tray";
  state.tray.forEach((letter, index) => {
    const button = document.createElement("button");
    button.className = "letter-btn";
    button.type = "button";
    button.textContent = letter;
    button.disabled = state.used.includes(index) || state.selected.length >= job.word.length;
    button.addEventListener("click", () => {
      state.selected.push(letter);
      state.used.push(index);
      render();
    });
    tray.appendChild(button);
  });

  const slots = document.createElement("div");
  slots.className = "slots";
  for (let i = 0; i < job.word.length; i += 1) {
    const slot = document.createElement("span");
    slot.className = state.selected[i] ? "type-block" : "type-slot";
    slot.textContent = state.selected[i] || "";
    slots.appendChild(slot);
  }

  const note = document.createElement("p");
  note.className = "hint";
  note.textContent = "下の活字を押して、見本と同じ順に並べます。1文字でも違うと、あとで校正が大変になります。";

  const actions = document.createElement("div");
  actions.className = "action-row";
  const clear = makeButton("戻す", "soft-btn", () => {
    state.selected = [];
    state.used = [];
    render();
  });
  const lock = makeButton("この行で組む", "primary-btn", () => {
    if (state.selected.length !== job.word.length) {
      showToast("まだ行が埋まっていません");
      return;
    }
    const attempt = state.selected.join("");
    if (attempt === job.word) {
      scoreDelta("活字が正しく組めました。品質 +8", 8);
      setStage("ink");
    } else {
      scoreDelta("並びが違います。組み直しましょう。品質 -7 / 誤植 +1", -7, 0, 1);
      state.selected = [];
      state.used = [];
      render();
    }
  });
  actions.append(clear, lock);
  els.controlMount.append(note, slots, tray, actions);
}

function renderInk() {
  els.controlTitle.textContent = "インクと圧";
  const inkTarget = [48, 66];
  const pressureTarget = [57, 73];
  const inkSetting = rangeSetting("ink", "インク量", state.ink, inkTarget, value => {
    state.ink = value;
    render();
  });
  const pressureSetting = rangeSetting("pressure", "プレス圧", state.pressure, pressureTarget, value => {
    state.pressure = value;
    render();
  });
  const note = document.createElement("p");
  note.className = "hint";
  note.textContent = "緑の範囲に近いほど、文字は濃く、紙も傷みにくくなります。";
  const decide = makeButton("これで刷る準備", "primary-btn", () => {
    const inkScore = closeness(state.ink, inkTarget);
    const pressureScore = closeness(state.pressure, pressureTarget);
    const delta = Math.round((inkScore + pressureScore - 120) / 8);
    scoreDelta(delta >= 0 ? `配合よし。品質 +${delta}` : `少し不安定です。品質 ${delta}`, delta);
    setStage("press");
  });
  els.controlMount.append(note, inkSetting, pressureSetting, decide);
}

function rangeSetting(key, label, value, target, onInput) {
  const wrap = document.createElement("div");
  wrap.className = "setting";
  const labelEl = document.createElement("label");
  labelEl.htmlFor = key;
  labelEl.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
  const input = document.createElement("input");
  input.id = key;
  input.type = "range";
  input.min = "0";
  input.max = "100";
  input.value = String(value);
  input.addEventListener("input", event => onInput(Number(event.target.value)));
  const meter = document.createElement("div");
  meter.className = "meter";
  const zone = document.createElement("span");
  zone.style.left = `${target[0]}%`;
  zone.style.width = `${target[1] - target[0]}%`;
  meter.appendChild(zone);
  wrap.append(labelEl, input, meter);
  return wrap;
}

function closeness(value, target) {
  if (value >= target[0] && value <= target[1]) return 100;
  const distance = value < target[0] ? target[0] - value : value - target[1];
  return clamp(100 - distance * 4, 0, 100);
}

function renderTiming() {
  els.controlTitle.textContent = "プレスの瞬間";
  const note = document.createElement("p");
  note.className = "hint";
  note.textContent = "黒い印が中央の緑に入ったら、レバーを引きます。紙にまっすぐ圧が乗るほど、刷れる枚数が増えます。";
  const track = document.createElement("div");
  track.className = "timing-track";
  const marker = document.createElement("span");
  marker.className = "timing-marker";
  marker.style.left = `${state.timing}%`;
  track.appendChild(marker);
  const pull = makeButton("レバーを引く", "primary-btn", () => {
    const distance = Math.abs(state.timing - 50);
    const delta = Math.round(14 - distance / 2.4);
    const copies = clamp(Math.round(18 - distance / 3), 3, 20);
    els.platen.classList.add("press");
    els.lever.classList.add("pull");
    setTimeout(() => {
      els.platen.classList.remove("press");
      els.lever.classList.remove("pull");
    }, 220);
    scoreDelta(delta >= 0 ? `よい圧です。${copies}枚刷れました。品質 +${delta}` : `圧がずれました。${copies}枚刷れました。品質 ${delta}`, delta, copies);
    setStage("proof");
  });
  els.controlMount.append(note, track, pull);
  startTimingLoop(marker);
}

function startTimingLoop(marker) {
  cancelAnimationFrame(timingFrame);
  function tick() {
    state.timing += state.timingDirection * 1.35;
    if (state.timing >= 100 || state.timing <= 0) {
      state.timingDirection *= -1;
      state.timing = clamp(state.timing, 0, 100);
    }
    marker.style.left = `${state.timing}%`;
    timingFrame = requestAnimationFrame(tick);
  }
  timingFrame = requestAnimationFrame(tick);
}

function prepareProof() {
  const word = currentJob().word;
  if (state.proof) return;
  const wrongIndex = Math.floor(Math.random() * word.length);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").filter(letter => letter !== word[wrongIndex]);
  const display = word.split("");
  display[wrongIndex] = alphabet[Math.floor(Math.random() * alphabet.length)];
  state.proof = { wrongIndex, display };
}

function renderProof() {
  els.controlTitle.textContent = "校正";
  const note = document.createElement("p");
  note.className = "hint";
  note.textContent = "見本と違う活字を押してください。正しく見つけると、このページは刷り直せます。";
  const proofGrid = document.createElement("div");
  proofGrid.className = "proof-grid";
  state.proof.display.forEach((letter, index) => {
    const button = document.createElement("button");
    button.className = "proof-letter";
    button.type = "button";
    button.textContent = letter;
    button.addEventListener("click", () => {
      if (index === state.proof.wrongIndex) {
        button.classList.add("found");
        scoreDelta("誤字を見つけました。品質 +10", 10);
      } else {
        scoreDelta("そこは正しい活字でした。品質 -6 / 誤植 +1", -6, 0, 1);
      }
      setTimeout(nextJob, 550);
    });
    proofGrid.appendChild(button);
  });
  els.controlMount.append(note, proofGrid);
}

function renderResult() {
  els.controlTitle.textContent = "印刷完了";
  const finalScore = state.copies + state.quality - state.errors * 4;
  const card = document.createElement("div");
  card.className = "result-card";
  card.innerHTML = `
    <span>工房スコア</span>
    <strong>${finalScore}</strong>
    <p>刷った枚数 ${state.copies}、品質 ${state.quality}、誤植 ${state.errors}。最高記録は ${state.best} です。</p>
  `;
  const again = makeButton("もう一度刷る", "primary-btn", resetGame);
  els.controlMount.append(card, again);
}

function renderChronicle() {
  els.chronicle.innerHTML = "";
  if (!state.chronicle.length) {
    const empty = document.createElement("div");
    empty.className = "chronicle-item";
    empty.textContent = "まだ記録はありません。最初のページを完成させると、ここに工房の進み具合が残ります。";
    els.chronicle.appendChild(empty);
    return;
  }

  state.chronicle.forEach(item => {
    const row = document.createElement("div");
    row.className = "chronicle-item";
    row.innerHTML = `<strong>${item.word}</strong> - ${item.text} 品質 ${item.quality}`;
    els.chronicle.appendChild(row);
  });
}

function makeButton(text, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

els.restartBtn.addEventListener("click", resetGame);

render();
