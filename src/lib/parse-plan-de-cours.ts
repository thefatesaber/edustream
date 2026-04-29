import { readFileSync } from 'fs';
import type { Deadline } from './store';

// ─── Session start date ─────────────────────────────────────────────────────

/** Known session start dates (first day of classes). */
const KNOWN_SESSION_STARTS: Record<string, Date> = {
  'hiver-2026': new Date(2026, 0, 26), // January 26, 2026
};

/**
 * Return the Nth occurrence of `dayOfWeek` in a given month.
 * dayOfWeek: 0 = Sunday, 1 = Monday, …, 6 = Saturday.
 */
function nthDayOfMonth(year: number, month: number, dayOfWeek: number, nth: number): Date {
  const first = new Date(year, month, 1);
  const diff = (dayOfWeek - first.getDay() + 7) % 7;
  return new Date(year, month, 1 + diff + (nth - 1) * 7);
}

/**
 * Return the Monday of the first week of classes for a CEGEP session.
 * Uses known dates when available, otherwise falls back to heuristics:
 *  - Hiver  → 4th Monday of January
 *  - Automne → last Monday of August
 */
function getSessionStart(session: string, year: number): Date {
  const normalised = session.toLowerCase().replace(/[éè]/g, 'e');
  const key = `${normalised}-${year}`;
  if (KNOWN_SESSION_STARTS[key]) return KNOWN_SESSION_STARTS[key];

  if (/hiver/i.test(session)) {
    return nthDayOfMonth(year, 0, 1, 4); // 4th Monday of January
  }
  if (/automne/i.test(session)) {
    const aug31 = new Date(year, 7, 31);
    const day = aug31.getDay();
    const offset = day === 0 ? 6 : day - 1;
    return new Date(year, 7, 31 - offset);
  }
  return new Date(year, 0, 20);
}

// ─── Week-number → calendar-date mapping ─────────────────────────────────────

function buildWeekMap(sessionStart: Date, relacheAfterWeek: number): Map<number, Date> {
  const map = new Map<number, Date>();
  const d = sessionStart.getDay();
  const monday = new Date(sessionStart);
  monday.setDate(monday.getDate() - ((d + 6) % 7));

  const cur = new Date(monday);
  for (let week = 1; week <= 16; week++) {
    map.set(week, new Date(cur));
    cur.setDate(cur.getDate() + 7);
    if (week === relacheAfterWeek) {
      cur.setDate(cur.getDate() + 7);
    }
  }
  return map;
}

function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ─── Detect relâche position ─────────────────────────────────────────────────

function detectRelacheWeek(text: string): number {
  const calIdx = text.search(/\nCALENDRIER/i);
  if (calIdx < 0) return 7;
  const calText = text.slice(calIdx);
  const relIdx = calText.search(/rel[aâ]che/i);
  if (relIdx < 0) return 7;
  const before = calText.slice(0, relIdx);
  const weekNums = [...before.matchAll(/(?:^|\n)\s*0?(\d{1,2})\s/gm)];
  if (weekNums.length > 0) {
    const w = parseInt(weekNums[weekNums.length - 1][1]);
    if (w >= 5 && w <= 10) return w;
  }
  return 7;
}

// ─── Evaluation extraction from PDF text ─────────────────────────────────────

interface RawEval {
  title: string;
  week: number;
  weight: string;
}

function extractEvaluations(text: string): RawEval[] {
  const evals: RawEval[] = [];
  const seen = new Set<string>();

  function add(title: string, week: number, weight: string) {
    title = title.replace(/\s+/g, ' ').trim();
    title = title.replace(/^\d+\s+/, '');
    if (title.length > 0) title = title[0].toUpperCase() + title.slice(1);
    if (!title || title.length < 3 || week < 1 || week > 16) return;
    const key = `w${week}:${title.toLowerCase().slice(0, 40)}`;
    if (seen.has(key)) return;
    seen.add(key);
    evals.push({ title, week, weight });
  }

  // ── Find the ACTUAL SOMMATIVE section (skip table of contents) ─────────
  // The real section header is on its own line in all-caps or starts a block.
  const sommMatch = text.match(/\nSOMMA(?:TIVE|TIVES)\s*(?:\([^)]*\))?\n/);
  const sommIdx = sommMatch ? text.indexOf(sommMatch[0]) : -1;
  const sommEndRe = /\n\s*(?:CALENDRIER|ACTIVIT[ÉE]|MODALIT[ÉE]|R[ÈE]GLES)/i;
  const sommSlice = sommIdx >= 0 ? text.slice(sommIdx) : '';
  const sommEndMatch = sommSlice.search(sommEndRe);
  const sommText = sommIdx >= 0
    ? text.slice(sommIdx, sommEndMatch > 0 ? sommIdx + sommEndMatch : sommIdx + 4000)
    : '';

  // Normalize: join continuation lines
  const normSomm = sommText
    .replace(/\n(?=[a-zà-ü])/g, ' ')
    .replace(/\n(?=Semaine)/gi, ' ')
    .replace(/\n(?=semaine)/g, ' ');

  // ── Pattern A: Prose – "N examen/lab … (XX%) … semaine N" ──────────────
  for (const m of normSomm.matchAll(
    /(\d+)\s+((?:examen|[ée]preuve)\s+[\w\sÀ-ÿ''\u2019-]{0,60}?)\((\d+)\s*%\)[^.]*?(?:à la\s+)?semaine\s+(\d+)/gi
  )) {
    add(m[2].trim(), parseInt(m[4]), m[3] + '%');
  }

  // ── Pattern B: Multi-week – "N labs (semaines X, Y, Z … total XX%)" ────
  for (const m of normSomm.matchAll(
    /(\d+)\s+((?:laboratoire|travail|tp)\w*[\w\s]*?)\(semaines?\s+([\d,\s]+(?:et\s+\d+)?)[^)]*?(\d+)\s*%\)/gi
  )) {
    const base = m[2].trim();
    const totalW = parseInt(m[4]);
    const weeks = (m[3].match(/\d+/g) ?? []).map(Number);
    const per = weeks.length > 0 ? Math.round(totalW / weeks.length) : totalW;
    for (const w of weeks) {
      add(base, w, per + '%');
    }
  }

  // ── Pattern C: Table row – "Name XX % Semaine N [Semaine M]" ───────────
  for (const line of normSomm.split('\n')) {
    // Skip header rows and non-evaluation lines
    if (/^[ÉE]valuation\s+%/i.test(line.trim())) continue;
    if (/^Toutes les/i.test(line.trim())) continue;

    const tm = line.match(
      /^([A-ZÀ-Ü\u00C0-\u017F].+?)\s+(\d+)\s*%\s+(.*?(?:Semaine|semaine).*)/i
    );
    if (!tm) continue;

    const title = tm[1].trim().replace(/\s*[-–—]\s*$/, '').replace(/\s{2,}/g, ' ');
    const weight = tm[2] + '%';
    const rest = tm[3];

    // Collect all "Semaine N" — use the LAST one (deadline date)
    const wNums = [...rest.matchAll(/[Ss]emaine\s+(\d+)/g)].map(wm => parseInt(wm[1]));
    if (wNums.length > 0) {
      add(title, wNums[wNums.length - 1], weight);
    }

    // "Semaine d'évaluation commune" → week 16
    if (/[ée]valuation\s+commune/i.test(rest)) {
      add(title, 16, weight);
    }
  }

  // ── Pattern D: Calendar fallback (only if nothing found above) ─────────
  if (evals.length === 0) {
    const calMatch = text.match(/\nCALENDRIER DU COURS\n/i);
    const calIdx = calMatch ? text.indexOf(calMatch[0]) : -1;
    if (calIdx >= 0) {
      const calEnd = text.slice(calIdx).search(/\n\s*(?:\*Le calendrier|ACTIVIT[ÉE]|MODALIT[ÉE])/i);
      const calText = calEnd > 0
        ? text.slice(calIdx, calIdx + calEnd)
        : text.slice(calIdx, calIdx + 5000);

      let currentWeek = 0;
      for (const line of calText.split('\n')) {
        const wm = line.match(/^\s*(\d{1,2})\s/);
        if (wm) currentWeek = parseInt(wm[1]);
        if (currentWeek < 1) continue;

        for (const em of line.matchAll(
          /((?:Examen\s+(?:sommatif|synth[èe]se|final|\d+)|Laboratoire[\w\s]*?|Travail\s+pratique[\w\s]*?|Remise[\w\s]*?|[ÉE]valuation\s+synth[èe]se[\w\s-]*?|Volet\s+[A-C][\w\s]*)(?:\((\d+)\s*%\))?)/gi
        )) {
          const t = em[1].trim();
          const w = em[2] ? em[2] + '%' : '';
          if (/^Exercice|formatif/i.test(t)) continue;
          if (t.length > 5) add(t, currentWeek, w);
        }
      }
    }
  }

  return evals;
}

// ─── PDF text extraction using pdf-parse v2 ──────────────────────────────────

async function extractTextFromPDF(pdfPath: string): Promise<string> {
  const { PDFParse } = await import('pdf-parse');
  const buf = readFileSync(pdfPath);
  const parser = new PDFParse(new Uint8Array(buf));
  const result = await parser.getText();
  return (result as { pages: { text: string }[] }).pages.map((p: { text: string }) => p.text).join('\n');
}

// ─── Main export ─────────────────────────────────────────────────────────────

export async function extractDeadlinesFromPlanDeCours(
  pdfPath: string,
  courseCode: string,
  courseName: string,
): Promise<Deadline[]> {
  let text: string;
  try {
    text = await extractTextFromPDF(pdfPath);
  } catch (err) {
    console.error(`[plan-de-cours] PDF read/parse error for ${pdfPath}:`, err);
    return [];
  }

  // Detect session (e.g. "Hiver 2026")
  const sessionMatch = text.match(/(Hiver|Automne|[ÉE]t[ée])\s+(\d{4})/i);
  if (!sessionMatch) {
    console.warn(`[plan-de-cours] No session detected in ${pdfPath}`);
    return [];
  }

  const sessionStart = getSessionStart(sessionMatch[1], parseInt(sessionMatch[2]));
  const relacheWeek = detectRelacheWeek(text);
  const weekMap = buildWeekMap(sessionStart, relacheWeek);

  const rawEvals = extractEvaluations(text);
  if (rawEvals.length === 0) {
    console.warn(`[plan-de-cours] No evaluations found in ${pdfPath}`);
    return [];
  }

  const ts = Date.now();
  return rawEvals
    .map((ev, i): Deadline | null => {
      const monday = weekMap.get(ev.week);
      if (!monday) return null;

      // Use Friday of the week as the due date
      const friday = new Date(monday);
      friday.setDate(friday.getDate() + 4);

      const weightSuffix = ev.weight ? ` (${ev.weight})` : '';

      return {
        id: `plan_${courseCode.replace(/\W/g, '')}_w${ev.week}_${i}_${ts}`,
        title: `${ev.title}${weightSuffix}`,
        dueDate: toISO(friday),
        course: courseName,
        done: false,
      };
    })
    .filter((d): d is Deadline => d !== null);
}
