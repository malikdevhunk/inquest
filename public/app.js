import { parseCase } from "./lib/trace-browser.mjs";
import { sit } from "./lib/inquest.mjs";
import { renderVerdict } from "./lib/verdict.mjs";

const $ = (id) => document.getElementById(id);
const casesEl = $("cases");
const witnessesEl = $("witnesses");
const chargesEl = $("charges");
const verdictEl = $("verdict");
const sealEl = $("seal");
const findingEl = $("finding");
const stampEl = $("stamp");
const summaryEl = $("summary");
const summaryTitle = $("summary-title");
const metaEl = $("meta");
const copyBtn = $("copy-letter");
const witnessCount = $("witness-count");
const chargeCount = $("charge-count");
const heroSeal = $("hero-seal");

const MISSING = "not in the record";
let cases = [];
let lastLetter = "";
let openId = null;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Long hex values are shortened for reading; the full value stays in the title.
function shorten(value) {
  return /^0x[0-9a-fA-F]{24,}$/.test(value) ? `${value.slice(0, 8)}…${value.slice(-6)}` : value;
}

function valueCell(value) {
  const raw = typeof value === "object" && value !== null ? JSON.stringify(value) : String(value);
  const dd = el("dd", raw === MISSING ? "missing" : "", shorten(raw));
  if (dd.textContent !== raw) dd.title = raw;
  return dd;
}

function fieldBlock(testimony) {
  const dl = el("dl", "fields");
  for (const [key, value] of Object.entries(testimony)) {
    dl.append(el("dt", "", key), valueCell(value));
  }
  return dl;
}

async function loadCases() {
  try {
    const res = await fetch("./fixtures/index.json");
    if (res.ok) {
      const data = await res.json();
      cases = data.cases ?? [];
      return;
    }
  } catch {
    // Fall through to the local server API.
  }
  const res = await fetch("/api/cases");
  const data = await res.json();
  cases = data.cases ?? [];
}

async function loadSitting(id) {
  try {
    const res = await fetch(`./fixtures/${id}.json`);
    if (res.ok) {
      const record = parseCase(await res.json());
      const sitting = sit(record);
      const verdict = await renderVerdict(sitting);
      return { ...sitting, verdict };
    }
  } catch {
    // Fall through.
  }
  const res = await fetch("/api/inquest", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "unknown case");
  return data;
}

function paintMeta(record) {
  metaEl.hidden = false;
  metaEl.replaceChildren();
  const rows = [
    ["Network", record.network],
    ["Status", record.status],
    ["Transaction", record.txHash ?? MISSING],
  ];
  for (const [key, value] of rows) {
    const row = el("div");
    row.append(el("dt", "", key), valueCell(value));
    metaEl.append(row);
  }
}

function clearSitting(message) {
  verdictEl.textContent = message;
  for (const node of [sealEl, findingEl, stampEl, copyBtn, metaEl, summaryEl]) node.hidden = true;
  witnessesEl.replaceChildren();
  chargesEl.replaceChildren();
  witnessCount.textContent = "";
  chargeCount.textContent = "";
}

async function openCase(id) {
  openId = id;
  for (const button of casesEl.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", button.dataset.id === id ? "true" : "false");
  }
  let data;
  try {
    data = await loadSitting(id);
  } catch (err) {
    clearSitting(err instanceof Error ? err.message : "unknown case");
    return;
  }
  if (openId !== id) return;
  const clean = data.verdict.finding === "clean";
  const failed = data.charges.filter((c) => !c.held).length;

  summaryEl.hidden = false;
  summaryTitle.textContent = data.record.title;
  paintMeta(data.record);
  findingEl.hidden = false;
  findingEl.className = `finding ${clean ? "is-clean" : "is-failed"}`;
  findingEl.textContent = clean ? "✓ Finding: clean" : "✗ Finding: failed";

  witnessesEl.replaceChildren();
  for (const witness of data.witnesses) {
    const art = el("article", "item");
    const head = el("div", "item-head");
    head.append(el("span", `kind kind-${witness.kind}`, witness.kind), el("h4", "item-name", witness.name));
    art.append(head, fieldBlock(witness.testimony));
    witnessesEl.append(art);
  }
  witnessCount.textContent = `${data.witnesses.length} seated`;

  chargesEl.replaceChildren();
  for (const charge of data.charges) {
    const art = el("article", `item ${charge.held ? "held" : "failed"}`);
    const head = el("div", "charge-head");
    head.append(
      el("span", `verdict-chip ${charge.held ? "held" : "failed"}`, charge.held ? "✓ Held" : "✗ Failed"),
      el("span", "charge-id", charge.id),
    );
    const code = el("code", "code");
    code.append(document.createTextNode(`${charge.expr}  →  `), el("b", "", charge.detail));
    art.append(head, el("h4", "charge-name", charge.name), code);
    chargesEl.append(art);
  }
  chargeCount.textContent = `${data.charges.length - failed} held · ${failed} failed`;

  lastLetter = data.verdict.letter;
  verdictEl.textContent = data.verdict.letter;
  stampEl.hidden = false;
  stampEl.className = `stamp ${clean ? "is-clean" : "is-failed"}`;
  stampEl.textContent = clean ? "Clean" : "Failed";

  sealEl.hidden = false;
  sealEl.replaceChildren(el("small", "", "Seal"), el("span", "", data.verdict.seal.slice(0, 8)));
  sealEl.title = `SHA-256 ${data.verdict.seal}`;
  sealEl.setAttribute("aria-label", `Seal ${data.verdict.seal}`);
  sealEl.classList.remove("stamped");
  void sealEl.offsetWidth;
  sealEl.classList.add("stamped");
  heroSeal.textContent = data.verdict.seal.slice(0, 8);
  copyBtn.hidden = false;
  copyBtn.textContent = "Copy letter";
}

copyBtn.addEventListener("click", async () => {
  if (!lastLetter) return;
  try {
    await navigator.clipboard.writeText(lastLetter);
    copyBtn.textContent = "Copied ✓";
    window.setTimeout(() => {
      copyBtn.textContent = "Copy letter";
    }, 1400);
  } catch {
    copyBtn.textContent = "Copy failed";
  }
});

function renderDocket() {
  casesEl.replaceChildren();
  for (const item of cases) {
    const button = el("button", "case");
    button.type = "button";
    button.dataset.id = item.id;
    button.setAttribute("aria-pressed", "false");
    const [name, ...rest] = String(item.title).split(", ");
    const row = el("span", "case-row");
    row.append(el("span", "", rest.join(", ") || item.id), el("span", `pill pill-${item.status === "reverted" ? "reverted" : "ok"}`, item.status));
    button.append(el("span", "case-title", name), row);
    button.addEventListener("click", () => openCase(item.id));
    casesEl.append(button);
  }
}

loadCases()
  .then(() => {
    renderDocket();
    const preferred = cases.find((c) => c.id === "failed-swap") ?? cases[0];
    if (preferred) openCase(preferred.id);
  })
  .catch(() => {
    casesEl.replaceChildren(el("p", "docket-error", "The docket could not be loaded. Refresh the page to try again."));
  });
