/*!
 * app.js — Formatwatch 화면. 셈은 formatwatch.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, toCsv, tierName, IMPORTANCE, VERSION, RULE_DATE, CURRENT_YEAR } from "./formatwatch.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";

const AXES = [
  { key: "format", max: 40 },
  { key: "dependency", max: 20 },
  { key: "age", max: 20 },
  { key: "quality", max: 20 },
];

const TIER_COLORS = ["#2f6b57", "#4f7d63", "#8a6a1f", "#a0522d", "#8a3b2e"];

const T = {
  ko: {
    ready: (s) => `파일 ${NF.format(s.total)}건 · ${NF.format(s.families)}계열 · 매우 위험 ${NF.format(s.critical)} · 암호 ${NF.format(s.encrypted)} · ${NF.format(s.totalMb / 1024)}GB`,
    empty: "대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: (h) => `머리글에서 파일명·형식 열을 찾지 못했습니다. 지금 머리글: ${h || "없음"}`,
    noRows: "읽을 행이 없습니다.",
    emptyTable: "표에 넣을 파일이 없습니다.",
    band: {
      ready: "그대로 두어도 되는 대장 — 남은 것은 사람이 확인할 몫",
      partial: "옮길 파일이 있음 — 오른쪽 위부터",
      poor: "먼저 볼 자리 많음 — 매우 위험·암호부터",
    },
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 4 축`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "형식과 대장에서 걸리는 자리를 찾지 못했습니다. 남은 것은 사람이 확인할 몫입니다.",
    axes: { format: "형식 안전성", dependency: "의존성 관리", age: "노후 대응", quality: "대장 품질" },
    code: {
      critical_format: {
        title: (d) => `매우 위험한 형식 ${NF.format(d.n)}건`,
        text: (d) => `${d.families.join(", ")} — 대장의 ${d.share}%입니다. 전용 앱·구형 코덱·바이너리라 지금 열 수 있어도 10년 뒤에는 열리지 않을 수 있습니다.`,
      },
      risk_format: {
        title: (d) => `위험 등급 형식 ${NF.format(d.n)}건`,
        text: (d) => `${d.families.join(", ")} — 열리기는 하지만 뷰어·버전·운영체제에 매여 있습니다. 변환본을 함께 두고 원본은 격리하세요.`,
      },
      unknown_format: {
        title: (d) => `형식을 알 수 없는 파일 ${NF.format(d.n)}건`,
        text: () => "확장자가 등록되지 않았습니다. 파일 시그니처를 확인해 형식을 식별하고, 식별 전에는 이관 대상에서 빼세요.",
      },
      encrypted: {
        title: (d) => `암호·DRM이 걸린 파일 ${NF.format(d.n)}건`,
        text: () => "키와 비밀번호가 없으면 이관도 검증도 할 수 없습니다. 인수인계 대장에 키 보관 위치와 책임자를 적으세요.",
      },
      dependency: {
        title: (d) => `외부 의존이 붙은 파일 ${NF.format(d.n)}건`,
        text: () => "연결 파일·매크로·전용 뷰어·글꼴이 붙어 있습니다. 연결 목록을 뽑아 같은 묶음에 넣거나, 의존을 끊은 사본을 만드세요.",
      },
      media_risk: {
        title: (d) => `CD·DVD·외장 매체에만 있는 파일 ${NF.format(d.n)}건`,
        text: () => "매체 자체가 수명을 가집니다. 지금 다른 매체로 복제하고, 복제 뒤 체크섬을 대조하세요.",
      },
      missing_checksum: {
        title: (d) => `체크섬이 없는 파일 ${NF.format(d.n)}건`,
        text: () => "이관 전후로 같은 파일인지 확인할 수 없습니다. 지금 SHA-256을 만들어 대장에 넣으세요.",
      },
      duplicate_name: {
        title: (d) => `이름이 겹치는 파일 ${NF.format(d.n)}건`,
        text: () => "같은 이름이 두 번 이상 있습니다. 서로 다른 파일이거나, 한 파일을 두 번 적은 것입니다. 경로까지 적어 구분하세요.",
      },
      missing_year: {
        title: (d) => `생산연도가 없는 파일 ${NF.format(d.n)}건`,
        text: () => "나이를 셀 수 없어 노후 점수가 붙지 않습니다. 파일 메타데이터나 생산 부서에서 확인해 채우세요.",
      },
      bad_year: {
        title: (d) => `생산연도가 이상한 파일 ${NF.format(d.n)}건`,
        text: () => "1940년보다 앞서거나 기준 연도보다 뒤입니다. 오타인지 확인하세요.",
      },
      missing_size: {
        title: (d) => `크기가 없는 파일 ${NF.format(d.n)}건`,
        text: () => "이관 규모와 매체를 정할 수 없습니다. 크기를 채우세요.",
      },
      old_master: {
        title: (d) => `오래된 안정 형식 ${NF.format(d.n)}건`,
        text: () => "형식은 안전하지만 나이가 많습니다. 매체 상태와 체크섬을 확인하고, 필요하면 새 매체로 복제하세요.",
      },
      concentration: {
        title: (d) => `한 계열에 몰린 대장 — ${d.family} ${d.share}%`,
        text: (d) => `${NF.format(d.n)}건이 한 계열입니다. 그 형식의 뷰어·코덱이 사라지면 대장의 ${d.share}%가 한꺼번에 열리지 않게 됩니다.`,
      },
    },
    fixLost: (v) => `−${v.toFixed(1)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 사람이 확인할 몫입니다.",
    fixNote: (n) => `확인 ${NF.format(n)}건`,
    next: {
      format: "매우 위험·위험 등급 파일부터 사본을 만들어 개방 형식으로 옮기고, 원본은 지우지 말고 격리하세요. 옮긴 뒤 체크섬과 열림 여부를 확인하세요.",
      dependency: "암호·DRM 파일의 키와 비밀번호를 인수인계 대장에 등록하고, 연결 파일·매크로·글꼴 목록을 뽑아 같은 묶음에 넣으세요.",
      age: "오래된 파일과 CD·DVD에만 있는 파일부터 다른 매체로 복제하고, 복제 전후 체크섬을 대조하세요.",
      quality: "생산연도·크기·체크섬을 채우고, 겹치는 이름은 경로까지 적어 구분하세요. 대장이 비면 이관 검증도 비어 있습니다.",
    },
    report: (r, extra) => {
      const L = [];
      L.push(`파일 ${NF.format(r.stats.total)}건(${NF.format(r.stats.families)}계열, ${extra.oldest || "—"}~${extra.newest || "—"}, ${NF.format(Math.round(r.stats.totalMb / 1024 * 10) / 10)}GB)을 기준 연도 ${extra.year}의 등급표로 판정했습니다.`);
      L.push(`매우 위험 ${NF.format(r.stats.critical)}건, 위험 ${NF.format(r.stats.risky)}건이며, 가장 많은 계열은 ${extra.topFamily}(${NF.format(extra.topCount)}건)입니다.`);
      L.push(`암호·DRM이 걸린 파일 ${NF.format(r.stats.encrypted)}건, 체크섬이 없는 파일 ${NF.format(r.stats.noChecksum)}건, 생산연도가 비어 있는 파일 ${NF.format(extra.noYear)}건입니다.`);
      L.push(`이관 대기 12건 가운데 즉시 옮길 것은 ${NF.format(extra.batchNow)}건, 1년 안이 ${NF.format(extra.batchY1)}건입니다.`);
      L.push(`판정은 ${r.score.toFixed(1)}점 ${r.grade}이며, 네 축은 형식 안전성 ${r.axes.format}/40 · 의존성 관리 ${r.axes.dependency}/20 · 노후 대응 ${r.axes.age}/20 · 대장 품질 ${r.axes.quality}/20입니다.`);
      L.push(`이 판정은 파일의 무결성·해상도·코덱·색 심도와 내용을 보지 못합니다. 형식 등급은 공개 표준과 뷰어 보급을 참고해 이 도구가 정한 실무 기준이며, 이관 전에는 원본 매체와 체크섬을 함께 확인해야 합니다.`);
      return L;
    },
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 직접 선택해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "파일이 5MB보다 큽니다. 필요한 기간만 잘라 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    shelfNote: (n) => `${NF.format(n)}계열`,
    mapNote: (n) => `${NF.format(n)}점`,
    queueNote: (n) => `${NF.format(n)}건`,
    allNote: (n) => `${NF.format(n)}건`,
    imp: { high: "상", med: "중", low: "하" },
    batch: { now: "즉시", y1: "1년 안", y3: "3년 안", keep: "유지·관찰" },
    rank: "순위",
    emptyQueue: "이관할 파일이 없습니다.",
  },
  en: {
    ready: (s) => `${NF.format(s.total)} files · ${NF.format(s.families)} families · ${NF.format(s.critical)} critical · ${NF.format(s.encrypted)} encrypted · ${NF.format(s.totalMb / 1024)}GB`,
    empty: "Waiting for a register.",
    noDoc: "No register to judge.",
    badHeader: (h) => `No file-name or format column in the header. Header now: ${h || "none"}`,
    noRows: "No row to read.",
    emptyTable: "No file to show.",
    band: {
      ready: "A register you can leave as it is — what remains is for a person to check",
      partial: "Files to migrate — start at the top right",
      poor: "Many places to look first — critical formats and encryption before the score",
    },
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 4 axes`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing was caught in the formats or the register. What remains is for a person to check.",
    axes: { format: "Format safety", dependency: "Dependency control", age: "Age response", quality: "Register quality" },
    code: {
      critical_format: {
        title: (d) => `${NF.format(d.n)} files in a critical format`,
        text: (d) => `${d.families.join(", ")} — ${d.share}% of the register. Proprietary, legacy-codec or binary: openable today, perhaps not in ten years.`,
      },
      risk_format: {
        title: (d) => `${NF.format(d.n)} files at risk`,
        text: (d) => `${d.families.join(", ")} — they open, but depend on a viewer, a version or an operating system. Keep a converted copy and isolate the original.`,
      },
      unknown_format: {
        title: (d) => `${NF.format(d.n)} files of unknown format`,
        text: () => "The extension is not registered. Check the file signature and identify it; leave it out of migration until then.",
      },
      encrypted: {
        title: (d) => `${NF.format(d.n)} encrypted or DRM-locked files`,
        text: () => "Without the key or password the file can be neither migrated nor verified. Record where the key is kept and who owns it.",
      },
      dependency: {
        title: (d) => `${NF.format(d.n)} files with external dependencies`,
        text: () => "Linked files, macros, a proprietary viewer or fonts. List the links and package them together, or make a copy with the dependencies removed.",
      },
      media_risk: {
        title: (d) => `${NF.format(d.n)} files only on CD, DVD or external media`,
        text: () => "The carrier has its own lifespan. Copy to another medium now and compare checksums afterwards.",
      },
      missing_checksum: {
        title: (d) => `${NF.format(d.n)} files with no checksum`,
        text: () => "You cannot prove the file is the same before and after migration. Make a SHA-256 now and put it in the register.",
      },
      duplicate_name: {
        title: (d) => `${NF.format(d.n)} files with a duplicate name`,
        text: () => "The same name appears more than once: either different files or one file entered twice. Record the path to tell them apart.",
      },
      missing_year: {
        title: (d) => `${NF.format(d.n)} files with no production year`,
        text: () => "Age cannot be counted, so the age axis gives no credit. Check the file metadata or ask the producing unit.",
      },
      bad_year: {
        title: (d) => `${NF.format(d.n)} files with an impossible year`,
        text: () => "Earlier than 1940 or later than the base year. Check for a typo.",
      },
      missing_size: {
        title: (d) => `${NF.format(d.n)} files with no size`,
        text: () => "The scale of migration and the media cannot be planned. Fill in the size.",
      },
      old_master: {
        title: (d) => `${NF.format(d.n)} old files in a safe format`,
        text: () => "The format is safe but the file is old. Check the carrier and the checksum, and copy to new media if needed.",
      },
      concentration: {
        title: (d) => `One family dominates — ${d.family} ${d.share}%`,
        text: (d) => `${NF.format(d.n)} files in one family. If its viewer or codec disappears, ${d.share}% of the register stops opening at once.`,
      },
    },
    fixLost: (v) => `−${v.toFixed(1)} pts`,
    fixEmpty: "No points lost. What remains is for a person to check.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      format: "Start with critical and at-risk formats: make a copy, migrate to an open format, and isolate rather than delete the original. Verify the checksum and that it opens.",
      dependency: "Record the keys and passwords for encrypted files, and list linked files, macros and fonts so they travel in the same package.",
      age: "Copy old files and files only on CD or DVD to another medium first, and compare checksums before and after.",
      quality: "Fill the production year, size and checksum, and distinguish duplicate names by path. An empty register makes empty verification.",
    },
    report: (r, extra) => {
      const L = [];
      L.push(`${NF.format(r.stats.total)} files (${NF.format(r.stats.families)} families, ${extra.oldest || "—"} to ${extra.newest || "—"}, ${NF.format(Math.round(r.stats.totalMb / 1024 * 10) / 10)}GB) were judged against the ${extra.year} tier table.`);
      L.push(`${NF.format(r.stats.critical)} are critical and ${NF.format(r.stats.risky)} at risk; the largest family is ${extra.topFamily} (${NF.format(extra.topCount)} files).`);
      L.push(`${NF.format(r.stats.encrypted)} files are encrypted or DRM-locked, ${NF.format(r.stats.noChecksum)} have no checksum, and ${NF.format(extra.noYear)} have no production year.`);
      L.push(`Of the twelve files at the head of the queue, ${NF.format(extra.batchNow)} should move now and ${NF.format(extra.batchY1)} within a year.`);
      L.push(`The verdict is ${r.score.toFixed(1)} ${r.grade}: format safety ${r.axes.format}/40, dependency control ${r.axes.dependency}/20, age response ${r.axes.age}/20, register quality ${r.axes.quality}/20.`);
      L.push("This verdict does not see file integrity, resolution, codec, colour depth or content. The tiers are this tool's working scale, drawn from open standards and viewer support; before any migration, check the original carrier and the checksum.");
      return L;
    },
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 5 MB. Paste only the period you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    shelfNote: (n) => `${NF.format(n)} families`,
    mapNote: (n) => `${NF.format(n)} dots`,
    queueNote: (n) => `${NF.format(n)} files`,
    allNote: (n) => `${NF.format(n)} files`,
    imp: { high: "High", med: "Med", low: "Low" },
    batch: { now: "Now", y1: "Within a year", y3: "Within three years", keep: "Keep · watch" },
    rank: "Rank",
    emptyQueue: "No file to migrate.",
  },
};

const t = T[EN ? "en" : "ko"];
const sevCount = (r, sev) => r.findings.filter((f) => f.severity === sev).length;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low"]) $(id).textContent = "0";
  for (const id of ["#axis-bars", "#findings", "#shelf-bars", "#risk-map", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#queue-table tbody").innerHTML = "";
  $("#all-table tbody").innerHTML = "";
  for (const id of ["#k-total", "#k-critical", "#k-risky", "#k-encrypted", "#k-size"]) $(id).textContent = "0";
  for (const id of ["#shelf-note", "#map-note", "#queue-note", "#all-note"]) $(id).textContent = "—";
  for (const b of $$("#batch-strip b")) b.textContent = "0";
}

function run() {
  const text = $("#doc-text").value;
  const year = Number($("#year-input").value) || CURRENT_YEAR;
  const strict = $("#level-select").value === "strict";
  state = analyze(text, { year, strict });
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "header") $("#input-status").textContent = t.badHeader(r.header ? r.header.join(", ") : "");
    else if (r && r.error === "empty") $("#input-status").textContent = t.emptyTable;
    else if (r && r.error === "norows") $("#input-status").textContent = t.noRows;
    renderEmpty();
    return;
  }
  const years = r.files.map((f) => f.year).filter(Boolean);
  $("#input-status").textContent = t.ready(r.stats);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const passed = AXES.filter((a) => r.axes[a.key] >= a.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(passed);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(sevCount(r, "high"));
  $("#c-med").textContent = String(sevCount(r, "med"));
  $("#c-low").textContent = String(sevCount(r, "low"));

  $("#k-total").textContent = NF.format(r.stats.total);
  $("#k-critical").textContent = NF.format(r.stats.critical);
  $("#k-risky").textContent = NF.format(r.stats.risky);
  $("#k-encrypted").textContent = NF.format(r.stats.encrypted);
  $("#k-size").textContent = (r.stats.totalMb / 1024).toFixed(2);

  renderAxes(r);
  renderFindings(r);
  renderShelf(r);
  renderMap(r, years);
  renderBatches(r);
  renderQueue(r);
  renderAll(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const a of AXES) {
    const v = r.axes[a.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= a.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = t.axes[a.key];
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / a.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${a.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const data = EN && f.data.familiesEn ? { ...f.data, families: f.data.familiesEn } : EN && f.data.familyEn ? { ...f.data, family: f.data.familyEn } : f.data;
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = c.title(data);
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}행` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = c.text(data);
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function renderShelf(r) {
  const box = $("#shelf-bars");
  box.innerHTML = "";
  const total = r.files.length || 1;
  for (const f of r.families) {
    const row = document.createElement("div");
    row.className = "shelf-row";
    const name = document.createElement("span");
    name.className = "shelf-row__name";
    name.textContent = EN ? f.labelEn : f.label;
    const track = document.createElement("span");
    track.className = "shelf-row__track";
    const bar = document.createElement("i");
    bar.style.width = `${Math.max(3, (f.n / total) * 100)}%`;
    bar.style.background = TIER_COLORS[f.worst];
    track.appendChild(bar);
    const count = document.createElement("span");
    count.className = "shelf-row__count";
    count.textContent = `${NF.format(f.n)} · ${Math.round((f.n / total) * 100)}%`;
    const chip = document.createElement("span");
    chip.className = "tier-chip";
    chip.dataset.tier = String(f.worst);
    chip.textContent = tierName(f.worst, EN ? "en" : "ko");
    row.append(name, track, count, chip);
    box.appendChild(row);
  }
  $("#shelf-note").textContent = t.shelfNote(r.families.length);
}

function renderMap(r, years) {
  const box = $("#risk-map");
  box.innerHTML = "";
  if (!r.files.length) return;
  const maxAge = Math.max(10, ...r.files.map((f) => f.age));
  const hasUnknown = r.files.some((f) => !f.year);
  const domain = maxAge + (hasUnknown ? 1.6 : 0);
  const W = 720;
  const H = 300;
  const L = 92;
  const R = 18;
  const TP = 18;
  const B = 38;
  const x = (age) => L + (age / domain) * (W - L - R);
  const y = (tier) => TP + ((4 - tier) / 4) * (H - TP - B);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("class", "map-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", EN ? "Files by age and format risk" : "나이와 형식 위험에 놓인 파일");

  for (let tier = 0; tier <= 4; tier++) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", L);
    line.setAttribute("x2", W - R);
    line.setAttribute("y1", y(tier));
    line.setAttribute("y2", y(tier));
    line.setAttribute("class", "map-grid");
    svg.appendChild(line);
    const tx = document.createElementNS("http://www.w3.org/2000/svg", "text");
    tx.setAttribute("x", L - 6);
    tx.setAttribute("y", y(tier) + 4);
    tx.setAttribute("text-anchor", "end");
    tx.setAttribute("class", "map-label");
    tx.textContent = tierName(tier, EN ? "en" : "ko");
    svg.appendChild(tx);
  }
  for (const age of [0, Math.round(maxAge / 2), maxAge]) {
    const tx = document.createElementNS("http://www.w3.org/2000/svg", "text");
    tx.setAttribute("x", x(age));
    tx.setAttribute("y", H - 14);
    tx.setAttribute("text-anchor", "middle");
    tx.setAttribute("class", "map-label");
    tx.textContent = EN ? `${age}y` : `${age}년`;
    svg.appendChild(tx);
  }
  if (hasUnknown) {
    const tx = document.createElementNS("http://www.w3.org/2000/svg", "text");
    tx.setAttribute("x", x(maxAge + 1));
    tx.setAttribute("y", H - 14);
    tx.setAttribute("text-anchor", "middle");
    tx.setAttribute("class", "map-label");
    tx.textContent = EN ? "no year" : "연도 미상";
    svg.appendChild(tx);
  }

  const groups = new Map();
  r.files.forEach((f) => {
    const key = f.year == null ? `u:${f.tier}` : `${f.age}:${f.tier}`;
    const g = groups.get(key) || [];
    g.push(f);
    groups.set(key, g);
  });
  for (const [key, list] of groups) {
    const [ageRaw, tier] = key.split(":");
    const age = ageRaw === "u" ? maxAge + 1 : Number(ageRaw);
    list.forEach((f, i) => {
      const jitter = (i - (list.length - 1) / 2) * 5;
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", x(age) + jitter);
      dot.setAttribute("cy", y(tier) - (i % 2) * 3);
      dot.setAttribute("r", f.importance === "high" ? 5.4 : f.importance === "med" ? 4.2 : 3.2);
      dot.setAttribute("class", "map-dot");
      dot.setAttribute("fill", TIER_COLORS[tier]);
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent = `${f.name} · ${EN ? f.labelEn : f.label} · ${f.year || "—"} · ${f.total}`;
      dot.appendChild(title);
      svg.appendChild(dot);
    });
  }
  box.appendChild(svg);
  $("#map-note").textContent = t.mapNote(r.files.length);
}

function batchOf(f) {
  if (f.tier >= 4 || f.depHits.includes("encrypt") || f.depHits.includes("drm")) return "now";
  if (f.tier >= 3 || f.age >= 15) return "y1";
  if (f.tier === 2 || f.age >= 10) return "y3";
  return "keep";
}

function renderBatches(r) {
  const counts = { now: 0, y1: 0, y3: 0, keep: 0 };
  for (const f of r.files) counts[batchOf(f)] += 1;
  for (const li of $$("#batch-strip li")) {
    const k = li.dataset.k;
    li.querySelector("b").textContent = NF.format(counts[k]);
    li.querySelector("span").textContent = t.batch[k];
  }
}

function renderQueue(r) {
  const tb = $("#queue-table tbody");
  tb.innerHTML = "";
  if (!r.queue.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = t.emptyQueue;
    tr.appendChild(td);
    tb.appendChild(tr);
  }
  r.queue.forEach((f, i) => {
    const tr = document.createElement("tr");
    const rank = document.createElement("td");
    rank.className = "num";
    rank.textContent = String(i + 1).padStart(2, "0");
    const name = document.createElement("td");
    name.className = "name";
    name.textContent = f.name;
    const label = document.createElement("td");
    label.textContent = EN ? f.labelEn : f.label;
    const tier = document.createElement("td");
    const chip = document.createElement("span");
    chip.className = "tier-chip";
    chip.dataset.tier = String(f.tier);
    chip.textContent = tierName(f.tier, EN ? "en" : "ko");
    tier.appendChild(chip);
    const score = document.createElement("td");
    score.className = "num";
    score.textContent = f.total.toFixed(1);
    const act = document.createElement("td");
    act.className = "queue-act";
    act.textContent = EN ? f.actionEn : f.action;
    tr.append(rank, name, label, tier, score, act);
    tb.appendChild(tr);
  });
  $("#queue-note").textContent = t.queueNote(r.queue.length);
}

function renderAll(r) {
  const tb = $("#all-table tbody");
  tb.innerHTML = "";
  for (const f of r.files) {
    const tr = document.createElement("tr");
    const name = document.createElement("td");
    name.className = "name";
    name.textContent = f.name;
    const label = document.createElement("td");
    label.textContent = EN ? f.labelEn : f.label;
    const year = document.createElement("td");
    year.className = "num";
    year.textContent = f.year ? String(f.year) : "—";
    const imp = document.createElement("td");
    imp.textContent = t.imp[f.importance];
    const cells = [f.formatScore, f.dependencyScore, f.ageScore, f.qualityScore].map((v) => {
      const td = document.createElement("td");
      td.className = "num";
      td.textContent = v.toFixed(1);
      return td;
    });
    const total = document.createElement("td");
    total.className = "num total";
    total.textContent = f.total.toFixed(1);
    tr.append(name, label, year, imp, ...cells, total);
    tb.appendChild(tr);
  }
  $("#all-note").textContent = t.allNote(r.files.length);
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((a) => ({ a, lost: Math.round((a.max - r.axes[a.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ a, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = t.axes[a.key];
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[a.key];
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const data = EN && f.data.familiesEn ? { ...f.data, families: f.data.familiesEn } : EN && f.data.familyEn ? { ...f.data, family: f.data.familyEn } : f.data;
    const li = document.createElement("li");
    li.textContent = `${c.title(data)} — ${c.text(data)}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function reportExtras(r) {
  const year = Number($("#year-input").value) || CURRENT_YEAR;
  const years = r.files.map((f) => f.year).filter(Boolean);
  const top = r.families[0] || { label: "—", labelEn: "—", n: 0 };
  const counts = { now: 0, y1: 0, y3: 0, keep: 0 };
  for (const f of r.files) counts[batchOf(f)] += 1;
  return {
    year,
    oldest: years.length ? Math.min(...years) : null,
    newest: years.length ? Math.max(...years) : null,
    noYear: r.files.filter((f) => !f.year).length,
    topFamily: EN ? top.labelEn : top.label,
    topCount: top.n,
    batchNow: counts.now,
    batchY1: counts.y1,
  };
}

function reportLines(r) {
  return t.report(r, reportExtras(r));
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of reportLines(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run();
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#year-input").addEventListener("change", run);
  $("#level-select").addEventListener("change", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-busy").addEventListener("click", () => useSample("busy"));
  $("#sample-busy-2").addEventListener("click", () => useSample("busy"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#doc-text").value = text;
      $("#input-status").textContent = t.fileOk(text.split(/\r?\n/).filter((l) => l.trim()).length - 1);
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $("#copy-report").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    copyText(reportLines(state).map((l, i) => `${i + 1}. ${l}`).join("\n"), $("#report-status"));
  });
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Format and migration review" : "형식 수명·이관 판정"}\n\n` + reportLines(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("formatwatch-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("formatwatch-inventory.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("busy", false);
