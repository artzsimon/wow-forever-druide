import { character, copy, meta, talents, trees } from "./data";
import type { Talent } from "./data";
import { de, esc } from "./lib/format";
import type { AppState } from "./lib/storage";
import { availablePoints, canAdd, orderRows, spentAll, spentIn } from "./lib/talents";
import { exportJson } from "./lib/storage";
import { bandKills, computeCalc, equalLevelSeries, levelFromInput, levelRows } from "./lib/xp";
import { bandById, grindInBand, placeUnrecorded, zoneTitle, zonesInBand } from "./lib/zones";

export type RenderOptions = {
  message?: string;
  tone?: "ok" | "warn" | "";
  importDraft?: string;
  xpOpen?: boolean;
  backupOpen?: boolean;
};

type Cell = string | { text: string; warn?: boolean };

function cellHtml(cell: Cell): string {
  if (typeof cell === "string") return `<td>${esc(cell)}</td>`;
  return `<td class="${cell.warn ? "warn" : ""}">${esc(cell.text)}</td>`;
}

function table(columns: string[], rows: Cell[][]): string {
  const head = columns.map((column) => `<th>${esc(column)}</th>`).join("");
  const body = rows
    .map((row) => `<tr>${row.map((cell) => cellHtml(cell)).join("")}</tr>`)
    .join("");
  return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function facts(items: { label: string; value: string }[]): string {
  return `<dl class="facts">${items
    .map((item) => `<div><dt>${esc(item.label)}</dt><dd>${esc(item.value)}</dd></div>`)
    .join("")}</dl>`;
}

function paragraphs(blocks: string[]): string {
  return blocks.map((block) => `<p>${esc(block)}</p>`).join("");
}

function tooltip(talent: Talent, rank: number): string {
  const lines = [`${talent.name} ${rank}/${talent.max}`];
  if (talent.requires) lines.push(`Benötigt ${talent.requires} (voll)`);
  if (talent.rank1 && talent.rankMax && talent.rank1 !== talent.rankMax) {
    lines.push(`Rang 1: ${talent.rank1}`);
    lines.push(`Rang ${talent.max}: ${talent.rankMax}`);
  } else if (talent.rank1) {
    lines.push(talent.rank1);
  }
  return lines.join("\n");
}

function treeHtml(treeId: string, state: AppState, avail: number): string {
  const cells = talents.filter((talent) => talent.tree === treeId);
  const slots = Array.from({ length: 28 }, (_, index) => {
    const tier = Math.floor(index / 4);
    const col = index % 4;
    const talent = cells.find((entry) => entry.tier === tier && entry.col === col);
    if (!talent) return `<div class="slot empty"></div>`;
    const rank = state.build[talent.name] || 0;
    const ready = canAdd(state.build, talent.name, avail);
    const full = rank === talent.max;
    const minus =
      rank > 0
        ? `<button type="button" class="minus" data-remove="${esc(talent.name)}" aria-label="Punkt aus ${esc(talent.name)} entfernen">−</button>`
        : "";
    return `<div class="slot ${rank > 0 ? "has" : ""} ${ready ? "ready" : "blocked"} ${full ? "full" : ""}">
      <button type="button" class="talent" lang="en" data-add="${esc(talent.name)}" title="${esc(tooltip(talent, rank))}">
        <span class="t-name">${esc(talent.name)}</span>
        <span class="t-rank">${rank}/${talent.max}</span>
        <span class="bar" aria-hidden="true"><span style="width:${(100 * rank) / talent.max}%"></span></span>
      </button>
      ${minus}
    </div>`;
  });
  return `<div class="tree-grid">${slots.join("")}</div>`;
}

function chart(): string {
  const points = equalLevelSeries();
  const width = 720;
  const height = 220;
  const padL = 40;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const ceiling = 700;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const xAt = (index: number) => padL + (innerW * index) / (points.length - 1);
  const yAt = (value: number) => padT + innerH * (1 - Math.max(0, Math.min(ceiling, value)) / ceiling);
  const poly = points.map((point, index) => `${xAt(index).toFixed(1)},${yAt(point.value).toFixed(1)}`).join(" ");
  const grids = [0, 175, 350, 525, 700]
    .map((mark) => {
      const y = yAt(mark);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" class="gridline"></line><text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${mark}</text>`;
    })
    .join("");
  const labels = points
    .map((point, index) =>
      point.label
        ? `<text x="${xAt(index).toFixed(1)}" y="${height - 8}" text-anchor="middle">${esc(point.label)}</text>`
        : "",
    )
    .join("");
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(copy.chartHeading)}">${grids}<polyline points="${poly}"></polyline>${labels}</svg>`;
}

function questCell(xp: number): Cell {
  return xp === 0 ? { text: copy.ui.notRecorded, warn: true } : de(xp);
}

export function renderPage(state: AppState, options: RenderOptions = {}): string {
  const ui = copy.ui;
  const level = levelFromInput(state.lvlS);
  const talented = parseInt(state.talented, 10) || 0;
  const avail = availablePoints(level, talented);
  const spent = spentAll(state.build);
  const band = bandById(state.band);
  const calc = computeCalc(level, state.xpInS, state.rate, state.diff, state.rested, state.fed);
  const zoneRows = zonesInBand(state.fac, state.band).map((zone) => {
    const stats = state.fac === "A" ? zone.alliance : zone.horde;
    const hub = (state.fac === "A" ? zone.hubAlliance : zone.hubHorde) ?? "";
    const questLevels = state.fac === "A" ? zone.questLevelsAlliance : zone.questLevelsHorde;
    return [
      zoneTitle(zone),
      zone.clientBand,
      zone.lowAreas,
      zone.highAreas,
      questLevels,
      hub,
      de(stats.quests),
      questCell(stats.xp),
      stats.withoutXp === 0 ? "0" : de(stats.withoutXp),
      { text: ui.notRecorded, warn: true },
    ] satisfies Cell[];
  });
  const grind = grindInBand(state.band).map((row) => [
    String(row.level),
    row.zone,
    row.mob,
    de(row.xpPerKill),
    placeUnrecorded(row.place) ? { text: row.place, warn: true } : row.place,
  ] satisfies Cell[]);
  const order = orderRows(talented).map((row) => [
    String(row.reachLvl),
    String(row.point),
    row.name,
    `${row.rank}/${row.max}`,
    row.tree,
  ]);
  const killsByBand = bandKills(state.rate, state.diff, state.rested, state.fed).map((row) => [
    row.label,
    de(row.xp),
    `${de(row.perFrom)}–${de(row.perTo)}`,
    row.kills > 0 ? de(row.kills) : ui.dash,
  ]);
  const xpRows = levelRows(state.rate, state.diff, state.rested, state.fed).map((row) => [
    String(row.level),
    row.xp === null ? ui.dash : de(row.xp),
    de(row.total),
    row.level === 60 ? ui.dash : row.per > 0 ? de(row.per) : ui.gray,
    row.level === 60 ? ui.dash : row.per > 0 ? de(row.kills) : ui.dash,
  ]);
  const diffLabel =
    calc.diff === 0 ? ui.equalMobs : `${calc.diff > 0 ? "+" : ""}${calc.diff} Level`;
  const pointsLine =
    `Verteilt ${spent} von ${avail} Punkten · Gleichgewicht ${spentIn(state.build, "B")} / Wilder Kampf ${spentIn(state.build, "F")} / Wiederherstellung ${spentIn(state.build, "R")}` +
    (spent > avail ? ` · ${spent - avail} ${ui.pointsTooMany}` : "");
  const levelValue = `${level} (eingestellt im Talentbaum bzw. Kill-Rechner) · gespeicherter Stand: ${character.level} (${character.asOf}) · Levelband der Questgebiete: ${band.label}`;
  const zoneColumns = [
    ...ui.zoneColumnsHead,
    state.fac === "A" ? ui.questAlliance : ui.questHorde,
    ...ui.zoneColumnsTail,
  ];
  const talentedOptions = ["0", "1", "2", "3", "4", "5"]
    .map((rank) => {
      const label = rank === "0" ? "Rang 0 (ohne)" : `Rang ${rank} (+${rank} Level früher)`;
      return `<option value="${rank}"${state.talented === rank ? " selected" : ""}>${label}</option>`;
    })
    .join("");
  const diffOptions = ["-4", "-3", "-2", "-1", "0", "1", "2", "3", "4"]
    .map((value) => {
      const parsed = parseInt(value, 10);
      const label = value === "0" ? ui.sameLevel : `${parsed > 0 ? "+" : ""}${value} Level`;
      return `<option value="${value}"${state.diff === value ? " selected" : ""}>${esc(label)}</option>`;
    })
    .join("");
  const rateOptions = ui.rates
    .map(
      (rate) =>
        `<option value="${esc(rate.value)}"${state.rate === rate.value ? " selected" : ""}>${esc(rate.label)}</option>`,
    )
    .join("");
  const message = options.message ?? "";
  const tone = options.tone || "warn";

  return `<div class="page">
    <header class="hero">
      <p class="kicker">World of Warcraft: Forever</p>
      <h1>${esc(copy.title.replace("WoW Forever: ", ""))}</h1>
      <p class="summary">${esc(copy.summary)}</p>
      <ul class="badges">
        <li>Patch ${esc(meta.patch)}</li>
        <li>Build ${esc(meta.build)}</li>
        <li>Stand ${esc(meta.asOf)}</li>
      </ul>
      <p class="live" id="live-status">Level ${level} · ${state.fac === "H" ? ui.factionHorde : ui.factionAlliance} · ${spent}/${avail} Talentpunkte · Band ${esc(band.label)}</p>
    </header>
    <nav class="toc" aria-label="Inhalt">
      ${copy.toc.map((item) => `<a href="#${item.id}">${esc(item.label)}</a>`).join("")}
    </nav>
    <main>
      <section id="version">
        <h2>${esc(copy.toc[0].label)}</h2>
        ${facts(copy.versionFacts)}
        <aside class="callout"><strong>${esc(copy.callout.lead)}</strong> ${esc(copy.callout.body)}</aside>
      </section>

      <section id="charakter">
        <h2>${esc(copy.toc[1].label)}</h2>
        ${facts([...copy.characterFacts, { label: "Level", value: levelValue }])}
      </section>

      <section id="route">
        <h2>${esc(copy.toc[2].label)}</h2>
        <ol class="steps">${copy.steps
          .map((step) => `<li><strong>${esc(step.title)}</strong><span>${esc(step.detail)}</span></li>`)
          .join("")}</ol>
        ${table(copy.routeColumns, copy.routeRows)}
        ${paragraphs(copy.routeParagraphs)}
      </section>

      <section id="talente">
        <h2>${esc(copy.toc[3].label)}</h2>
        <p class="caption">${esc(copy.talentCaption)}</p>
        <div class="controls">
          <label>${esc(ui.levelLabel)}
            <input id="level-talents" data-field="lvl" type="number" min="1" max="60" inputmode="numeric" value="${esc(state.lvlS)}" placeholder="${esc(ui.levelPlaceholder)}" />
          </label>
          <label>${esc(ui.talentedLabel)}
            <select data-field="talented">${talentedOptions}</select>
          </label>
          <div class="actions">
            <button type="button" class="primary" data-action="feral">${esc(ui.loadFeral)}</button>
            <button type="button" data-action="clear">${esc(ui.clearBuild)}</button>
            <button type="button" data-action="standard">${esc(ui.loadStandard)}</button>
          </div>
        </div>
        <p>${esc(copy.talentHelp)}</p>
        <p class="points">${esc(pointsLine)}</p>
        ${message ? `<p id="status" class="toast ${esc(tone)}" role="status">${esc(message)}</p>` : ""}
        <div class="trees">
          ${trees
            .map(
              (tree) => `<section class="tree tree-${esc(tree.id)}">
                <h3>${esc(tree.name)} · ${spentIn(state.build, tree.id)}</h3>
                ${treeHtml(tree.id, state, avail)}
              </section>`,
            )
            .join("")}
        </div>
        ${paragraphs(copy.talentParagraphs)}
      </section>

      <section id="reihenfolge">
        <h2>${esc(copy.toc[4].label)}</h2>
        ${order.length > 0 ? table(ui.orderColumns, order) : `<p>Für diese Talented-Einstellung liegen alle Punkte der Reihenfolge vor Level 32.</p>`}
        <p>${esc(copy.orderNote)}</p>
      </section>

      <section id="gebiete">
        <h2>${esc(copy.toc[5].label)}</h2>
        <div class="segments">
          <div role="group" aria-label="Fraktion">
            <button type="button" data-fac="H" aria-pressed="${state.fac === "H" ? "true" : "false"}">${esc(ui.factionHorde)}</button>
            <button type="button" data-fac="A" aria-pressed="${state.fac === "A" ? "true" : "false"}">${esc(ui.factionAlliance)}</button>
          </div>
          <div role="group" aria-label="Levelband">
            ${["1", "30", "40", "50"]
              .map((id) => {
                const entry = bandById(id);
                return `<button type="button" data-band="${esc(id)}" aria-pressed="${state.band === id ? "true" : "false"}">${esc(entry.label)}</button>`;
              })
              .join("")}
          </div>
        </div>
        ${table(zoneColumns, zoneRows)}
        <p>${esc(copy.zoneNote)}</p>
        ${
          grind.length > 0
            ? `<h3>${esc(copy.grindHeading)}</h3>${table(ui.grindColumns, grind)}<p>${esc(copy.grindNote)}</p>`
            : ""
        }
        <h3>${esc(copy.tempoHeading)}</h3>
        <ul class="rows">${copy.tempo
          .map(
            (row) =>
              `<li><strong>${esc(row.title)}</strong><span>${esc(row.detail)}</span><em>${esc(row.meta)}</em></li>`,
          )
          .join("")}</ul>
      </section>

      <section id="rechner">
        <h2>${esc(copy.toc[6].label)}</h2>
        <div class="controls">
          <label>${esc(ui.levelLabel)}
            <input id="level-kills" data-field="lvl" type="number" min="1" max="60" inputmode="numeric" value="${esc(state.lvlS)}" placeholder="${esc(ui.levelPlaceholder)}" />
          </label>
          <label>${esc(ui.xpInLabel)}
            <input id="xp-in" data-field="xp" type="number" min="0" inputmode="numeric" value="${esc(state.xpInS)}" placeholder="${esc(ui.xpInPlaceholder)}" />
          </label>
          <label>${esc(ui.rateLabel)}
            <select data-field="rate">${rateOptions}</select>
          </label>
          <label>${esc(ui.diffLabel)}
            <select data-field="diff">${diffOptions}</select>
          </label>
          <label class="check"><input data-toggle="rested" type="checkbox"${state.rested ? " checked" : ""} /> ${esc(ui.restedLabel)}</label>
          <label class="check"><input data-toggle="fed" type="checkbox"${state.fed ? " checked" : ""} /> ${esc(ui.fedLabel)}</label>
        </div>
        <p>Stand für Level ${level}${state.rate !== "1" ? `, XP-Rate ${esc(state.rate)}× (Privatserver)` : ""}:</p>
        <ul class="metrics">
          <li><strong>${de(calc.rest)}</strong><span>${esc(ui.metricRest)}</span></li>
          <li><strong>${de(calc.per)}</strong><span>${esc(ui.metricPer)}</span><small>${esc(diffLabel)}</small></li>
          <li><strong>${calc.per > 0 ? de(calc.killsNext) : ui.dash}</strong><span>${esc(ui.metricNext)}</span><small>${de(calc.next)} ${esc(ui.metricNextDetailSuffix)}</small></li>
          <li><strong>${calc.per > 0 ? de(calc.killsTo60) : ui.dash}</strong><span>${esc(ui.metricTo60)}</span><small>${esc(ui.metricTo60Detail)}</small></li>
        </ul>
        <p class="equation">${esc(copy.formulaEqual)}</p>
        <p class="equation">niedrigerer Mob: (45 + 5 × Mob-Level) × (1 − <span class="frac"><span>Differenz</span><span>ZD</span></span>)</p>
        <p>${esc(copy.formulaNote)}</p>
        <h3>${esc(copy.bandKillsHeading)}</h3>
        ${table(ui.bandColumns, killsByBand)}
        <h3>${esc(copy.chartHeading)}</h3>
        ${chart()}
        <details id="xp-table"${options.xpOpen ? " open" : ""}>
          <summary>${esc(copy.xpTableHeading)}</summary>
          ${table(ui.xpColumns, xpRows)}
          <p>${esc(copy.xpTableNote)}</p>
        </details>
      </section>

      <section id="luecken">
        <h2>${esc(copy.toc[7].label)}</h2>
        <ul class="rows">${copy.gaps
          .map(
            (gap) =>
              `<li><strong>${esc(gap.title)}</strong><span class="status${gap.tone === "warning" ? " warn" : ""}">${esc(gap.status)}</span><span>${esc(gap.detail)}</span></li>`,
          )
          .join("")}</ul>
      </section>

      <section id="quellen">
        <h2>${esc(copy.toc[8].label)}</h2>
        <ul class="sources">${copy.sources
          .map(
            (source) =>
              `<li><a href="${esc(source.href)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a><span>${esc(source.site)}</span></li>`,
          )
          .join("")}</ul>
      </section>

      <section id="sicherung">
        <h2>${esc(ui.backupHeading)}</h2>
        <p>${esc(ui.backupIntro)}</p>
        <div class="actions">
          <button type="button" data-action="copy">${esc(ui.copyJson)}</button>
          <button type="button" data-action="download">${esc(ui.downloadJson)}</button>
          <button type="button" class="primary" data-action="import">${esc(ui.importJson)}</button>
        </div>
        <details id="backup"${options.backupOpen ? " open" : ""}>
          <summary>JSON anzeigen</summary>
          <label class="stack">Aktueller Stand
            <textarea id="export-json" readonly rows="8">${esc(exportJson(state))}</textarea>
          </label>
          <label class="stack">Import
            <textarea id="import-draft" rows="6" placeholder="${esc(ui.importPlaceholder)}">${esc(options.importDraft ?? "")}</textarea>
          </label>
          <label class="file">Datei wählen
            <input id="import-file" type="file" accept="application/json,.json" />
          </label>
        </details>
      </section>
    </main>
    <footer>
      <p>Patch ${esc(meta.patch)} · Build ${esc(meta.build)} · Datenstand ${esc(meta.asOf)}. Lücken bleiben „nicht belegt“. Der persönliche Stand liegt nur in diesem Browser, Schlüssel ${esc(meta.storageKey)}.</p>
    </footer>
  </div>`;
}
