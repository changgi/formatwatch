import { describe, it, expect } from "vitest";
import {
  analyze, parseInventory, normalizeExt, formatInfo, importanceOf,
  toCsv, tierName, VERSION, RULE_DATE, CURRENT_YEAR,
} from "../assets/formatwatch.js";
import { SAMPLE_BUSY_KO, SAMPLE_CLEAN_KO, SAMPLE_BUSY_EN, SAMPLE_CLEAN_EN, sample } from "../data/samples.js";

const codes = (r) => r.findings.map((f) => f.code);

describe("대장 읽기", () => {
  it("한국어 머리글을 읽는다", () => {
    const p = parseInventory("파일명,형식,생산연도,크기(MB),중요도\n보고서.hwp,hwp,2019,0.8,상");
    expect(p.ok).toBe(true);
    expect(p.rows.length).toBe(1);
    expect(p.rows[0].name).toBe("보고서.hwp");
  });

  it("영문 머리글과 탭을 읽는다", () => {
    const p = parseInventory("File\tFormat\tYear\tSize (MB)\na.pdf\tpdf\t2020\t2");
    expect(p.ok).toBe(true);
    expect(p.delim).toBe("\t");
    expect(p.rows[0].formatRaw).toBe("pdf");
  });

  it("이름과 형식 열이 모두 없으면 header 오류", () => {
    expect(parseInventory("1,2,3\n4,5,6").error).toBe("header");
  });

  it("빈 입력은 empty", () => {
    expect(parseInventory("  \n").error).toBe("empty");
  });

  it("형식 칸이 비면 파일명 확장자에서 읽는다", () => {
    const p = parseInventory("파일명,생산연도\n사진.TIF,2020");
    expect(normalizeExt(p.rows[0].name, p.rows[0].formatRaw)).toBe("tiff");
  });
});

describe("형식 판정", () => {
  it("확장자 별칭을 하나로 모은다", () => {
    expect(normalizeExt("a.jpeg")).toBe("jpg");
    expect(normalizeExt("a.tif")).toBe("tiff");
    expect(normalizeExt("a.htm")).toBe("html");
    expect(normalizeExt("", "PDF/A")).toBe("pdfa");
  });

  it("PDF/A 표기를 PDF보다 안전하게 본다", () => {
    expect(formatInfo("pdf", "").tier).toBe(1);
    expect(formatInfo("pdf", "PDF/A 변환본").tier).toBe(0);
    expect(formatInfo("pdf", "PDF/A-2").key).toBe("pdfa");
  });

  it("위험 등급 — 한글 바이너리 3, 워드 97-2003 4, HWPX 1", () => {
    expect(formatInfo("hwp").tier).toBe(3);
    expect(formatInfo("doc").tier).toBe(4);
    expect(formatInfo("hwpx").tier).toBe(1);
    expect(formatInfo("pdfa").tier).toBe(0);
    expect(formatInfo("xyz")).toBeNull();
  });

  it("중요도와 보존기간을 읽는다", () => {
    expect(importanceOf("상", "영구")).toBe("high");
    expect(importanceOf("하", "5년")).toBe("low");
    expect(importanceOf("", "10년")).toBe("med");
    expect(importanceOf("", "1년")).toBe("low");
    expect(importanceOf("Medium", "")).toBe("med");
  });

  it("등급 이름", () => {
    expect(tierName(4, "ko")).toBe("매우 위험");
    expect(tierName(0, "en")).toBe("Open · stable");
  });
});

describe("표본 판정", () => {
  const busy = analyze(SAMPLE_BUSY_KO, { year: 2026 });
  const clean = analyze(SAMPLE_CLEAN_KO, { year: 2026 });

  it("손볼 곳이 많은 대장 — 73.4 C", () => {
    expect(busy.ok).toBe(true);
    expect(busy.score).toBe(73.4);
    expect(busy.grade).toBe("C");
    expect(busy.axes).toEqual({ format: 20.1, dependency: 19, age: 16.3, quality: 18 });
  });

  it("규모와 위험 파일 수", () => {
    expect(busy.stats.total).toBe(40);
    expect(busy.stats.families).toBe(15);
    expect(busy.stats.critical).toBe(14);
    expect(busy.stats.risky).toBe(7);
    expect(busy.stats.encrypted).toBe(2);
    expect(busy.stats.noChecksum).toBe(16);
    expect(busy.stats.oldest).toBe(2010);
    expect(busy.stats.totalMb).toBe(4246.4);
  });

  it("발견 항목이 모두 잡힌다", () => {
    expect(codes(busy)).toEqual(expect.arrayContaining([
      "critical_format", "risk_format", "unknown_format", "encrypted", "dependency",
      "media_risk", "missing_checksum", "duplicate_name", "missing_year", "missing_size",
    ]));
  });

  it("중복 이름과 알 수 없는 형식", () => {
    const dup = busy.files.filter((f) => f.qualityFlags.includes("dup_name"));
    expect(dup.length).toBe(4);
    expect(busy.files.filter((f) => f.qualityFlags.includes("unknown")).length).toBe(1);
  });

  it("이관 대기 첫 줄은 가장 위험하고 중요한 파일", () => {
    expect(busy.queue.length).toBe(12);
    expect(busy.queue[0].name).toBe("2018_민원DB.mdb");
    expect(busy.queue[0].priority).toBeGreaterThan(busy.queue[1].priority - 0.01);
  });

  it("잘 관리된 대장 — 96.8 A+, 발견 0", () => {
    expect(clean.score).toBe(96.8);
    expect(clean.grade).toBe("A+");
    expect(clean.findings.length).toBe(0);
    expect(clean.stats.critical).toBe(0);
    expect(clean.stats.noChecksum).toBe(0);
  });

  it("영문 표본도 같은 점수", () => {
    expect(analyze(SAMPLE_BUSY_EN, { year: 2026 }).score).toBe(73.4);
    expect(analyze(SAMPLE_CLEAN_EN, { year: 2026 }).score).toBe(96.8);
  });
});

describe("개별 규칙", () => {
  const head = "파일명,형식,생산연도,크기(MB),중요도,보존기간,매체,비고,체크섬\n";

  it("암호가 걸린 파일은 의존성 점수를 깎고 high 로 잡는다", () => {
    const r = analyze(head + "a.pdf,pdf,2020,2,상,영구,HDD,암호 설정,sha", { year: 2026 });
    expect(r.files[0].dependencyScore).toBe(10);
    expect(r.files[0].depHits).toContain("encrypt");
    expect(codes(r)).toContain("encrypted");
  });

  it("오래된 위험 형식은 노후 점수를 더 깎는다", () => {
    const old = analyze(head + "a.doc,doc,2005,2,상,영구,HDD,,sha", { year: 2026 });
    const young = analyze(head + "a.doc,doc,2024,2,상,영구,HDD,,sha", { year: 2026 });
    expect(old.files[0].ageScore).toBeLessThan(young.files[0].ageScore);
  });

  it("크기 단위를 MB 로 바꾼다", () => {
    const r = analyze(head + 'a.csv,csv,2020,"1,024KB",중,5년,HDD,,sha', { year: 2026 });
    expect(r.files[0].sizeMb).toBe(1);
  });

  it("잘못된 연도와 오래된 안전 형식을 잡는다", () => {
    const bad = analyze(head + "a.pdf,pdf,2099,2,중,5년,HDD,,sha", { year: 2026 });
    expect(bad.files[0].qualityFlags).toContain("bad_year");
    expect(codes(bad)).toContain("bad_year");
    const old = analyze(head + "a.tif,tif,2005,2,중,영구,HDD,,sha", { year: 2026 });
    expect(codes(old)).toContain("old_master");
  });

  it("중요도가 높은 파일이 이관 우선순위에서 앞선다", () => {
    const r = analyze(head + "a.pdf,pdf,2020,2,하,5년,HDD,,sha\nb.avi,avi,2020,2,상,영구,HDD,,sha", { year: 2026 });
    expect(r.queue[0].name).toBe("b.avi");
  });
});

describe("내보내기", () => {
  it("CSV 에 BOM 과 머리글", () => {
    const r = analyze(SAMPLE_BUSY_KO, { year: 2026 });
    const csv = toCsv(r, "ko");
    expect(csv.charCodeAt(0)).toBe(0xFEFF);
    expect(csv.split("\n")[0]).toContain("파일명");
    expect(csv.split("\n").length).toBe(42);
  });

  it("버전과 규칙 날짜", () => {
    expect(VERSION).toBe("1.0.0");
    expect(RULE_DATE).toBe("2026-12-09");
    expect(CURRENT_YEAR).toBe(2026);
  });
});
