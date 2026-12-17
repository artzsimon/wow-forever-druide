import { copy } from "./data";
import { addPoint, availablePoints, fromOrder, removePoint } from "./lib/talents";
import {
  defaultState,
  exportJson,
  importJson,
  loadState,
  saveState,
  withLevel,
  type AppState,
} from "./lib/storage";
import { levelFromInput } from "./lib/xp";
import { renderPage, type RenderOptions } from "./render";

const app = document.querySelector<HTMLElement>("#app");
if (!app) throw new Error("App-Wurzel fehlt");

let state: AppState = loadState(window.localStorage);
let message = "";
let tone: "ok" | "warn" | "" = "";
const ui: RenderOptions = { importDraft: "", xpOpen: false, backupOpen: false };
let pendingFocus: { id: string; start: number | null; end: number | null } | null = null;

function persist(): void {
  const error = saveState(state, window.localStorage);
  if (error) {
    message = error;
    tone = "warn";
  }
}

function paint(): void {
  const y = window.scrollY;
  app!.innerHTML = renderPage(state, { ...ui, message, tone });
  if (pendingFocus) {
    const el = document.getElementById(pendingFocus.id);
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      el.focus();
      try {
        if (pendingFocus.start !== null) {
          el.setSelectionRange(pendingFocus.start, pendingFocus.end ?? pendingFocus.start);
        }
      } catch {
        /* Eingabefelder vom Typ number */
      }
    }
    pendingFocus = null;
  }
  window.scrollTo(0, y);
}

function commit(next: AppState, nextMessage = "", nextTone: "ok" | "warn" | "" = "", reveal = false): void {
  state = next;
  message = nextMessage;
  tone = nextTone;
  persist();
  paint();
  if (reveal && message) document.getElementById("status")?.scrollIntoView({ block: "start" });
}

function applyImport(raw: string): void {
  const result = importJson(raw, state);
  if (!result.ok) {
    message = result.message;
    tone = "warn";
    paint();
    document.getElementById("status")?.scrollIntoView({ block: "start" });
    return;
  }
  commit(result.state, result.message, "ok", true);
}

async function copyStand(): Promise<void> {
  const text = exportJson(state, new Date().toISOString());
  ui.backupOpen = true;
  try {
    await navigator.clipboard.writeText(text);
    message = "Stand in die Zwischenablage kopiert.";
    tone = "ok";
  } catch {
    message = "Zwischenablage gesperrt. Der JSON-Stand steht im Feld, bitte manuell kopieren.";
    tone = "warn";
  }
  paint();
  document.getElementById("status")?.scrollIntoView({ block: "start" });
}

function downloadStand(): void {
  const text = exportJson(state, new Date().toISOString());
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "wow-forever-druide-stand.json";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  message = "JSON-Datei wurde heruntergeladen.";
  tone = "ok";
  paint();
  document.getElementById("status")?.scrollIntoView({ block: "start" });
}

app.addEventListener("input", (event) => {
  const target = event.target;
  if (target instanceof HTMLTextAreaElement && target.id === "import-draft") {
    ui.importDraft = target.value;
    return;
  }
  if (!(target instanceof HTMLInputElement) || !target.dataset.field) return;
  pendingFocus = { id: target.id, start: target.selectionStart, end: target.selectionEnd };
  if (target.dataset.field === "lvl") commit(withLevel(state, target.value));
  if (target.dataset.field === "xp") commit({ ...state, xpInS: target.value });
});

app.addEventListener("change", (event) => {
  const target = event.target;
  if (target instanceof HTMLSelectElement && target.dataset.field) {
    if (target.dataset.field === "talented") commit({ ...state, talented: target.value });
    if (target.dataset.field === "rate") commit({ ...state, rate: target.value });
    if (target.dataset.field === "diff") commit({ ...state, diff: target.value });
    return;
  }
  if (target instanceof HTMLInputElement && target.dataset.toggle === "rested") {
    commit({ ...state, rested: target.checked });
    return;
  }
  if (target instanceof HTMLInputElement && target.dataset.toggle === "fed") {
    commit({ ...state, fed: target.checked });
    return;
  }
  if (target instanceof HTMLInputElement && target.id === "import-file" && target.files && target.files[0]) {
    const input = target;
    const file = target.files[0];
    void file.text().then((text) => {
      ui.importDraft = text;
      ui.backupOpen = true;
      applyImport(text);
      input.value = "";
    });
  }
});

app.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const remove = target.closest<HTMLElement>("[data-remove]");
  if (remove?.dataset.remove) {
    const outcome = removePoint(state.build, remove.dataset.remove);
    commit({ ...state, build: outcome.build }, outcome.message, outcome.tone, Boolean(outcome.message));
    return;
  }
  const add = target.closest<HTMLElement>("[data-add]");
  if (add?.dataset.add) {
    const avail = availablePoints(levelFromInput(state.lvlS), parseInt(state.talented, 10) || 0);
    const outcome = addPoint(state.build, add.dataset.add, avail);
    commit({ ...state, build: outcome.build }, outcome.message, outcome.message ? outcome.tone : "", Boolean(outcome.message));
    return;
  }
  const faction = target.closest<HTMLElement>("[data-fac]");
  if (faction?.dataset.fac === "A" || faction?.dataset.fac === "H") {
    commit({ ...state, fac: faction.dataset.fac });
    return;
  }
  const band = target.closest<HTMLElement>("[data-band]");
  if (band?.dataset.band) {
    commit({ ...state, band: band.dataset.band });
    return;
  }
  const action = target.closest<HTMLElement>("[data-action]")?.dataset.action;
  if (action === "feral") {
    const avail = availablePoints(levelFromInput(state.lvlS), parseInt(state.talented, 10) || 0);
    commit(
      { ...state, build: fromOrder(avail) },
      `Feral-Leveling geladen: die ersten ${avail} Punkte der ForeverWisp-Reihenfolge.`,
      "ok",
      true,
    );
  } else if (action === "clear") {
    commit({ ...state, build: {} }, "Build geleert. Level, Fraktion und Kill-Rechner bleiben unverändert.", "ok", true);
  } else if (action === "standard") {
    commit(defaultState(), copy.ui.resetMessage, "ok", true);
  } else if (action === "copy") {
    void copyStand();
  } else if (action === "download") {
    downloadStand();
  } else if (action === "import") {
    ui.backupOpen = true;
    applyImport(ui.importDraft ?? "");
  }
});

app.addEventListener(
  "toggle",
  (event) => {
    const target = event.target;
    if (!(target instanceof HTMLDetailsElement)) return;
    if (target.id === "xp-table") ui.xpOpen = target.open;
    if (target.id === "backup") ui.backupOpen = target.open;
  },
  true,
);

paint();
