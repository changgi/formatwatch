/*!
 * formatwatch.js — 파일 대장에서 형식의 수명과 이관 순서를 가린다.
 *
 * 판정 축(100점)
 *   형식 안전성 40 · 의존성 관리 20 · 노후 대응 20 · 대장 품질 20
 *
 * 형식 위험 등급은 이 도구가 정한 실무 기준이며, 근거가 되는 공개 표준
 * (PDF/A ISO 19005, OOXML ISO/IEC 29500, ODF ISO/IEC 26300, TIFF 6.0, FLAC 등)은
 * 화면과 보고서에 함께 적는다. 파일은 브라우저를 떠나지 않는다.
 */

export const VERSION = '1.0.0';
export const RULE_DATE = '2026-12-09';
export const CURRENT_YEAR = 2026;

export const TIERS = [
  { key: 'open', points: 40, ko: '개방·안정', en: 'Open · stable' },
  { key: 'standard', points: 32, ko: '사실상 표준', en: 'De facto standard' },
  { key: 'watch', points: 22, ko: '주의', en: 'Watch' },
  { key: 'risk', points: 12, ko: '위험', en: 'At risk' },
  { key: 'critical', points: 4, ko: '매우 위험', en: 'Critical' },
];

const D = (key, family, exts, tier, ko, en, whyKo, whyEn, actKo, actEn) => ({
  key, family, exts, tier, ko, en, whyKo, whyEn, actKo, actEn,
});

export const FORMATS = [
  D('pdfa', 'pdf', ['pdfa'], 0, 'PDF/A', 'PDF/A', 'ISO 19005 개방 표준 · 장기보존용', 'ISO 19005 open standard · built for long-term preservation', '현행 유지 · 5년 뒤 검증', 'Keep · verify in five years'),
  D('pdf', 'pdf', ['pdf'], 1, 'PDF', 'PDF', 'ISO 32000 개방 표준 · 다만 PDF/A가 아니면 글꼴·색이 흔들린다', 'ISO 32000 open standard · without PDF/A, fonts and colour can drift', 'PDF/A-2로 정규화하고 원본은 따로 보관', 'Normalise to PDF/A-2 and keep the original apart'),
  D('txt', 'text', ['txt', 'text'], 0, '일반 텍스트', 'Plain text', '문자만 남는 가장 단순한 형식', 'The simplest form: characters only', '현행 유지', 'Keep'),
  D('md', 'text', ['md', 'markdown'], 1, 'Markdown', 'Markdown', '평문이지만 렌더 규칙에 의존', 'Plain text, but depends on a renderer', '평문 사본과 함께 보관', 'Keep a plain-text copy alongside'),
  D('csv', 'data', ['csv'], 1, 'CSV', 'CSV', '값은 남지만 열 정의·코드표가 파일 밖에 있다', 'Values survive; column definitions and code lists live outside the file', '열 정의·코드표를 함께 대장에 붙인다', 'Attach column definitions and code lists'),
  D('xml', 'data', ['xml'], 1, 'XML', 'XML', '스키마가 있어야 읽힌다', 'Needs its schema to be read', '스키마(XSD)를 같은 묶음에 넣는다', 'Put the schema (XSD) in the same package'),
  D('json', 'data', ['json', 'jsonl', 'ndjson'], 1, 'JSON', 'JSON', '개방 형식 · 구조 정의가 밖에 있다', 'Open format · structure defined outside', '스키마를 같은 묶음에 넣는다', 'Include the schema in the package'),
  D('html', 'text', ['html', 'htm'], 2, 'HTML', 'HTML', '렌더러·외부 자원에 의존', 'Depends on a renderer and external assets', '자원을 묶은 단일 파일(WARC/PDF)로 남긴다', 'Capture as a self-contained WARC/PDF'),
  D('css', 'web', ['css', 'js', 'mjs'], 2, '웹 자원', 'Web asset', '단독으로는 화면을 재현하지 못한다', 'Cannot reproduce a screen on its own', '화면 캡처(WARC)와 함께 보관', 'Keep with a WARC capture'),
  D('tiff', 'image', ['tif', 'tiff'], 1, 'TIFF', 'TIFF', 'TIFF 6.0 · 무손실 마스터에 적합', 'TIFF 6.0 · suited to lossless masters', '압축 방식(LZW/무압축)을 대장에 적는다', 'Record the compression (LZW/none)'),
  D('png', 'image', ['png'], 1, 'PNG', 'PNG', 'ISO/IEC 15948 · 무손실', 'ISO/IEC 15948 · lossless', '현행 유지', 'Keep'),
  D('bmp', 'image', ['bmp'], 1, 'BMP', 'BMP', '단순하지만 용량이 크다', 'Simple but large', 'TIFF/PNG 마스터로 바꾼다', 'Convert to a TIFF/PNG master'),
  D('jpg', 'image', ['jpg', 'jpeg', 'jpe'], 2, 'JPEG', 'JPEG', '손실 압축 · 한 번 잃은 화소는 돌아오지 않는다', 'Lossy · lost pixels never come back', '무손실 마스터가 있는지 확인하고, 없으면 지금 만든다', 'Check for a lossless master; make one now if absent'),
  D('jp2', 'image', ['jp2', 'j2k'], 2, 'JPEG 2000', 'JPEG 2000', '개방 표준이나 뷰어 보급이 얕다', 'Open standard with thin viewer support', '접근용 JPEG와 마스터를 함께 둔다', 'Keep an access JPEG with the master'),
  D('gif', 'image', ['gif'], 2, 'GIF', 'GIF', '256색 · 움직임 외에는 열세', '256 colours · weak beyond animation', '정지 이미지는 PNG로 바꾼다', 'Convert stills to PNG'),
  D('svg', 'image', ['svg'], 2, 'SVG', 'SVG', '텍스트지만 글꼴·스크립트에 의존', 'Text, but depends on fonts and scripts', '글꼴을 윤곽선으로 바꿔 남긴다', 'Outline the fonts'),
  D('psd', 'edit', ['psd', 'psb'], 4, 'Photoshop', 'Photoshop', '독점 · 레이어는 전용 앱에서만 열린다', 'Proprietary · layers open only in the vendor app', '평면 TIFF/PDF/A 사본 + 작업 원본 격리', 'Flatten to TIFF/PDF/A and isolate the working file'),
  D('ai', 'edit', ['ai'], 4, 'Illustrator', 'Illustrator', '독점 · 버전에 따라 열리지 않는다', 'Proprietary · version-dependent', 'PDF/A 사본 + 원본 격리', 'PDF/A copy and isolate the original'),
  D('cdr', 'edit', ['cdr'], 4, 'CorelDRAW', 'CorelDRAW', '독점 · 뷰어가 좁다', 'Proprietary · narrow viewer support', 'PDF/A 사본 + 원본 격리', 'PDF/A copy and isolate the original'),
  D('indd', 'edit', ['indd', 'idml'], 4, 'InDesign', 'InDesign', '독점 · 글꼴·연결 파일에 의존', 'Proprietary · depends on fonts and linked files', 'PDF/A 사본 + 연결 파일 목록', 'PDF/A copy plus a linked-file list'),
  D('docx', 'doc', ['docx'], 1, 'Word (OOXML)', 'Word (OOXML)', 'ISO/IEC 29500 개방 표준', 'ISO/IEC 29500 open standard', '현행 유지 · PDF/A 사본 함께', 'Keep · with a PDF/A copy'),
  D('doc', 'doc', ['doc', 'dot'], 4, 'Word 97–2003', 'Word 97–2003', '바이너리 · 레이아웃 재현이 흔들린다', 'Binary · layout reproduces unreliably', 'OOXML 또는 PDF/A로 이관하고 원본은 격리', 'Migrate to OOXML or PDF/A and isolate the original'),
  D('rtf', 'doc', ['rtf'], 3, 'RTF', 'RTF', '개방형이나 구현마다 다르게 읽힌다', 'Open, but each implementation reads it differently', 'OOXML/PDF/A로 이관', 'Migrate to OOXML/PDF-A'),
  D('odt', 'office', ['odt', 'ods', 'odp', 'odg'], 1, 'OpenDocument', 'OpenDocument', 'ISO/IEC 26300 개방 표준', 'ISO/IEC 26300 open standard', '현행 유지 · PDF/A 사본 함께', 'Keep · with a PDF/A copy'),
  D('xlsx', 'sheet', ['xlsx'], 1, 'Excel (OOXML)', 'Excel (OOXML)', 'ISO/IEC 29500 · 수식은 값과 함께 남겨야 한다', 'ISO/IEC 29500 · keep values with formulas', '계산값(값 붙여넣기) 사본을 함께 둔다', 'Keep a values-only copy'),
  D('xls', 'sheet', ['xls'], 4, 'Excel 97–2003', 'Excel 97–2003', '바이너리 · 매크로·연결 참조가 숨는다', 'Binary · hides macros and external links', 'OOXML + 값 사본으로 이관', 'Migrate to OOXML with a values copy'),
  D('pptx', 'slide', ['pptx'], 1, 'PowerPoint (OOXML)', 'PowerPoint (OOXML)', 'ISO/IEC 29500', 'ISO/IEC 29500', '현행 유지 · PDF/A 사본 함께', 'Keep · with a PDF/A copy'),
  D('ppt', 'slide', ['ppt', 'pps'], 4, 'PowerPoint 97–2003', 'PowerPoint 97–2003', '바이너리 · 글꼴·영상 연결이 끊긴다', 'Binary · font and media links break', 'OOXML/PDF/A로 이관', 'Migrate to OOXML/PDF-A'),
  D('hwp', 'hwp', ['hwp'], 3, '한글 5.0 (바이너리)', 'Hangul 5.0 (binary)', '국내 표준이지만 독점 바이너리 · 뷰어 버전에 의존', 'A Korean standard, but proprietary binary tied to viewer versions', 'HWPX 변환본 + PDF/A 보존본, 원본은 유지', 'Convert to HWPX plus a PDF/A copy; keep the original'),
  D('hwpx', 'hwp', ['hwpx'], 1, '한글 (HWPX)', 'Hangul (HWPX)', 'OWPML 개방 표준', 'OWPML open standard', '현행 유지 · PDF/A 사본 함께', 'Keep · with a PDF/A copy'),
  D('hml', 'hwp', ['hml'], 2, '한글 XML', 'Hangul XML', 'XML이나 구조 문서가 드물다', 'XML, but the schema is rarely documented', 'HWPX/PDF-A 사본과 함께', 'Keep with an HWPX/PDF-A copy'),
  D('wav', 'audio', ['wav', 'wave'], 0, 'WAV (PCM)', 'WAV (PCM)', '비압축 선형 PCM · 가장 단순한 소리', 'Uncompressed linear PCM · the simplest sound', '현행 유지', 'Keep'),
  D('flac', 'audio', ['flac'], 0, 'FLAC', 'FLAC', '무손실 개방 형식', 'Lossless and open', '현행 유지', 'Keep'),
  D('mp3', 'audio', ['mp3'], 3, 'MP3', 'MP3', '손실 압축 · 원음이 남지 않는다', 'Lossy · the original sound is gone', 'WAV/FLAC 마스터가 있는지 확인', 'Check for a WAV/FLAC master'),
  D('aac', 'audio', ['aac', 'm4a'], 3, 'AAC/M4A', 'AAC/M4A', '손실 압축 · 컨테이너에 메타데이터 의존', 'Lossy · depends on container metadata', 'WAV/FLAC 마스터 확인', 'Check for a WAV/FLAC master'),
  D('ogg', 'audio', ['ogg', 'opus'], 2, 'Ogg/Opus', 'Ogg/Opus', '개방 형식 · 보급이 좁다', 'Open format with narrow support', 'WAV 마스터와 함께', 'Keep with a WAV master'),
  D('mp4', 'video', ['mp4', 'm4v'], 2, 'MP4 (H.264)', 'MP4 (H.264)', '사실상 표준 · 다만 손실 압축', 'De facto standard · but lossy', '편집 마스터(ProRes/FFV1)와 함께', 'Keep with an edit master (ProRes/FFV1)'),
  D('mov', 'video', ['mov', 'qt'], 3, 'QuickTime', 'QuickTime', '컨테이너가 넓고 코덱에 의존', 'Broad container, codec-dependent', 'MP4/FFV1으로 이관', 'Migrate to MP4/FFV1'),
  D('avi', 'video', ['avi'], 4, 'AVI', 'AVI', '코덱 목록이 파일 밖에 있다', 'Codec list lives outside the file', 'MP4(H.264) 또는 FFV1으로 이관', 'Migrate to MP4 (H.264) or FFV1'),
  D('wmv', 'video', ['wmv', 'asf'], 4, 'WMV/ASF', 'WMV/ASF', '독점 · 재생 환경이 사라졌다', 'Proprietary · the playback stack is gone', 'MP4(H.264)로 이관', 'Migrate to MP4 (H.264)'),
  D('mkv', 'video', ['mkv'], 3, 'Matroska', 'Matroska', '개방 컨테이너 · 코덱에 의존', 'Open container · codec-dependent', '코덱을 대장에 적고 MP4/FFV1 사본', 'Record codecs; keep MP4/FFV1 copy'),
  D('webm', 'video', ['webm'], 2, 'WebM', 'WebM', '개방 · 웹 배포용', 'Open · for web delivery', '편집 마스터와 함께', 'Keep with an edit master'),
  D('mpeg', 'video', ['mpg', 'mpeg', 'm2v', 'vob'], 4, 'MPEG-1/2', 'MPEG-1/2', 'DVD 시대 코덱 · 재생 환경이 좁아졌다', 'DVD-era codec with a shrinking player base', 'MP4/FFV1으로 이관', 'Migrate to MP4/FFV1'),
  D('mxf', 'video', ['mxf'], 3, 'MXF', 'MXF', '방송용 컨테이너 · 코덱·작업대장 필요', 'Broadcast container · needs codec and log', '코덱·타임코드 대장과 함께', 'Keep with codec and timecode logs'),
  D('zip', 'archive', ['zip'], 3, 'ZIP', 'ZIP', '압축 안의 파일이 대장에서 보이지 않는다', 'Files inside are invisible to the register', '풀어서 파일 단위로 대장에 올린다', 'Unpack and register file by file'),
  D('7z', 'archive', ['7z', 'rar'], 3, '7z/RAR', '7z/RAR', '독점 압축 · 해제 도구에 의존', 'Proprietary compression · depends on a tool', '풀어서 개방 형식으로 보관', 'Unpack into an open format'),
  D('tar', 'archive', ['tar', 'gz', 'tgz'], 2, 'TAR/GZ', 'TAR/GZ', '묶음은 단순하지만 내용 형식은 따로다', 'Simple wrapper; inner formats are separate', '묶음과 내용 형식을 함께 적는다', 'Record the wrapper and inner formats'),
  D('mdb', 'db', ['mdb', 'accdb'], 4, 'Access', 'Access', '독점 · 스키마·질의가 안에 갇힌다', 'Proprietary · schema and queries are trapped', 'CSV/SQLite 덤프 + 스키마 문서', 'CSV/SQLite dump plus schema notes'),
  D('dbf', 'db', ['dbf', 'dbt'], 3, 'dBASE', 'dBASE', '구형 · 코드페이지에 의존', 'Legacy · code-page dependent', 'CSV(UTF-8) 덤프 + 코드표', 'CSV (UTF-8) dump plus code table'),
  D('sqlite', 'db', ['sqlite', 'db'], 2, 'SQLite', 'SQLite', '개방 · 바이너리 한 파일', 'Open · a single binary file', '스키마 덤프를 함께', 'Keep a schema dump'),
  D('shp', 'gis', ['shp', 'shx', 'prj'], 3, 'Shapefile', 'Shapefile', '여러 부속 파일이 한 벌', 'A set of sidecar files', '부속 파일을 한 묶음으로 등록', 'Register the sidecars as one set'),
  D('kml', 'gis', ['kml', 'kmz', 'gpx'], 2, 'KML/GPX', 'KML/GPX', '개방 · 좌표계 표기가 밖에 있다', 'Open · CRS noted outside', '좌표계를 대장에 적는다', 'Record the coordinate system'),
  D('dwg', 'cad', ['dwg'], 4, 'AutoCAD', 'AutoCAD', '독점 · 버전이 곧 호환성', 'Proprietary · version is compatibility', 'DXF + PDF 사본', 'DXF plus a PDF copy'),
  D('dxf', 'cad', ['dxf'], 2, 'DXF', 'DXF', '교환용 · 일부 객체가 빠진다', 'Exchange format · some objects drop', 'PDF 사본과 함께', 'Keep with a PDF copy'),
  D('epub', 'ebook', ['epub'], 2, 'EPUB', 'EPUB', '개방 · 렌더러에 의존', 'Open · renderer-dependent', 'PDF/A 사본과 함께', 'Keep with a PDF/A copy'),
  D('mobi', 'ebook', ['mobi', 'azw', 'azw3'], 3, 'Kindle', 'Kindle', '독점 · DRM이 붙기 쉽다', 'Proprietary · often DRM-locked', 'EPUB/PDF-A 사본 확인', 'Check for an EPUB/PDF-A copy'),
  D('ttf', 'font', ['ttf', 'otf', 'woff', 'woff2'], 3, '글꼴', 'Font', '라이선스와 렌더링 환경에 의존', 'Depends on licence and rendering stack', '사용 조건을 대장에 적고 문서는 윤곽선으로', 'Record licence terms; outline in documents'),
  D('exe', 'binary', ['exe', 'dll', 'bin', 'iso'], 4, '실행·이미지', 'Executable/image', '실행 환경이 사라지면 열 수 없다', 'Unopenable once the runtime is gone', '실행 화면을 캡처하고 환경을 문서화', 'Capture the screen and document the environment'),
  D('swf', 'binary', ['swf', 'fla'], 4, 'Flash', 'Flash', '지원 종료 · 재생기 없음', 'End of support · no player', '영상 캡처 + 원본 격리', 'Video capture plus isolated original'),
  D('py', 'code', ['py', 'r', 'js', 'sh', 'sql', 'ipynb'], 2, '코드·노트북', 'Code/notebook', '실행 환경·패키지 버전에 의존', 'Depends on runtime and package versions', '환경 파일(requirements)과 함께', 'Keep with the environment file'),
];

const EXT_MAP = new Map();
for (const def of FORMATS) {
  for (const ext of def.exts) if (!EXT_MAP.has(ext)) EXT_MAP.set(ext, def);
}
// dbf는 dBASE가 우선이다(Shapefile 부속은 .shp 묶음으로 판정).
EXT_MAP.set('dbf', FORMATS.find((f) => f.key === 'dbf'));

export const IMPORTANCE = {
  high: { ko: '상', en: 'High', weight: 3 },
  med: { ko: '중', en: 'Medium', weight: 2 },
  low: { ko: '하', en: 'Low', weight: 1 },
};

export function normalizeExt(name, formatCell) {
  let raw = String(formatCell || '').trim().toLowerCase();
  raw = raw.replace(/^\./, '').replace(/\s+/g, '');
  if (!raw && name) {
    const base = String(name).trim().toLowerCase().replace(/^.*[\\/]/, '');
    const parts = base.split('.');
    if (parts.length > 1) raw = parts.pop();
  }
  const aliases = {
    jpeg: 'jpg', jpe: 'jpg', tif: 'tiff', htm: 'html', markdown: 'md', text: 'txt',
    wave: 'wav', m4a: 'm4a', qt: 'mov', m4v: 'mp4', mpg: 'mpeg', m2v: 'mpeg', vob: 'mpeg',
    pps: 'ppt', dot: 'doc', psb: 'psd', azw3: 'mobi', ndjson: 'jsonl', tgz: 'gz',
    'pdf/a': 'pdfa', 'pdfa-1': 'pdfa', 'pdfa-2': 'pdfa', 'pdf/a-1': 'pdfa', 'pdf/a-2': 'pdfa',
  };
  return aliases[raw] || raw;
}

export function formatInfo(ext, note = '') {
  const e = String(ext || '').toLowerCase();
  if (e === 'pdf' && /pdf\s*\/?\s*a|pdfa/i.test(note)) return FORMATS.find((f) => f.key === 'pdfa');
  return EXT_MAP.get(e) || null;
}

/* ── CSV ─────────────────────────────────────────────────── */

export function detectDelimiter(line) {
  const counts = [
    [',', (line.match(/,/g) || []).length],
    ['\t', (line.match(/\t/g) || []).length],
    [';', (line.match(/;/g) || []).length],
  ].sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

export function splitLine(line, delim) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i += 1; }
      else quoted = !quoted;
    } else if (ch === delim && !quoted) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const norm = (s) => String(s || '').toLowerCase().replace(/[\s_()[\].-]/g, '');

const COLUMNS = {
  name: ['파일명', '파일', '이름', 'name', 'file', 'filename'],
  format: ['형식', '확장자', '포맷', 'format', 'ext', 'type'],
  year: ['생산연도', '연도', '생산년도', '작성연도', 'year', 'created', 'createdyear'],
  size: ['크기', '용량', 'size', 'mb', 'filesize'],
  importance: ['중요도', '등급', '중요등급', 'importance', 'priority', 'criticality'],
  retention: ['보존기간', '보존', 'retention', 'retentionperiod'],
  media: ['매체', '보관매체', 'media', 'carrier'],
  note: ['비고', '참고', '메모', 'note', 'memo', 'remarks'],
  checksum: ['체크섬', '해시', 'sha256', 'checksum', 'hash'],
};

function findColumns(header) {
  const map = {};
  const normalized = header.map(norm);
  for (const [key, aliases] of Object.entries(COLUMNS)) {
    const set = aliases.map(norm);
    let idx = normalized.findIndex((h) => set.includes(h));
    if (idx < 0) idx = normalized.findIndex((h) => set.some((a) => a.length > 1 && h.includes(a)));
    if (idx >= 0) map[key] = idx;
  }
  return map;
}

export function parseInventory(text) {
  const raw = String(text || '').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const lines = raw.split('\n');
  const firstIdx = lines.findIndex((l) => l.trim());
  if (firstIdx < 0) return { ok: false, error: 'empty' };
  const delim = detectDelimiter(lines[firstIdx]);
  const header = splitLine(lines[firstIdx], delim);
  const cols = findColumns(header);
  if (cols.name == null && cols.format == null) return { ok: false, error: 'header', header };
  const rows = [];
  for (let i = firstIdx + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cells = splitLine(lines[i], delim);
    const get = (k) => (cols[k] == null ? '' : String(cells[cols[k]] == null ? '' : cells[cols[k]]).trim());
    rows.push({
      line: i + 1,
      name: get('name'),
      formatRaw: get('format'),
      yearRaw: get('year'),
      sizeRaw: get('size'),
      importanceRaw: get('importance'),
      retentionRaw: get('retention'),
      mediaRaw: get('media'),
      note: get('note'),
      checksumRaw: get('checksum'),
    });
  }
  return { ok: true, header, cols, rows, delim };
}

const num = (v) => {
  const s = String(v || '').replace(/,/g, '').trim();
  if (!s) return null;
  const m = /([\d.]+)\s*(gb|g|mb|m|kb|k|b)?/i.exec(s);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return null;
  const unit = (m[2] || 'mb').toLowerCase();
  if (unit.startsWith('g')) return n * 1024;
  if (unit.startsWith('k')) return n / 1024;
  if (unit === 'b') return n / 1024 / 1024;
  return n;
};

export function importanceOf(raw, retention) {
  const v = norm(raw);
  if (/^(상|높음|high|h)$/.test(v)) return 'high';
  if (/^(하|낮음|low|l)$/.test(v)) return 'low';
  if (/^(중|보통|medium|m)$/.test(v)) return 'med';
  const rr = norm(retention);
  if (/영구|준영구|permanent/.test(rr)) return 'high';
  if (/30년|20년|30years|20years/.test(rr)) return 'high';
  if (/10년|10years/.test(rr)) return 'med';
  if (/5년|3년|1년|5years|3years|1year/.test(rr)) return 'low';
  return 'med';
}

const FAMILY_LABELS = {
  pdf: { ko: 'PDF', en: 'PDF' },
  text: { ko: '텍스트', en: 'Text' },
  data: { ko: '데이터', en: 'Data' },
  web: { ko: '웹 자원', en: 'Web asset' },
  image: { ko: '이미지', en: 'Image' },
  edit: { ko: '편집 원본', en: 'Working file' },
  doc: { ko: '워드 문서', en: 'Word document' },
  office: { ko: '오피스', en: 'Office' },
  sheet: { ko: '스프레드시트', en: 'Spreadsheet' },
  slide: { ko: '프레젠테이션', en: 'Presentation' },
  hwp: { ko: '한글', en: 'Hangul' },
  audio: { ko: '음성', en: 'Audio' },
  video: { ko: '영상', en: 'Video' },
  archive: { ko: '압축', en: 'Archive' },
  db: { ko: '데이터베이스', en: 'Database' },
  gis: { ko: '공간정보', en: 'Geospatial' },
  cad: { ko: '설계', en: 'CAD' },
  ebook: { ko: '전자책', en: 'E-book' },
  font: { ko: '글꼴', en: 'Font' },
  binary: { ko: '실행·이미지', en: 'Executable' },
  code: { ko: '코드', en: 'Code' },
  unknown: { ko: '미확인', en: 'Unidentified' },
};

const NOTE_PATTERNS = [
  { key: 'encrypt', re: /암호|비밀번호|패스워드|password|encrypt|locked|잠금/i, penalty: 10 },
  { key: 'drm', re: /drm|저작권 보호|라이선스 잠금/i, penalty: 8 },
  { key: 'macro', re: /매크로|macro|vba/i, penalty: 6 },
  { key: 'link', re: /연결|링크|참조|linked|external|참조파일/i, penalty: 5 },
  { key: 'viewer', re: /뷰어|전용|viewer|proprietary|전용앱/i, penalty: 4 },
  { key: 'font', re: /폰트|글꼴|font/i, penalty: 3 },
];

/* ── 판정 ─────────────────────────────────────────────────── */

function gradeFor(score) {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'B+';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

export function analyze(text, opts = {}) {
  const parsed = parseInventory(text);
  if (!parsed.ok) return parsed;
  if (!parsed.rows.length) return { ok: false, error: 'norows' };
  const year = Number(opts.year) || CURRENT_YEAR;
  const strict = !!opts.strict;

  const names = new Map();
  for (const r of parsed.rows) {
    const n = norm(r.name);
    if (n) names.set(n, (names.get(n) || 0) + 1);
  }

  const files = [];
  for (const r of parsed.rows) {
    const ext = normalizeExt(r.name, r.formatRaw);
    const info = formatInfo(ext, r.note);
    const tier = info ? Math.min(4, info.tier + (strict ? 1 : 0)) : 4;
    const imp = importanceOf(r.importanceRaw, r.retentionRaw);
    const weight = IMPORTANCE[imp].weight;
    const yearNum = /^\d{4}$/.test(String(r.yearRaw).trim()) ? Number(String(r.yearRaw).trim()) : null;
    const badYear = r.yearRaw !== '' && (yearNum == null || yearNum < 1940 || yearNum > year + 1);
    const age = yearNum == null ? 0 : Math.max(0, year - yearNum);
    const sizeMb = num(r.sizeRaw);
    const note = String(r.note || '');
    const depHits = NOTE_PATTERNS.filter((p) => p.re.test(note));
    const media = String(r.mediaRaw || '');

    const formatScore = TIERS[tier].points;
    const depPenalty = Math.min(20, depHits.reduce((s, p) => s + p.penalty, 0));
    const dependencyScore = Math.max(0, 20 - depPenalty);
    let agePenalty = tier >= 3 ? Math.min(14, Math.max(0, age - 3) * 1.2) : Math.min(8, Math.max(0, age - 10) * 0.5);
    if (/cd|dvd|시디|디브이디|플로피|floppy|외장/i.test(media)) agePenalty += 2;
    const ageScore = Math.max(0, 20 - agePenalty);

    let quality = 20;
    const qualityFlags = [];
    if (!info) { quality -= 6; qualityFlags.push('unknown'); }
    if (yearNum == null) { quality -= 4; qualityFlags.push('no_year'); }
    if (badYear) { quality -= 3; qualityFlags.push('bad_year'); }
    if (sizeMb == null) { quality -= 3; qualityFlags.push('no_size'); }
    if (!r.checksumRaw) { quality -= 4; qualityFlags.push('no_checksum'); }
    if (r.name && names.get(norm(r.name)) > 1) { quality -= 3; qualityFlags.push('dup_name'); }
    if (!r.name) { quality -= 4; qualityFlags.push('no_name'); }
    if (String(r.name || '').length > 100) { quality -= 2; qualityFlags.push('long_name'); }
    const qualityScore = Math.max(0, quality);

    const total = formatScore + dependencyScore + ageScore + qualityScore;
    const priority = weight * (100 - total) * (1 + age / 40) * (tier >= 3 ? 1.25 : 1);

    files.push({
      line: r.line,
      name: r.name || '(이름 없음)',
      ext: ext || '?',
      family: info ? info.family : 'unknown',
      label: info ? info.ko : (ext ? ext.toUpperCase() : '?'),
      labelEn: info ? info.en : (ext ? ext.toUpperCase() : '?'),
      tier,
      tierKey: TIERS[tier].key,
      importance: imp,
      weight,
      year: yearNum,
      age,
      sizeMb: sizeMb == null ? null : Math.round(sizeMb * 10) / 10,
      media,
      note,
      depHits: depHits.map((p) => p.key),
      formatScore,
      dependencyScore,
      ageScore,
      qualityScore,
      qualityFlags,
      total: Math.round(total * 10) / 10,
      priority: Math.round(priority * 10) / 10,
      action: info ? info.actKo : '시그니처로 형식을 확인하고 대장에 등록',
      actionEn: info ? info.actEn : 'Identify the signature and register it',
    });
  }

  const wsum = (key) => {
    const den = files.reduce((s, f) => s + f.weight, 0) || 1;
    return files.reduce((s, f) => s + f[key] * f.weight, 0) / den;
  };
  const axes = {
    format: Math.round(wsum('formatScore') * 10) / 10,
    dependency: Math.round(wsum('dependencyScore') * 10) / 10,
    age: Math.round(wsum('ageScore') * 10) / 10,
    quality: Math.round(wsum('qualityScore') * 10) / 10,
  };
  const score = Math.round((axes.format + axes.dependency + axes.age + axes.quality) * 10) / 10;
  const grade = gradeFor(score);
  const band = score >= 95 ? 'ready' : score >= 80 ? 'partial' : 'poor';

  const rowsWith = (pred) => files.filter(pred);
  const findings = [];
  const push = (code, severity, rows, data = {}) => {
    if (!rows.length) return;
    findings.push({ code, severity, rows: rows.map((f) => f.line), data: { n: rows.length, ...data } });
  };

  const critical = rowsWith((f) => f.tier === 4);
  const critFamilies = [...new Set(critical.map((f) => f.label))];
  push('critical_format', 'high', critical, {
    families: critFamilies.slice(0, 5),
    familiesEn: [...new Set(critical.map((f) => f.labelEn))].slice(0, 5),
    share: Math.round((critical.length / files.length) * 100),
  });
  const risky = rowsWith((f) => f.tier === 3);
  push('risk_format', 'med', risky, {
    families: [...new Set(risky.map((f) => f.label))].slice(0, 5),
    familiesEn: [...new Set(risky.map((f) => f.labelEn))].slice(0, 5),
  });
  push('unknown_format', 'high', rowsWith((f) => f.qualityFlags.includes('unknown')));
  push('encrypted', 'high', rowsWith((f) => f.depHits.includes('encrypt') || f.depHits.includes('drm')));
  push('dependency', 'med', rowsWith((f) => f.depHits.some((k) => ['macro', 'link', 'viewer', 'font'].includes(k))));
  push('media_risk', 'med', rowsWith((f) => /cd|dvd|시디|디브이디|플로피|floppy|외장/i.test(f.media)));
  push('missing_checksum', 'med', rowsWith((f) => f.qualityFlags.includes('no_checksum')));
  push('duplicate_name', 'med', rowsWith((f) => f.qualityFlags.includes('dup_name')));
  push('missing_year', 'low', rowsWith((f) => f.qualityFlags.includes('no_year')));
  push('bad_year', 'med', rowsWith((f) => f.qualityFlags.includes('bad_year')));
  push('missing_size', 'low', rowsWith((f) => f.qualityFlags.includes('no_size')));
  push('old_master', 'low', rowsWith((f) => f.tier <= 2 && f.age >= 15));

  const familyMap = new Map();
  for (const f of files) {
    const fl = FAMILY_LABELS[f.family] || { ko: f.family, en: f.family };
    const cur = familyMap.get(f.family) || { key: f.family, label: fl.ko, labelEn: fl.en, n: 0, weighted: 0, tiers: {}, years: [] };
    cur.n += 1;
    cur.weighted += f.weight;
    cur.tiers[f.tier] = (cur.tiers[f.tier] || 0) + 1;
    if (f.year) cur.years.push(f.year);
    familyMap.set(f.family, cur);
  }
  const families = [...familyMap.values()].map((f) => {
    const worst = Math.max(...Object.keys(f.tiers).map(Number));
    return { ...f, worst, minYear: f.years.length ? Math.min(...f.years) : null, avgTier: Math.round(Object.entries(f.tiers).reduce((s, [k, n]) => s + Number(k) * n, 0) / f.n * 10) / 10 };
  }).sort((a, b) => b.n - a.n || b.worst - a.worst);

  const concentration = families.filter((f) => f.n / files.length >= 0.4 && f.worst >= 3);
  if (concentration.length) {
    findings.push({
      code: 'concentration', severity: 'high',
      rows: files.filter((f) => f.family === concentration[0].key).map((f) => f.line),
      data: {
        n: concentration[0].n,
        family: concentration[0].label,
        familyEn: concentration[0].labelEn,
        share: Math.round((concentration[0].n / files.length) * 100),
      },
    });
  }

  const queue = [...files].filter((f) => f.total < 100).sort((a, b) => b.priority - a.priority).slice(0, 12);

  const counts = { high: 0, med: 0, low: 0 };
  for (const f of findings) counts[f.severity] += 1;

  const years = files.map((f) => f.year).filter(Boolean);
  const totalMb = files.reduce((s, f) => s + (f.sizeMb || 0), 0);

  return {
    ok: true,
    files,
    families,
    queue,
    axes,
    score,
    grade,
    band,
    findings,
    counts,
    stats: {
      total: files.length,
      families: families.length,
      critical: critical.length,
      risky: risky.length,
      encrypted: rowsWith((f) => f.depHits.includes('encrypt') || f.depHits.includes('drm')).length,
      noChecksum: rowsWith((f) => f.qualityFlags.includes('no_checksum')).length,
      oldest: years.length ? Math.min(...years) : null,
      newest: years.length ? Math.max(...years) : null,
      totalMb: Math.round(totalMb * 10) / 10,
      weighted: files.reduce((s, f) => s + f.weight, 0),
      ruleDate: RULE_DATE,
    },
  };
}

export function tierName(tier, lang = 'ko') {
  const t = TIERS[tier] || TIERS[4];
  return t[lang === 'en' ? 'en' : 'ko'];
}

export function toCsv(result, lang = 'ko') {
  const en = lang === 'en';
  const head = en
    ? ['File', 'Format', 'Family', 'Tier', 'Importance', 'Year', 'Size (MB)', 'Format /40', 'Dependency /20', 'Age /20', 'Register /20', 'Score', 'Action']
    : ['파일명', '형식', '계열', '위험 등급', '중요도', '생산연도', '크기(MB)', '형식/40', '의존성/20', '노후/20', '대장/20', '점수', '권장 조치'];
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const lines = [head.join(',')];
  for (const f of result.files) {
    lines.push([
      f.name, en ? f.labelEn : f.label, f.family, tierName(f.tier, en ? 'en' : 'ko'), IMPORTANCE[f.importance][en ? 'en' : 'ko'],
      f.year || '', f.sizeMb == null ? '' : f.sizeMb, f.formatScore, f.dependencyScore, f.ageScore, f.qualityScore, f.total, en ? f.actionEn : f.action,
    ].map(esc).join(','));
  }
  return '\uFEFF' + lines.join('\n') + '\n';
}
