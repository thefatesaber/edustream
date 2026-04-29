import { chromium, type Frame } from 'playwright';
import { sessions, cleanupSessions } from './sessions';
import type { Course, ScheduleEvent, Deadline, OmnivoxDocument } from './types';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

const BASE = 'https://cstj.omnivox.ca';
const COOKIES_PATH = join(homedir(), '.edustream-omnivox-cookies.json');

function loadSavedCookies(): object[] {
  try { return JSON.parse(readFileSync(COOKIES_PATH, 'utf8')) as object[]; }
  catch { return []; }
}

function saveCookies(cookies: object[]) {
  try { writeFileSync(COOKIES_PATH, JSON.stringify(cookies)); } catch { /* ignore */ }
}

// ─── Data mapping helpers ─────────────────────────────────────────────────────

const COURSE_STYLES = [
  { color: 'from-violet-100 to-purple-200', iconColor: 'text-violet-600', icon: 'code' },
  { color: 'from-teal-100 to-cyan-200', iconColor: 'text-teal-600', icon: 'biotech' },
  { color: 'from-blue-100 to-indigo-200', iconColor: 'text-indigo-600', icon: 'calculate' },
  { color: 'from-orange-100 to-amber-200', iconColor: 'text-orange-600', icon: 'web' },
  { color: 'from-sky-100 to-blue-200', iconColor: 'text-sky-600', icon: 'rocket_launch' },
  { color: 'from-pink-100 to-rose-200', iconColor: 'text-pink-600', icon: 'translate' },
  { color: 'from-amber-100 to-orange-200', iconColor: 'text-amber-700', icon: 'auto_stories' },
  { color: 'from-indigo-100 to-blue-200', iconColor: 'text-indigo-700', icon: 'grid_on' },
];

function inferCategory(name: string): string {
  const l = name.toLowerCase();
  if (/chimi|physi|biolog|nature|sciences de la/.test(l)) return 'SCIENCES';
  if (/programm|inform|réseau|web|logiciel|base de données|génie log|objets connect|iot|électronique/.test(l)) return 'COMPUTER_SCIENCE';
  if (/math|calcul|algèbre|statistique|probabilité|nombre/.test(l)) return 'MATHEMATICS';
  if (/anglais|français|littérature|langue|communication/.test(l)) return 'LANGUAGES';
  return 'HUMANITIES';
}

function buildCourse(name: string, idx: number): Course {
  const style = COURSE_STYLES[idx % COURSE_STYLES.length];
  const codeMatch = name.match(/^(\d{3}-[A-Za-z0-9]{2,4}-[A-Za-z0-9]{2,4})/);
  return {
    id: `omnivox_${idx}_${Date.now()}`,
    name,
    category: inferCategory(name),
    description: 'Cours importé depuis Omnivox CSTJ.',
    nextTopic: 'À définir',
    progress: 0,
    totalModules: 10,
    completedModules: 0,
    icon: style.icon,
    color: style.color,
    iconColor: style.iconColor,
    badgeColor: 'bg-secondary-container text-on-secondary-container',
    courseCode: codeMatch?.[1] || '',
  };
}

const EVENT_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

// ─── Background scraping task ─────────────────────────────────────────────────

async function runScrape(sessionId: string, matricule: string, password: string) {
  const session = sessions.get(sessionId)!;
  let browser;

  try {
    browser = await chromium.launch({ headless: true, slowMo: 150 });
    const context = await browser.newContext({
      locale: 'fr-CA',
      timezoneId: 'America/Toronto',
      viewport: { width: 1100, height: 780 },
    });

    // ── Try saved cookies first ──────────────────────────────────────────────
    const savedCookies = loadSavedCookies();
    let skipLogin = false;
    if (savedCookies.length > 0) {
      session.status = 'starting';
      session.message = 'Vérification de la session sauvegardée...';
      await context.addCookies(savedCookies as Parameters<typeof context.addCookies>[0]);
      const testPage = await context.newPage();
      await testPage.goto(`${BASE}/intr/`, { waitUntil: 'networkidle', timeout: 12000 });
      await testPage.waitForTimeout(800);
      const testUrl = testPage.url();
      if (/\/intr\//.test(testUrl) && !/Login|Account|mfa/i.test(testUrl)) {
        skipLogin = true;
        session.status = 'scraping';
        session.message = 'Session valide — synchronisation directe...';
      }
      await testPage.close();
    }

    const page = await context.newPage();
    await page.bringToFront();

    if (!skipLogin) {
      session.status = 'starting';
      session.message = 'Connexion à Omnivox...';
      await page.goto(`${BASE}/intr/`, { waitUntil: 'networkidle', timeout: 15000 });

      try {
        await page.click('[data-type-utilisateur="Etudiant"]', { timeout: 4000 });
        await page.waitForTimeout(600);
      } catch { /* role may already be selected */ }

      await page.fill('#Identifiant, [name="NoDA"], [name="Identifiant"]', matricule);
      await page.fill('#Password, [name="PasswordEtu"], [name="Password"]', password);
      await page.click('button[type="submit"], .recaptcha-trigger');

      session.status = 'mfa_pending';
      session.message = 'En attente de l\'authentification MFA...';

      // Capture initial MFA screenshot for the frontend
      try {
        const buf = await page.screenshot({ type: 'png', fullPage: false });
        session.mfaScreenshot = buf.toString('base64');
      } catch { /* ignore */ }

      const startTime = Date.now();
      const MFA_TIMEOUT = 10 * 60 * 1000;
      while (Date.now() - startTime < MFA_TIMEOUT) {
        await page.waitForTimeout(800);

        // Check if user submitted an MFA code from the frontend
        if (session.mfaInput) {
          const code = session.mfaInput;
          session.mfaInput = undefined;
          try {
            // Try Omnivox-specific selectors first, then generic ones
            // Search in main page and all frames
            const selectors = [
              'input[name="CodeSMSOuJeton"]',
              'input[id="CodeSMSOuJeton"]',
              'input[name="codeDisposique"]',
              'input[id="codeDisposique"]',
              'input[name="code"]',
              'input[id="code"]',
              'input[type="tel"]',
              'input[type="number"]',
              'input[autocomplete="one-time-code"]',
            ];
            const selectorStr = selectors.join(', ');

            let filled = false;
            // Try main page first
            const mainInput = await page.$(selectorStr);
            if (mainInput) {
              await mainInput.fill(code);
              filled = true;
              const submitBtn = await page.$('button[type="submit"], input[type="submit"], button:has-text("Valider"), a:has-text("Valider")');
              if (submitBtn) await submitBtn.click();
            }
            // Try frames if main page didn't have the input
            if (!filled) {
              for (const frame of page.frames()) {
                try {
                  const frameInput = await frame.$(selectorStr);
                  if (frameInput) {
                    await frameInput.fill(code);
                    filled = true;
                    const submitBtn = await frame.$('button[type="submit"], input[type="submit"], button:has-text("Valider"), a:has-text("Valider")');
                    if (submitBtn) await submitBtn.click();
                    break;
                  }
                } catch { /* try next frame */ }
              }
            }
            // Last resort: find any visible text input on the page
            if (!filled) {
              const anyInput = await page.$('input[type="text"]:visible, input:not([type]):visible');
              if (anyInput) {
                await anyInput.fill(code);
                const submitBtn = await page.$('button[type="submit"], input[type="submit"], button:has-text("Valider")');
                if (submitBtn) await submitBtn.click();
              }
            }
          } catch { /* best effort */ }
        }

        // Refresh MFA screenshot periodically
        try {
          const buf = await page.screenshot({ type: 'png', fullPage: false });
          session.mfaScreenshot = buf.toString('base64');
        } catch { /* ignore */ }

        const url = page.url();
        if (/\/intr\//.test(url) && !/Login|Account|mfa/i.test(url)) break;
        if (/erreur=(?!ACCESS_DENIED_MFA)/i.test(url)) {
          session.status = 'error';
          session.error = 'Identifiants invalides. Vérifiez votre matricule et mot de passe.';
          session.mfaScreenshot = undefined;
          await browser.close();
          return;
        }
        if (/ACCESS_DENIED_MFA/i.test(url)) {
          session.status = 'error';
          session.error = 'Omnivox a temporairement bloqué l\'accès. Attendez 5 minutes et réessayez.';
          session.mfaScreenshot = undefined;
          await browser.close();
          return;
        }
      }

      // Clear screenshot once MFA is done
      session.mfaScreenshot = undefined;

      if (!/\/intr\//.test(page.url()) || /Login|Account|mfa/i.test(page.url())) {
        session.status = 'error';
        session.error = 'Délai d\'attente MFA dépassé (10 min). Réessayez.';
        await browser.close();
        return;
      }

      saveCookies(await context.cookies());
    } else {
      await page.goto(`${BASE}/intr/`, { waitUntil: 'networkidle', timeout: 15000 });
    }

    // ── Get module URLs from home page ────────────────────────────────────────
    session.message = 'Analyse des liens de navigation...';
    await page.waitForTimeout(800);

    const moduleLinks = await page.evaluate(() => {
      const get = (sel: string) => (document.querySelector(sel) as HTMLAnchorElement | null)?.href ?? null;
      // Léa may use IdService=LEA, CVIE, or a direct /Lea/ path — try all
      const leaHref =
        get('a[href*="IdService=LEA"]') ||
        get('a[href*="IdService=CVIE"]') ||
        get('a[href*="/Lea/"]') ||
        (() => {
          for (const a of Array.from(document.querySelectorAll('a[href]'))) {
            const txt = (a.textContent || a.getAttribute('title') || '').trim();
            if (/^l[eé]a$/i.test(txt)) return (a as HTMLAnchorElement).href;
          }
          return null;
        })();
      return {
        hor: get('a[href*="IdService=HOR"]'),
        cvie: leaHref,
      };
    });

    // ── Scrape schedule + courses from VisualiseHoraire.ovx ──────────────────
    session.status = 'scraping';
    session.message = 'Récupération de l\'horaire...';

    const courseNames = new Set<string>();
    const events: ScheduleEvent[] = [];
    const deadlines: Deadline[] = [];
    let studentName = '';

    if (moduleLinks.hor) {
      try {
        await page.goto(moduleLinks.hor, { waitUntil: 'networkidle', timeout: 20000 });
        try { await page.waitForSelector('a, nav', { timeout: 8000 }); } catch { /* ignore */ }
        await page.waitForTimeout(1500);

        // Click "Consulter mon horaire" to reach VisualiseHoraire.ovx
        try {
          await page.click('text=Consulter mon horaire', { timeout: 8000 });
          await page.waitForLoadState('networkidle', { timeout: 15000 });
          await page.waitForTimeout(3000);
        } catch { /* best-effort */ }

        type SchedData = {
          courseList: { code: string; title: string }[];
          scheduleEvents: { day: number; startHour: number; title: string; dur: number }[];
          studentName: string;
        };
        let best: SchedData = { courseList: [], scheduleEvents: [], studentName: '' };

        for (const frame of page.frames()) {
          try {
            const data: SchedData = await frame.evaluate(() => {
              const DAY_MAP: Record<string, number> = {
                lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5,
              };

              // 0. Student name from header
              const studentName = (
                document.querySelector('#headerNavbarProfileUserName')?.textContent ?? ''
              ).replace(/\u00a0/g, ' ').trim();

              // 1. Course list from "Liste des cours" (table.tableau-notes)
              const courseList: { code: string; title: string }[] = [];
              const courseTable = document.querySelector('table.tableau-notes');
              if (courseTable) {
                for (const row of Array.from(courseTable.querySelectorAll('tr'))) {
                  const tds = Array.from(row.querySelectorAll('td'));
                  if (tds.length < 4) continue;
                  const code = (tds[1].querySelector('span.FontColonneWeb')?.textContent ?? '').trim();
                  const title = (tds[3].querySelector('span.FontColonneWeb')?.textContent ?? '').trim();
                  // e.g. code = "201-2C3-JR", title = "Nombres et statistiques"
                  if (/^\d{3}-[A-Za-z0-9]{2,4}-[A-Za-z0-9]{2,4}$/.test(code) && title) {
                    courseList.push({ code, title });
                  }
                }
              }

              // 2. Schedule from table.CelluleHoraire with correct rowspan tracking
              const scheduleEvents: { day: number; startHour: number; title: string; dur: number }[] = [];
              const schedTable = document.querySelector('table.CelluleHoraire');
              if (schedTable) {
                const rows = Array.from((schedTable as HTMLTableElement).rows);
                const MAX_COLS = 10;
                // colNextFree[c] = first row index where column c is free again
                const colNextFree = new Array(MAX_COLS).fill(0);
                const headers = new Array(MAX_COLS).fill(0); // col -> dayNumber
                const rowStartHours: number[] = [];

                for (let ri = 0; ri < rows.length; ri++) {
                  let virtCi = 0;
                  for (const cell of Array.from(rows[ri].cells)) {
                    // Skip columns still occupied by rowspan cells from above
                    while (virtCi < MAX_COLS && colNextFree[virtCi] > ri) virtCi++;
                    if (virtCi >= MAX_COLS) break;

                    const text = ((cell as HTMLTableCellElement).innerText ?? '').trim();
                    const rowspan = (cell as HTMLTableCellElement).rowSpan || 1;
                    const colspan = (cell as HTMLTableCellElement).colSpan || 1;

                    // Mark columns occupied through end of rowspan
                    for (let c = virtCi; c < virtCi + colspan && c < MAX_COLS; c++) {
                      colNextFree[c] = ri + rowspan;
                    }

                    if (ri === 0) {
                      // Header row: map day names
                      headers[virtCi] = DAY_MAP[text.toLowerCase()] ?? 0;
                    } else if (virtCi === 0) {
                      // Time column: parse start hour from "08:00\n\n08:50"
                      const m = text.match(/(\d{1,2})[h:](\d{2})/);
                      rowStartHours[ri] = m
                        ? parseInt(m[1]) + parseInt(m[2]) / 60
                        : (rowStartHours[ri - 1] ?? 8);
                    } else {
                      const day = headers[virtCi] ?? 0;
                      const startHour = rowStartHours[ri] ?? 8;
                      // Each period = 50 min, gap = 5 min → duration = (rowspan*55 - 5) / 60 hours
                      const dur = (rowspan * 55 - 5) / 60;
                      // Non-empty, non-NBSP cell with a valid day
                      if (day > 0 && text.length > 2) {
                        scheduleEvents.push({ day, startHour, title: text.split('\n')[0].trim(), dur });
                      }
                    }

                    virtCi += colspan;
                  }
                }
              }

              return { courseList, scheduleEvents, studentName };
            });

            if (
              data.courseList.length > best.courseList.length ||
              data.scheduleEvents.length > best.scheduleEvents.length
            ) {
              best = data;
            }
          } catch { /* try next frame */ }
        }

        if (best.studentName) studentName = best.studentName;
        for (const { code, title } of best.courseList) {
          courseNames.add(`${code} - ${title}`);
        }
        for (const { day, startHour, title, dur } of best.scheduleEvents) {
          events.push({
            id: `omni_evt_${day}_${events.length}`,
            title,
            day,
            startHour,
            duration: Math.max(dur, 0.5),
            color: EVENT_COLORS[events.length % EVENT_COLORS.length],
          });
        }
      } catch { /* schedule best-effort */ }
    }
    console.log('[sync] courseNames after schedule:', [...courseNames]);

    // ── Scrape deadlines via Léa (CVIE) ──────────────────────────────────────
    session.message = 'Récupération des évaluations (Léa)...';

    if (moduleLinks.cvie) {
      try {
        await page.goto(moduleLinks.cvie, { waitUntil: 'networkidle', timeout: 20000 });
        try { await page.waitForSelector('h1, h2, h3, table, li', { timeout: 8000 }); } catch { /* ignore */ }
        await page.waitForTimeout(1500);

        // Extract rows with their closest preceding course header
        const getLeaRows = async (frame: Frame) =>
          frame.evaluate(() => {
            const rows: { text: string; cells: string[]; course: string }[] = [];
            // Walk all elements in order to track the current course heading
            let currentCourse = '';
            const walk = (root: Element | Document) => {
              for (const node of Array.from(root.querySelectorAll('h1, h2, h3, h4, caption, th[colspan], tr'))) {
                const tag = node.tagName.toLowerCase();
                if (tag !== 'tr') {
                  // Heading or caption — likely a course name
                  const txt = (node.textContent ?? '').trim();
                  if (txt.length > 3) currentCourse = txt;
                } else {
                  const tds = Array.from(node.querySelectorAll('td'));
                  if (tds.length) {
                    rows.push({
                      text: (node as HTMLTableRowElement).innerText ?? '',
                      cells: tds.map(c => (c as HTMLTableCellElement).innerText?.trim() ?? ''),
                      course: currentCourse,
                    });
                  }
                }
              }
            };
            walk(document);
            return rows;
          });

        let leaRows: Awaited<ReturnType<typeof getLeaRows>> = [];
        for (const frame of page.frames()) {
          try {
            const data = await getLeaRows(frame);
            if (data.length > leaRows.length) leaRows = data;
          } catch { /* try next */ }
        }

        // Helper: resolve a course name from the CVIE page heading
        const resolveCourseName = (heading: string): string => {
          if (heading && heading.length > 3) {
            // Try to match heading against known course names
            for (const name of courseNames) {
              const clean = name.slice(13); // strip "XXX-XCX-XX - "
              const code = name.slice(0, 10);
              if (heading.includes(clean) || heading.includes(code)) return clean;
            }
            // If heading itself looks like a course name, use it (strip code prefix if present)
            if (heading.length > 13 && heading[3] === '-') return heading.slice(13);
            return heading;
          }
          // Fallback: first known course
          const first = [...courseNames][0];
          return first ? first.slice(13) : '';
        };

        const monthMap: Record<string, string> = {
          janvier: '01', février: '02', mars: '03', avril: '04', mai: '05', juin: '06',
          juillet: '07', août: '08', septembre: '09', octobre: '10', novembre: '11', décembre: '12',
        };
        for (const row of leaRows) {
          const dateMatch = row.text.match(
            /(\d{4}-\d{2}-\d{2})|(\d{1,2}\s+(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+\d{4})/i
          );
          if (!dateMatch || !row.cells.length) continue;
          const title = row.cells[0];
          if (!title || title.length < 3) continue;
          let dueDate = dateMatch[1] ?? '';
          if (!dueDate && dateMatch[2]) {
            const parts = dateMatch[2].toLowerCase().split(/\s+/);
            dueDate = `${parts[2]}-${monthMap[parts[1]] ?? '01'}-${parts[0].padStart(2, '0')}`;
          }
          if (dueDate) {
            deadlines.push({
              id: `omni_dl_${Date.now()}_${deadlines.length}`,
              title,
              dueDate,
              course: resolveCourseName(row.course),
              done: false,
            });
          }
        }
      } catch { /* léa best-effort */ }
    }

    // ── Scrape documents from Léa (cstj-lea.omnivox.ca) ─────────────────────
    session.message = 'Navigation vers Léa...';
    const documents: OmnivoxDocument[] = [];

    try {
      // Step 1 – find the Léa link from the Omnivox home page and navigate to it.
      // Léa lives on cstj-lea.omnivox.ca (different subdomain), so we must follow
      // the actual link to get the correct session/redirect rather than guessing URLs.
      await page.goto(`${BASE}/intr/`, { waitUntil: 'networkidle', timeout: 15000 });
      await page.waitForTimeout(1000);

      // Search main page + all frames for the Léa navigation link
      let leaNavUrl: string | null = null;
      const extractLeaUrl = async (evaluatable: { evaluate: typeof page['evaluate'] }) => {
        try {
          return await evaluatable.evaluate(() => {
            const norm = (s: string) =>
              s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
            for (const a of Array.from(document.querySelectorAll('a[href]'))) {
              const text = norm((a as HTMLAnchorElement).textContent || (a as HTMLAnchorElement).getAttribute('title') || '');
              const href = (a as HTMLAnchorElement).href || '';
              if (text === 'lea' || /cstj-lea\.omnivox/i.test(href)) return href;
            }
            return null;
          });
        } catch { return null; }
      };
      leaNavUrl = await extractLeaUrl(page);
      for (const frame of page.frames()) {
        if (leaNavUrl) break;
        leaNavUrl = await extractLeaUrl(frame as unknown as typeof page);
      }
      // Fallbacks in order: moduleLinks.cvie → hardcoded CSTJ Léa subdomain
      leaNavUrl ??= moduleLinks.cvie ?? 'https://cstj-lea.omnivox.ca/';

      // Step 2 – navigate to Léa home page
      session.message = 'Récupération des documents Léa...';
      await page.goto(leaNavUrl, { waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForTimeout(2000);

      // Build course code → clean name lookup
      const codeToName = new Map<string, string>();
      for (const name of courseNames) {
        const cm = name.match(/^(\d{3}-[A-Za-z0-9]{2,4}-[A-Za-z0-9]{2,4})\s*-\s*(.*)/);
        if (cm) codeToName.set(cm[1].toUpperCase(), cm[2].trim());
      }

      const leaHomeUrl = page.url();

      // Helper to scrape doc rows from a page (#doc0, #doc1, ...)
      const scrapeDocRows = async (evaluatable: { evaluate: typeof page['evaluate'] }) => {
        try {
          return await evaluatable.evaluate(() => {
            const MONTH: Record<string, string> = {
              jan: '01', fev: '02', mar: '03', avr: '04', mai: '05',
              jui: '06', jul: '07', aou: '08', sep: '09', oct: '10', nov: '11', dec: '12',
            };
            const toISO = (d: string, m: string, y: string) => {
              const k = m.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').slice(0, 3);
              return `${y}-${MONTH[k] ?? '01'}-${d.padStart(2, '0')}`;
            };
            const result: { title: string; url: string; date: string; fileSize: string }[] = [];
            let i = 0;
            while (true) {
              const row = document.querySelector(`#doc${i}`);
              if (!row) break;
              i++;
              const link = row.querySelector('td:nth-child(2) > div > a') as HTMLAnchorElement | null;
              if (!link) continue;
              const title = (link.innerText || '').split('\n')[0].trim();
              const url = link.href;
              if (!title || title.length < 2 || !url) continue;
              const rowText = (row as HTMLElement).innerText || '';
              const dm = rowText.match(/depuis\s+le\s+(\d{1,2})\s+(\S+)\s+(\d{4})/i);
              const date = dm ? toISO(dm[1], dm[2], dm[3]) : '';
              const sm = rowText.match(/\d+(?:[.,]\d+)?\s*(?:Ko|Mo|Go|KB|MB|GB)/i);
              const fileSize = sm ? sm[0].trim() : '';
              result.push({ title, url, date, fileSize });
            }
            return result;
          });
        } catch { return []; }
      };

      // Step 3 – Extract ALL doc/travaux links from Léa, ordered by course
      // Walk the DOM top-to-bottom: when we see a course code, track it.
      // When we see a doc/travaux link, assign it to the current course.
      type LeaLink = { linkType: 'document' | 'travaux'; url: string; courseCode: string };

      const extractAllLeaLinks = async (evaluatable: { evaluate: typeof page['evaluate'] }, knownCodes: string[]) => {
        try {
          return await evaluatable.evaluate((codes) => {
            const CODE_RE = /(\d{3}-[A-Za-z0-9]{2,4}-[A-Za-z0-9]{2,4})/;
            const norm = (s: string) =>
              s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u00a0/g, ' ').toLowerCase().trim();
            const result: { linkType: string; url: string; courseCode: string }[] = [];

            // Use TreeWalker to walk the DOM in document order
            let currentCode = '';
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
            let node: Node | null = walker.currentNode;
            while (node) {
              const el = node as HTMLElement;
              const text = (el.textContent || '').trim();

              // Check if this element contains a known course code
              if (text.length < 300) {
                const cm = text.match(CODE_RE);
                if (cm) {
                  const found = cm[1].toUpperCase();
                  // Only update if it's one of our known course codes
                  if (codes.includes(found)) {
                    currentCode = found;
                  }
                }
              }

              // Check if this is a doc/travaux link
              if (el.tagName === 'A') {
                const href = (el as HTMLAnchorElement).getAttribute('href') || '';
                if (href && !href.startsWith('#') && !href.startsWith('javascript')) {
                  const linkText = norm(text);
                  const isDoc = /documents?\s+distrib/.test(linkText);
                  const isTravaux = /enonc\w+\s+distrib/.test(linkText);
                  if (isDoc || isTravaux) {
                    const fullUrl = href.startsWith('http') ? href : new URL(href, location.origin).href;
                    result.push({
                      linkType: isDoc ? 'document' : 'travaux',
                      url: fullUrl,
                      courseCode: currentCode,
                    });
                  }
                }
              }

              node = walker.nextNode();
            }
            return result;
          }, [...codeToName.keys()]);
        } catch { return []; }
      };

      let leaLinks: LeaLink[] = [];
      const mainLinks = await extractAllLeaLinks(page, [...codeToName.keys()]) as LeaLink[];
      leaLinks = mainLinks;
      for (const frame of page.frames()) {
        const frameLinks = await extractAllLeaLinks(frame as unknown as typeof page, [...codeToName.keys()]) as LeaLink[];
        if (frameLinks.length > leaLinks.length) leaLinks = frameLinks;
      }

      console.log('[sync] Léa links found:', leaLinks.map(l => `${l.courseCode} ${l.linkType}`));

      // Step 4 – Visit each doc/travaux page and scrape documents
      for (const leaLink of leaLinks) {
        const courseCode = leaLink.courseCode;
        const cleanName = codeToName.get(courseCode) || courseCode || 'Cours';
        const courseName = courseCode ? `${courseCode} - ${cleanName}` : cleanName;
        session.message = `Documents: ${courseName} (${leaLink.linkType})...`;

        try {
          await page.goto(leaLink.url, { waitUntil: 'networkidle', timeout: 20000 });
          await page.waitForTimeout(1500);

          let pageDocs: Awaited<ReturnType<typeof scrapeDocRows>> = [];
          const mainDocs = await scrapeDocRows(page);
          pageDocs = mainDocs;
          for (const frame of page.frames()) {
            const frameDocs = await scrapeDocRows(frame as unknown as typeof page);
            if (frameDocs.length > pageDocs.length) pageDocs = frameDocs;
          }

          console.log(`[sync] Léa: ${courseCode} ${leaLink.linkType} → ${pageDocs.length} docs`);

          for (const doc of pageDocs) {
            documents.push({
              id: `omni_doc_${Date.now()}_${documents.length}`,
              courseCode,
              courseName: cleanName,
              section: '',
              title: doc.title,
              url: doc.url,
              date: doc.date,
              fileSize: doc.fileSize,
              type: leaLink.linkType,
            });
            if (leaLink.linkType === 'travaux' && doc.date) {
              const alreadyExists = deadlines.some(d => d.title === doc.title && d.course === courseName);
              if (!alreadyExists) {
                deadlines.push({
                  id: `omni_dl_${Date.now()}_${deadlines.length}`,
                  title: doc.title,
                  dueDate: doc.date,
                  course: courseName,
                  done: false,
                });
              }
            }
          }
        } catch { /* skip this link */ }
      }
    } catch { /* documents best-effort */ }

    // ── Download PDFs and upload to Convex storage ─────────────────────────
    // In production: upload via the Next.js /api/files/upload endpoint → Convex storage
    // In dev (no UPLOAD_API_URL): save to local filesystem
    if (documents.length > 0) {
      const uploadApiUrl = process.env.UPLOAD_API_URL; // e.g. https://your-app.vercel.app/api/files/upload
      const docsRoot = join(process.cwd(), 'public', 'omnivox-docs');
      const CONCURRENCY = 3;
      let done = 0;

      const downloadOne = async (doc: OmnivoxDocument) => {
        const safeCode = doc.courseCode.replace(/[^a-zA-Z0-9-]/g, '_');
        const safeTitle = doc.title
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9 ._-]/g, '_').replace(/\s+/g, '_').slice(0, 80);
        const filename = `${safeTitle}.pdf`;
        const filePath = `omnivox-docs/${safeCode}/${filename}`;

        // Local filesystem (dev mode)
        if (!uploadApiUrl) {
          const courseDir = join(docsRoot, safeCode);
          mkdirSync(courseDir, { recursive: true });
          const localPath = join(courseDir, filename);
          if (existsSync(localPath)) {
            doc.localUrl = `/${filePath}`;
            done++;
            session.message = `Téléchargement ${done}/${documents.length} PDF(s)...`;
            return;
          }
        }

        const docPage = await context.newPage();
        try {
          let resolveBytes: (buf: Buffer | null) => void;
          const bytesPromise = new Promise<Buffer | null>(r => { resolveBytes = r; });

          await docPage.route('**/*VisualiseDocument*', async (route) => {
            try {
              const response = await route.fetch({ timeout: 30000 });
              if (response.ok()) {
                const body = await response.body();
                if (body.length > 4 && body[0] === 0x25 && body[1] === 0x50 && body[2] === 0x44 && body[3] === 0x46) {
                  resolveBytes!(body);
                } else {
                  resolveBytes!(null);
                }
              } else {
                resolveBytes!(null);
              }
              await route.fulfill({ status: 200, contentType: 'text/plain', body: 'ok' });
            } catch {
              resolveBytes!(null);
              await route.abort().catch(() => {});
            }
          });

          await docPage.goto(doc.url, { waitUntil: 'commit', timeout: 25000 }).catch(() => {});

          const pdfBytes = await Promise.race([
            bytesPromise,
            new Promise<null>(r => setTimeout(() => r(null), 30000)),
          ]);

          if (pdfBytes) {
            if (uploadApiUrl) {
              // Upload to Convex via Next.js API
              try {
                const formData = new FormData();
                formData.append('file', new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), filename);
                formData.append('path', filePath);
                const res = await fetch(uploadApiUrl, { method: 'POST', body: formData });
                if (res.ok) {
                  const { url } = await res.json();
                  doc.localUrl = url;
                  console.log(`[sync] Uploaded to Convex: ${url}`);
                } else {
                  console.error(`[sync] Upload failed for ${filename}: ${res.status}`);
                }
              } catch (err) {
                console.error(`[sync] Upload error for ${filename}:`, err);
              }
            } else {
              // Save locally
              const courseDir = join(docsRoot, safeCode);
              mkdirSync(courseDir, { recursive: true });
              writeFileSync(join(courseDir, filename), pdfBytes);
              doc.localUrl = `/${filePath}`;
            }
          }
        } catch { /* skip this document */ }
        finally {
          await docPage.close().catch(() => {});
          done++;
          session.message = `Téléchargement ${done}/${documents.length} PDF(s)...`;
        }
      };

      session.message = `Téléchargement de ${documents.length} PDF(s)...`;
      for (let i = 0; i < documents.length; i += CONCURRENCY) {
        await Promise.all(documents.slice(i, i + CONCURRENCY).map(downloadOne));
      }
    }

    // ── Extract evaluation dates from Plan de Cours PDFs ──────────────────────
    const planDocs = documents.filter(doc =>
      doc.localUrl && /plan.?de.?cours/i.test(doc.title)
    );
    if (planDocs.length > 0) {
      session.message = 'Extraction des dates d\'évaluations des plans de cours...';
      try {
        const { extractDeadlinesFromPlanDeCours } = await import('./parse-plan-de-cours');

        // Build code → clean name lookup (strip first 13 chars)
        const codeNameMap = new Map<string, string>();
        for (const name of courseNames) {
          codeNameMap.set(name.slice(0, 10), name.slice(13));
        }

        console.log('[sync] codeNameMap:', Object.fromEntries(codeNameMap));
        for (const doc of planDocs) {
          try {
            const pdfPath = join(process.cwd(), 'public', doc.localUrl!.replace(/^\//, ''));
            const courseName = codeNameMap.get(doc.courseCode) || doc.courseName || doc.courseCode || 'Cours';
            console.log(`[sync] plan-de-cours: courseCode="${doc.courseCode}" courseName="${doc.courseName}" resolved="${courseName}"`);

            const planDeadlines = await extractDeadlinesFromPlanDeCours(pdfPath, doc.courseCode, courseName);
            for (const dl of planDeadlines) {
              const dup = deadlines.some(d =>
                d.course === dl.course && d.dueDate === dl.dueDate && d.title === dl.title
              );
              if (!dup) deadlines.push(dl);
            }
          } catch (err) {
            console.error(`[sync] plan-de-cours parse error for ${doc.title}:`, err);
          }
        }
      } catch (err) {
        console.error('[sync] plan-de-cours extraction failed:', err);
      }
    }

    // If no courses were found from the schedule page, create them from document courseCodes
    if (courseNames.size === 0 && documents.length > 0) {
      const seenCodes = new Set<string>();
      for (const doc of documents) {
        if (doc.courseCode && !seenCodes.has(doc.courseCode)) {
          seenCodes.add(doc.courseCode);
          const name = doc.courseName || doc.courseCode;
          courseNames.add(`${doc.courseCode} - ${name}`);
        }
      }
      console.log('[sync] courseNames inferred from documents:', [...courseNames]);
    }

    const courses: Course[] = [...courseNames].map((name, idx) => buildCourse(name, idx));

    console.log('[sync] final deadlines:', deadlines.map(d => ({ id: d.id, title: d.title, course: d.course })));

    session.status = 'complete';
    session.message = `Synchronisation terminée: ${courses.length} cours, ${events.length} périodes, ${deadlines.length} échéances, ${documents.length} documents.`;
    session.data = {
      courses,
      events,
      deadlines,
      documents,
      meta: { courseCount: courses.length, eventCount: events.length, deadlineCount: deadlines.length, documentCount: documents.length },
      studentName,
    };

    await browser.close();
  } catch (err) {
    try { await browser?.close(); } catch { /* ignore */ }
    session.status = 'error';
    session.error = err instanceof Error ? err.message : String(err);
  }
}

// ─── Exported for the Express server ─────────────────────────────────────────

export { runScrape };
