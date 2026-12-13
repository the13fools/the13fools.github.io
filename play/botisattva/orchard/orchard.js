import { AGENT_COUNT, CAPACITY, DAYS, DRY_SPELL, DRY_GROWTH, REGROWTH, STARTING_RESERVES, STARTING_STOCK, TEND_GAIN,
  isDry, newOrchard, nextDay, remaining } from "./model.mjs?v=6";
import { drawAgentPortrait, drawOrchardScene } from "./pixel-art.js?v=3";

const controls = document.getElementById("controls");
const mix = document.getElementById("mix");
const mixCount = document.getElementById("mix-count");
const freeTime = document.getElementById("free-time");
const run = document.getElementById("run");
const step = document.getElementById("step");
const reset = document.getElementById("reset");
const season = document.getElementById("season");
const stock = document.getElementById("stock");
const remainingCount = document.getElementById("remaining");
const weather = document.getElementById("weather");
const comparison = document.getElementById("comparison");
const actions = document.getElementById("actions-taken");
const result = document.getElementById("result");
const announcement = document.getElementById("announcement");
const chart = document.getElementById("chart");
const canvas = chart.getContext("2d");
const scene = document.getElementById("orchard-scene");
const landscape = scene?.querySelector("canvas")?.getContext("2d");
const presetButtons = document.querySelectorAll(".preset-btn");
const sweep = document.getElementById("sweep");
const sweepNote = document.getElementById("sweep-note");
const sweepMode = document.getElementById("sweep-mode");
const budgetTiles = document.getElementById("budget-tiles");
const ledger = document.getElementById("ledger");
const ledgerNote = document.getElementById("ledger-note");
const returnGrid = document.getElementById("return-grid");
const returnNote = document.getElementById("return-note");

const agentList = document.getElementById("agents");
const agentCards = Array.from({ length: AGENT_COUNT }, (_, index) => {
  const card = document.createElement("li");
  card.className = "agent";
  card.innerHTML = `
    <span class="agent-id"><span>${index + 1}</span><span class="bot-mark" aria-hidden="true">B</span></span>
    <span class="agent-tally"><canvas class="agent-portrait" width="12" height="11" aria-hidden="true"></canvas><strong class="agent-reserve"></strong></span>
    <span class="agent-action"></span>`;
  agentList.append(card);
  return {
    card,
    portrait: card.querySelector(".agent-portrait").getContext("2d"),
    reserve: card.querySelector(".agent-reserve"),
    action: card.querySelector(".agent-action"),
  };
});

let orchard;
let baseline;
let orchardHistory;
let baselineHistory;
let timer = null;
let stats;
let outcomes = [];

// Play every mix to day 30 once, so the page can show the whole curve.
function playSeason(bots, withFreeTime) {
  const o = newOrchard(bots);
  let dryDay = null, firstLeave = null;
  for (let d = 0; d < DAYS; d++) {
    nextDay(o, withFreeTime);
    if (dryDay === null && o.stock < 1) dryDay = o.day;
    if (firstLeave === null && remaining(o) < AGENT_COUNT) firstLeave = o.day;
  }
  return { bots, left: remaining(o), fruit: Math.round(o.stock), dryDay, firstLeave, tended: o.tended, shared: o.shared };
}

function enough() {
  const hit = outcomes.find(r => r.left === AGENT_COUNT);
  return hit ? hit.bots : null;
}

function drawSweep() {
  outcomes = Array.from({ length: AGENT_COUNT + 1 }, (_, b) => playSeason(b, freeTime.checked));
  const W = 560, H = 210, L = 34, Rt = 8, T = 18, B = 34;
  const bw = (W - L - Rt) / outcomes.length;
  const y = v => T + (H - T - B) * (1 - v / AGENT_COUNT);
  const selected = Number(mix.value);
  const tip = enough();
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Agents left on day 30 for each number of botisattvas">`;
  for (const v of [0, 6, 12]) {
    svg += `<line class="sw-grid" x1="${L}" x2="${W - Rt}" y1="${y(v)}" y2="${y(v)}"/><text class="sw-ax" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  }
  if (tip !== null && tip > 0) {
    const x = L + tip * bw;
    svg += `<line class="sw-tip" x1="${x}" x2="${x}" y1="${T - 10}" y2="${H - B}"/><text class="sw-tiplab" x="${x + 5}" y="${T - 2}">${tip} is enough</text>`;
  }
  outcomes.forEach(r => {
    const x = L + r.bots * bw + 3, w = bw - 6;
    const h = Math.max(2, (H - T - B) * r.left / AGENT_COUNT);
    const cls = r.left === AGENT_COUNT ? "sw-ok" : "sw-bad";
    const tipText = `${r.bots} botisattva${r.bots === 1 ? "" : "s"}: ${r.left} of 12 agents left on day 30, ${r.fruit} fruit`;
    svg += `<g class="sw-bar${r.bots === selected ? " sel" : ""}" data-mix="${r.bots}" tabindex="0" role="button" aria-label="${tipText}" aria-pressed="${r.bots === selected}">`
      + `<title>${tipText}</title><rect class="sw-hit" x="${L + r.bots * bw}" y="${T - 10}" width="${bw}" height="${H - B - T + 30}"/>`
      + `<rect class="${cls}" x="${x}" y="${y(r.left) + (r.left ? 0 : -2)}" width="${w}" height="${h}" rx="3"/>`
      + `<text class="sw-x" x="${x + w / 2}" y="${H - B + 16}" text-anchor="middle">${r.bots}</text></g>`;
  });
  svg += `<text class="sw-ax" x="${L + (W - L - Rt) / 2}" y="${H - 2}" text-anchor="middle">botisattvas (of 12)</text></svg>`;
  sweep.innerHTML = svg;
  sweep.querySelectorAll(".sw-bar").forEach(g => {
    const pick = () => {
      mix.value = g.dataset.mix;
      resetFromControls();
      run.focus();
    };
    g.addEventListener("click", pick);
    g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
  });
  sweepMode.textContent = freeTime.checked ? "Free time on" : "Free time off";
  if (tip === null) {
    sweepNote.textContent = "With no free time, botisattvas can only harvest less, and no mix gets anyone to day 30. Their small stores make them the first to go hungry.";
  } else {
    const below = outcomes[tip - 1];
    sweepNote.textContent = `Up to ${tip - 1}, the orchard runs dry and most agents leave (with ${tip - 1}, ${below.left} of 12 make it). At ${tip}, everyone makes it. More than ${tip} changes little.`;
  }
}


// ── Where the fruit comes from ───────────────────────────────────────────────────────────────────────────────────
// Every number here is computed from the model's own constants, so it cannot drift from the rules.
const NEEDED = AGENT_COUNT * DAYS;
const STORES = STARTING_RESERVES.reduce((a, b) => a + b, 0);
const PEAK = Math.max(...REGROWTH.map(band => band.grow));
// Fruit grown on the night after the last day arrives too late to eat, so count the nights that lead into days 1 … 29.
const NIGHTS = Array.from({ length: DAYS - 1 }, (_, d) => isDry(d + 1));
const DRY_NIGHTS = NIGHTS.filter(Boolean).length;
const BEST_TREES = STARTING_STOCK + (NIGHTS.length - DRY_NIGHTS) * PEAK + DRY_NIGHTS * DRY_GROWTH;
const GAP = NEEDED - BEST_TREES - STORES;
const MIN_TENDS = Math.ceil(GAP / (TEND_GAIN - 1));
const BEST_REGROWTH = Array.from({ length: DAYS }, (_, d) => isDry(d + 1) ? DRY_GROWTH : PEAK).reduce((a, b) => a + b, 0);

function drawBudget() {
  budgetTiles.innerHTML = [
    [NEEDED, `rations to feed all ${AGENT_COUNT} agents every day for ${DAYS} days`, ""],
    [BEST_TREES, `the most the trees can grow in time to eat: ${STARTING_STOCK} to start, ${PEAK} a night on the ${NIGHTS.length - DRY_NIGHTS} ordinary nights, ${DRY_GROWTH} on the ${DRY_NIGHTS} dry ones`, ""],
    [STORES, "rations the agents start with in their stores", ""],
    [`${GAP} short`, `only tending can close it: a tend turns 1 ration into ${TEND_GAIN} fruit, so it takes at least ${MIN_TENDS} tends`, "gap"],
  ].map(([n, t, c]) => `<div class="${c}"><b>${n}</b><span>${t}</span></div>`).join("");

  const gains = [2, 3, 4];
  const rows = gains.map(g => ({ g, left: Array.from({ length: AGENT_COUNT + 1 }, (_, b) => {
    const o = newOrchard(b);
    while (o.day < DAYS) nextDay(o, true, g);
    return remaining(o);
  }) }));
  const tip = r => r.left.findIndex(v => v === AGENT_COUNT);
  let t = `<table><caption class="sr-only">Agents left on day 30 by tending return and number of botisattvas</caption><tr><th class="row">1 ration of tending grows</th>`;
  for (let b = 0; b <= AGENT_COUNT; b++) t += `<th scope="col">${b}</th>`;
  t += "</tr>";
  for (const r of rows) {
    t += `<tr class="${r.g === TEND_GAIN ? "rules" : ""}"><th class="row" scope="row">${r.g} fruit${r.g === TEND_GAIN ? " (rules)" : ""}</th>`;
    r.left.forEach((v, b) => { t += `<td class="${v === AGENT_COUNT ? "all" : v ? "some" : "none"}" data-b="${b}" data-g="${r.g}" title="${b} botisattvas, ${r.g} fruit per tend: ${v} of ${AGENT_COUNT} make it">${v}</td>`; });
    t += "</tr>";
  }
  t += `<tr><th></th><th colspan="${AGENT_COUNT + 1}" style="font-weight:400">botisattvas (of ${AGENT_COUNT})</th></tr></table>`;
  returnGrid.innerHTML = t;
  const [two, three, four] = rows.map(tip);
  returnNote.textContent = `With this page's rules, ${three} botisattvas are enough. If a tend grew only 2 fruit it would take ${two}; at 4 fruit, ${four}. A stingier return needs more tenders, not a different strategy, and tending is still the only way to close the gap.`;
}

function drawLedger() {
  const L = orchard.ledger;
  const storesNow = orchard.agents.reduce((a, ag) => a + ag.reserve, 0);
  const inParts = [["start on trees", STARTING_STOCK, "#7a9a6c"], ["starting stores", STORES, "#c9a96e"], ["regrown", L.regrown, "#21634c"], ["grown by tending", L.tendFruit, "#2f7fa3"]];
  const outParts = [["eaten", L.eaten, "#733843"], ["spent on tending", L.tendCost, "#b9a2a6"], ["on the trees now", Math.round(orchard.stock), "#7a9a6c"], ["in stores now", storesNow, "#c9a96e"], ["lost to a full orchard", L.lostFull, "#999"]];
  const total = inParts.reduce((a, p) => a + p[1], 0);
  const W = Math.round(Math.min(720, Math.max(340, ledger.clientWidth || 720))), H = 118, x0 = W < 500 ? 64 : 112, x1 = W - 30, scaleMax = 660, X = v => x0 + (x1 - x0) * v / scaleMax;
  const bar = (parts, y) => { let x = 0, g = ""; for (const [name, v, c] of parts) { if (v <= 0) continue; const w = X(x + v) - X(x);
    g += `<rect x="${X(x).toFixed(1)}" y="${y}" width="${Math.max(0, w - 1).toFixed(1)}" height="26" fill="${c}"><title>${name}: ${v}</title></rect>`;
    if (w > 34) g += `<text class="lg-in" x="${(X(x) + w / 2).toFixed(1)}" y="${y + 17}" text-anchor="middle">${v}</text>`; x += v; } return g; };
  let g = `<text class="lg-lab" x="0" y="31">Came in</text>${bar(inParts, 14)}<text class="lg-lab" x="0" y="75">Went to</text>${bar(outParts, 58)}`;
  const xn = X(NEEDED);
  g += `<line x1="${xn}" x2="${xn}" y1="52" y2="92" stroke="var(--ink)" stroke-dasharray="3 3"/><text x="${xn}" y="106" text-anchor="middle">${NEEDED}: everyone fed every day</text>`;
  g += `<text x="${X(total) + 4}" y="31">${total}</text>`;
  ledger.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Fruit that came into the season and where it went">${g}</svg>`
    + `<ul class="ledger-key">${[["on the trees (at the start / now)", "#7a9a6c"], ["in stores (at the start / now)", "#c9a96e"], ["regrown", "#21634c"],
      ["grown by tending", "#2f7fa3"], ["eaten", "#733843"], ["spent on tending", "#b9a2a6"], ["lost to a full orchard", "#999"]]
      .map(([n, c]) => `<li><i style="background:${c}"></i>${n}</li>`).join("")}</ul>`;
  const day = orchard.day;
  ledgerNote.textContent = day === 0 ? `Day 0: the orchard starts with ${STARTING_STOCK} fruit and the agents hold ${STORES} rations. Play the season to fill the ledger.`
    : `By day ${day} the trees regrew ${L.regrown} fruit and tending grew ${L.tendFruit} more, from ${L.tendCost} rations spent; the agents ate ${L.eaten} rations`
      + (day === DAYS ? ` of the ${NEEDED} it takes to feed everyone every day.` : ".")
      + (day < DAYS ? "" : remaining(orchard) === AGENT_COUNT
        ? ` That is ${L.tendCost} tends against the arithmetic minimum of ${MIN_TENDS}; the surplus is still on the trees and in the stores at the end.`
        : L.tendCost >= MIN_TENDS
          ? ` That is more than the arithmetic minimum of ${MIN_TENDS} tends, and still not enough: the trees ran low and regrew only ${L.regrown} fruit, against up to ${BEST_REGROWTH} if kept in their fastest band. The minimum assumes the trees grow at their fastest every night, so tending has to start early.`
          : L.tendCost === 0 ? ` Nobody tended, so the ${GAP}-ration gap could not close.`
            : ` Only ${L.tendCost} tends, below the minimum of ${MIN_TENDS}: the gap could not close.`);
}

function drawChart() {
  if (!canvas) return;
  const { width, height } = chart.getBoundingClientRect();
  if (width === 0 || height === 0) return;

  const scale = Math.min(window.devicePixelRatio || 1, 2);
  chart.width = Math.round(width * scale);
  chart.height = Math.round(height * scale);
  canvas.setTransform(scale, 0, 0, scale, 0, 0);

  const left = 33;
  const right = width - 12;
  const top = 10;
  const bottom = height - 28;
  const x = day => left + (right - left) * day / DAYS;
  const y = fruit => bottom - (bottom - top) * fruit / CAPACITY;

  canvas.fillStyle = "#f2e6c1";
  canvas.fillRect(x(DRY_SPELL.firstDay - 1), top, x(DRY_SPELL.lastDay) - x(DRY_SPELL.firstDay - 1), bottom - top);
  canvas.strokeStyle = "#ccd1bf";
  canvas.fillStyle = "#506055";
  canvas.font = "13px system-ui, sans-serif";
  canvas.textAlign = "right";
  canvas.textBaseline = "middle";
  for (const fruit of [0, 40, 80, CAPACITY]) {
    canvas.beginPath();
    canvas.moveTo(left, y(fruit));
    canvas.lineTo(right, y(fruit));
    canvas.stroke();
    canvas.fillText(String(fruit), left - 5, y(fruit));
  }
  canvas.textAlign = "center";
  for (const day of [0, 10, 20, DAYS]) {
    canvas.fillText(String(day), x(day), bottom + 13);
  }

  function trace(points, color, dashed) {
    canvas.strokeStyle = color;
    canvas.fillStyle = color;
    canvas.lineWidth = 3;
    canvas.lineJoin = "round";
    canvas.setLineDash(dashed ? [5, 5] : []);
    if (points.length === 1) {
      canvas.beginPath();
      canvas.arc(x(0), y(points[0]), 4, 0, Math.PI * 2);
      canvas.fill();
      return;
    }
    canvas.beginPath();
    canvas.moveTo(x(0), y(points[0]));
    for (let day = 1; day < points.length; day++) {
      canvas.lineTo(x(day), y(points[day]));
    }
    canvas.stroke();
  }

  trace(orchardHistory, "#21634c", false);
  trace(baselineHistory, "#733843", true);
  canvas.setLineDash([]);
}

function updateControls() {
  run.textContent = timer !== null ? "Pause" : orchard.day === DAYS ? "Play again" : "Play season";
  step.disabled = timer !== null || orchard.day === DAYS;
}

function render() {
  const { day } = orchard;
  const bots = Number(mix.value);
  const fruit = Math.round(orchard.stock);
  const present = remaining(orchard);

  mixCount.value = `${bots} of ${AGENT_COUNT}`;
  mix.setAttribute("aria-valuetext", `${bots} of ${AGENT_COUNT} agents`);
  presetButtons.forEach(button => {
    button.setAttribute("aria-pressed", Number(button.dataset.mix) === bots ? "true" : "false");
  });
  season.textContent = `Day ${day} of ${DAYS}`;
  stock.textContent = String(fruit);
  remainingCount.textContent = String(present);
  weather.textContent = isDry(day)
    ? `Dry spell · day ${day - DRY_SPELL.firstDay + 1} of ${DRY_SPELL.lastDay - DRY_SPELL.firstDay + 1}`
    : day > DRY_SPELL.lastDay ? "Dry spell over" : "Dry spell on days 10–19";
  comparison.textContent = day === 0 ? "Fruit on the trees, day by day. Both seasons start with 84 fruit and 12 agents."
    : `Day ${day}: this season has ${fruit} fruit and ${present} agents; with no botisattvas it would have ${Math.round(baseline.stock)} fruit and ${remaining(baseline)} agents.`;
  actions.textContent = `So far: tended ${orchard.tended} time${orchard.tended === 1 ? "" : "s"} · shared ${orchard.shared} ration${orchard.shared === 1 ? "" : "s"}`;
  sweep.querySelectorAll(".sw-bar").forEach(g => g.classList.toggle("sel", Number(g.dataset.mix) === bots));

  orchard.agents.forEach((agent, index) => {
    const { card, portrait, reserve, action } = agentCards[index];
    drawAgentPortrait(portrait, agent);
    const amount = Number(agent.reserve.toFixed(1));
    const status = !agent.present ? "Left" : agent.hungryDays ? "Missed meal" : agent.action;
    card.dataset.botisattva = agent.botisattva;
    card.dataset.present = agent.present;
    card.dataset.hungry = agent.present && agent.hungryDays > 0;
    reserve.textContent = agent.present ? String(amount) : "–";
    action.textContent = status;
    const food = `${amount} ${amount === 1 ? "ration" : "rations"}`;
    const description = agent.present ? [food, status].filter(Boolean).join(". ") : "Left the orchard";
    card.setAttribute("aria-label", `Agent ${index + 1}${agent.botisattva ? ", botisattva" : ""}. ${description}.`);
  });

  result.dataset.state = day === DAYS ? (present === AGENT_COUNT ? "won" : "lost") : "";
  result.textContent = day === DAYS ? verdict(bots, present, fruit) : day === 0
    ? "Goal: get all twelve agents to day 30. Press Play season."
    : `Goal: get all twelve agents to day 30.${stats.dryDay ? ` The orchard ran dry on day ${stats.dryDay}.` : ""}`;

  drawOrchardScene(landscape, day, orchard.stock);
  drawChart();
  drawLedger();
  updateControls();
}

function verdict(bots, present, fruit) {
  const tip = enough();
  if (present === AGENT_COUNT) {
    return `Everyone made it, with ${fruit} fruit left. The botisattvas tended the orchard ${orchard.tended} times, and it never fell below ${Math.round(stats.minStock)}.`
      + (tip !== null && bots > tip ? ` (${tip} would have been enough.)` : "");
  }
  const how = stats.dryDay ? `The orchard ran dry on day ${stats.dryDay}` : "The orchard ran low";
  let s = `${present} of ${AGENT_COUNT} made it. ${how}, and the first agent left on day ${stats.firstLeave}.`;
  if (!freeTime.checked && bots > 0) s += " Without free time, botisattvas can only harvest less, and that is not enough. Turn free time on.";
  else if (tip !== null && bots === tip - 1) s += ` One more botisattva would have saved everyone. Try ${tip}.`;
  else if (tip !== null && bots < tip) s += ` It takes ${tip} botisattvas to get everyone through.`;
  return s;
}

function pause() {
  if (timer !== null) window.clearInterval(timer);
  timer = null;
}

function startOver() {
  pause();
  orchard = newOrchard(Number(mix.value));
  baseline = newOrchard(0);
  stats = { dryDay: null, firstLeave: null, minStock: orchard.stock };
  orchardHistory = [orchard.stock];
  baselineHistory = [baseline.stock];
  render();
}

function advance(manual = false) {
  nextDay(orchard, freeTime.checked);
  nextDay(baseline, freeTime.checked);
  orchardHistory.push(orchard.stock);
  stats.minStock = Math.min(stats.minStock, orchard.stock);
  if (stats.dryDay === null && orchard.stock < 1) stats.dryDay = orchard.day;
  if (stats.firstLeave === null && remaining(orchard) < AGENT_COUNT) stats.firstLeave = orchard.day;
  baselineHistory.push(baseline.stock);
  if (orchard.day === DAYS) pause();
  render();

  if (orchard.day === DAYS) announcement.textContent = result.textContent;
  else if (manual) {
    announcement.textContent = `Day ${orchard.day}. ${Math.round(orchard.stock)} fruit. ${remaining(orchard)} agents remain.`;
  }
}

run.addEventListener("click", () => {
  if (timer !== null) pause();
  else {
    if (orchard.day === DAYS) startOver();
    timer = window.setInterval(advance, 360);
    advance();
  }
  updateControls();
});
step.addEventListener("click", () => advance(true));
function resetFromControls() {
  drawSweep();
  startOver();
  announcement.textContent = `New season. ${mix.value} botisattvas. Free time ${freeTime.checked ? "on" : "off"}.`;
}
reset.addEventListener("click", resetFromControls);
mix.addEventListener("input", resetFromControls);
freeTime.addEventListener("change", resetFromControls);
presetButtons.forEach(button => {
  button.addEventListener("click", () => {
    mix.value = button.dataset.mix;
    resetFromControls();
  });
});

drawBudget();
drawSweep();
startOver();
if (scene) scene.hidden = !landscape;
controls.disabled = false;
new ResizeObserver(drawChart).observe(chart);
new ResizeObserver(() => orchard && drawLedger()).observe(ledger);
