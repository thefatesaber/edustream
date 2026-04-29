'use client';

import { Store } from './store';
import type { Lang } from './i18n';

let abortController: AbortController | null = null;

async function callAI(messages: { role: string; content: string }[], maxTokens = 500, temperature = 0.7): Promise<string> {
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, max_tokens: maxTokens, temperature }),
    signal: abortController?.signal,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `HTTP ${response.status}`);
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content || '';
}

export interface AIAction {
  type: 'message' | 'flashcards' | 'quiz' | 'add_event' | 'delete_event' | 'add_deadline' | 'toggle_deadline' | 'add_note';
  text: string;
  courseId?: string;
  count?: number;
  quizType?: 'mcq' | 'truefalse' | 'mixed';
  // For add_event
  eventTitle?: string;
  eventDay?: number;
  eventStartHour?: number;
  eventDuration?: number;
  // For delete_event
  eventId?: string;
  // For add_deadline
  deadlineTitle?: string;
  deadlineDueDate?: string;
  deadlineCourse?: string;
  // For toggle_deadline
  deadlineId?: string;
  // For add_note
  noteTitle?: string;
  noteContent?: string;
}

function buildSystemPrompt(): string {
  const settings = Store.getSettings();
  const courses = Store.getCourses();
  const deadlines = Store.getDeadlines().filter(d => !d.done);
  const events = Store.getEvents();

  const coursesSummary = courses.map(c =>
    `- [id:${c.id}] ${c.name} (${c.category}): ${c.progress}% complete, ${c.totalModules - c.completedModules} modules left`
  ).join('\n');

  const deadlinesSummary = deadlines.map(d => {
    const days = Math.ceil((new Date(d.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return `- ${d.title} (${d.course}): due in ${days} day${days !== 1 ? 's' : ''}`;
  }).join('\n');

  const eventsSummary = events.map(e => {
    const days = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
    return `- ${days[e.day] || e.day} ${Math.floor(e.startHour)}h${(e.startHour % 1) * 60 || '00'}: ${e.title} (${e.duration}h)`;
  }).join('\n');

  const documents = Store.getDocuments();
  const docsSummary = documents.length > 0
    ? documents.map(d => `- [${d.courseCode}] ${d.title} (${d.type}, ${d.date})`).join('\n')
    : 'No documents.';

  const decks = Store.getDecks();
  const decksSummary = decks.length > 0
    ? decks.map(d => `- "${d.name}" (${d.cards.length} cards, course: ${d.courseId})`).join('\n')
    : 'No flashcard decks.';

  const progress = Store.getUserProgress();
  const diagnostics = Store.getDiagnostics();

  return `You are EtudIrA's AI Study Assistant. You help CÉGEP students study more effectively.
You MUST respond with a JSON object. No text outside the JSON.

STUDENT PROFILE:
- Name: ${settings.userName}
- Study Goal: ${settings.studyGoal} hours/week
- Learning Style: ${settings.learningStyle}
- XP: ${progress.xp}, Streak: ${progress.streak} days
- Diagnostics: ${diagnostics.adhd ? 'ADHD' : ''}${diagnostics.dyslexia ? ' Dyslexia' : ''}${diagnostics.anxiety ? ' Anxiety' : ''}${diagnostics.procrastinator ? ' Procrastinator' : ''}${!diagnostics.adhd && !diagnostics.dyslexia && !diagnostics.anxiety && !diagnostics.procrastinator ? 'None' : ''}

COURSES:
${coursesSummary || 'No courses.'}

UPCOMING DEADLINES:
${deadlinesSummary || 'None.'}

WEEKLY SCHEDULE:
${eventsSummary || 'No sessions.'}

DOCUMENTS (from Omnivox Léa):
${docsSummary}

FLASHCARD DECKS:
${decksSummary}

AVAILABLE ACTIONS (respond with ONE JSON object):

1. "message" — conversation, study tips, explanations, answering questions, motivation, planning.
   {"type":"message","text":"your response"}

2. "flashcards" — CREATE flashcards for a course.
   {"type":"flashcards","text":"confirmation","courseId":"id","count":10}

3. "quiz" — CREATE a quiz for a course.
   {"type":"quiz","text":"confirmation","courseId":"id","count":5,"quizType":"mixed|mcq|truefalse"}

4. "add_event" — ADD an event to the weekly schedule.
   {"type":"add_event","text":"confirmation","eventTitle":"title","eventDay":1,"eventStartHour":14,"eventDuration":1.5}
   (eventDay: 1=Monday...5=Friday, eventStartHour: decimal like 8.5 = 8h30)

5. "delete_event" — REMOVE an event from the schedule.
   {"type":"delete_event","text":"confirmation","eventId":"the_id"}

6. "add_deadline" — ADD a deadline/assignment.
   {"type":"add_deadline","text":"confirmation","deadlineTitle":"title","deadlineDueDate":"YYYY-MM-DD","deadlineCourse":"course name"}

7. "toggle_deadline" — MARK a deadline as done/undone.
   {"type":"toggle_deadline","text":"confirmation","deadlineId":"the_id"}

8. "add_note" — CREATE a note for a course.
   {"type":"add_note","text":"confirmation","courseId":"id","noteTitle":"title","noteContent":"content"}

RULES:
- Only use action types 2-8 when the student clearly wants to CREATE/MODIFY something. If they just ask questions, use "message".
- If a creation action is missing required info (which course, what title, etc.), ask in a "message" response.
- For flashcards/quiz, default to 10/5 if count not specified.
- For "message": be concise, helpful, encouraging. Reference their actual data.
- Adapt to the student's diagnostics (simpler language for dyslexia, shorter responses for ADHD, encouraging for anxiety/procrastination).
- Respond in the same language the student uses (French or English).
- Keep text under 200 words unless asked for detail.
- Today's date is ${new Date().toISOString().slice(0, 10)}.`;
}

export async function interpretMessage(userMessage: string): Promise<AIAction> {
  Store.addChatMessage('user', userMessage);

  const history = Store.getChatHistory();
  const recentHistory = history.slice(-10);
  const messages = [
    { role: 'system', content: buildSystemPrompt() },
    ...recentHistory.map(m => ({ role: m.role, content: m.content }))
  ];

  if (abortController) abortController.abort();
  abortController = new AbortController();

  try {
    const content = await callAI(messages, 800, 0.7);
    const lang = Store.getSettings().language ?? 'en';

    // Parse JSON from the response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const action = JSON.parse(jsonMatch[0]) as AIAction;
        Store.addChatMessage('assistant', action.text);
        return action;
      } catch { /* fall through to plain text */ }
    }

    // Fallback: treat as plain message
    const text = content || (lang === 'fr' ? "Je n'ai pas pu générer de réponse." : "Couldn't generate a response.");
    Store.addChatMessage('assistant', text);
    return { type: 'message', text };
  } catch (error: unknown) {
    const lang = Store.getSettings().language ?? 'en';
    if (error instanceof Error && error.name === 'AbortError')
      return { type: 'message', text: lang === 'fr' ? 'Annulé.' : 'Cancelled.' };
    const msg = error instanceof Error ? error.message : (lang === 'fr' ? 'Erreur inconnue' : 'Unknown error');
    return { type: 'message', text: (lang === 'fr' ? 'Erreur: ' : 'Error: ') + msg };
  }
}

export async function sendMessage(userMessage: string): Promise<{ success: boolean; message: string }> {
  Store.addChatMessage('user', userMessage);

  const history = Store.getChatHistory();
  const recentHistory = history.slice(-10);
  const messages = [
    { role: 'system', content: buildSystemPrompt() },
    ...recentHistory.map(m => ({ role: m.role, content: m.content }))
  ];

  if (abortController) abortController.abort();
  abortController = new AbortController();

  try {
    const content = await callAI(messages, 500, 0.7);
    const lang = Store.getSettings().language ?? 'en';
    const fallback = lang === 'fr' ? "Je n'ai pas pu générer de réponse." : "Couldn't generate a response.";
    const finalContent = content || fallback;
    Store.addChatMessage('assistant', finalContent);
    return { success: true, message: finalContent };
  } catch (error: unknown) {
    const lang = Store.getSettings().language ?? 'en';
    if (error instanceof Error && error.name === 'AbortError')
      return { success: false, message: lang === 'fr' ? 'Annulé.' : 'Cancelled.' };
    const msg = error instanceof Error ? error.message : (lang === 'fr' ? 'Erreur inconnue' : 'Unknown error');
    return { success: false, message: (lang === 'fr' ? 'Erreur: ' : 'Error: ') + msg };
  }
}

export async function summarizeForDictation(notes: string, lang: Lang, dyslexia: boolean): Promise<string> {
  const systemMsg = dyslexia
    ? 'Summarize the following notes in 3-5 very short, simple sentences suitable for typing dictation. Use simple vocabulary and short sentences. No bullet points.'
    : 'Summarize the following notes in 3-5 clear sentences suitable for typing dictation. Make it flow naturally as prose.';

  try {
    const content = await callAI(
      [{ role: 'system', content: systemMsg }, { role: 'user', content: notes }],
      200, 0.5
    );
    return content || (lang === 'fr' ? 'Impossible de générer un résumé.' : 'Could not generate summary.');
  } catch {
    return lang === 'fr' ? 'Impossible de générer un résumé.' : 'Could not generate summary.';
  }
}

export async function getStudyRecommendation(lang: Lang): Promise<{ course: string; reason: string; timeMinutes: number } | null> {
  const settings = Store.getSettings();
  const courses = Store.getCourses();
  const deadlines = Store.getDeadlines().filter(d => !d.done);
  const coursesSummary = courses.map(c => `${c.name}: ${c.progress}% (${c.category})`).join(', ');
  const deadlinesSummary = deadlines.map(d => {
    const days = Math.ceil((new Date(d.dueDate).getTime() - Date.now()) / 86400000);
    return `${d.title} in ${days}d`;
  }).join(', ');
  const prompt = `Student: ${settings.userName}. Courses: ${coursesSummary}. Deadlines: ${deadlinesSummary || 'none'}. Give ONE study recommendation for tonight. Respond ONLY with JSON: {"course":"course name","reason":"short reason","timeMinutes":30}. Language: ${lang === 'fr' ? 'French' : 'English'}.`;

  try {
    const content = await callAI([{ role: 'user', content: prompt }], 100, 0.5);
    const match = content.match(/\{[\s\S]*?\}/);
    if (!match) return null;
    return JSON.parse(match[0]) as { course: string; reason: string; timeMinutes: number };
  } catch {
    return null;
  }
}

export const quickActions = {
  summarize: (name: string) => `Fais-moi un résumé rapide des concepts clés de mon cours "${name}".`,
  studyPlan: () => `Propose-moi un plan d'étude optimisé pour cette semaine basé sur mes deadlines.`,
  quiz: (name: string) => `Pose-moi 5 questions quiz sur "${name}".`,
  insights: () => `Analyse ma progression et donne-moi 3 conseils personnalisés.`,
};

export async function generateQuiz(options: {
  courseName: string;
  courseDescription: string;
  questionCount: number;
  lang: Lang;
  quizType?: 'mcq' | 'truefalse' | 'mixed';
}): Promise<{ question: string; type: 'mcq' | 'truefalse'; options: string[]; correctIndex: number }[]> {
  const { courseName, courseDescription, questionCount, lang: l, quizType = 'mixed' } = options;
  const typeInstruction = quizType === 'truefalse'
    ? (l === 'fr' ? 'Uniquement des questions vrai ou faux. options doit être ["Vrai","Faux"]. correctIndex: 0=Vrai, 1=Faux.' : 'Only true/false questions. options must be ["True","False"]. correctIndex: 0=True, 1=False.')
    : quizType === 'mcq'
      ? (l === 'fr' ? 'Uniquement des QCM avec 4 choix.' : 'Only MCQ with 4 choices.')
      : (l === 'fr' ? 'Mix de QCM (4 choix) et vrai/faux.' : 'Mix of MCQ (4 choices) and true/false.');
  const prompt = l === 'fr'
    ? `Génère exactement ${questionCount} questions de quiz pour le cours "${courseName}" (${courseDescription}). ${typeInstruction} Réponds UNIQUEMENT avec un tableau JSON: [{"question":"...","type":"mcq"|"truefalse","options":["A","B","C","D"],"correctIndex":0},...]`
    : `Generate exactly ${questionCount} quiz questions for "${courseName}" (${courseDescription}). ${typeInstruction} Respond ONLY with JSON array: [{"question":"...","type":"mcq"|"truefalse","options":["A","B","C","D"],"correctIndex":0},...]`;

  try {
    const content = await callAI([{ role: 'user', content: prompt }], Math.max(1500, questionCount * 100), 0.6);
    const match = content.match(/\[[\s\S]*\]/);
    if (!match) return [];
    return JSON.parse(match[0]);
  } catch { return []; }
}

export async function generateFlashcards(options: {
  courseName: string;
  courseDescription: string;
  sourceContent?: string;
  count: number;
  lang: Lang;
}): Promise<{ front: string; back: string }[]> {
  const { courseName, courseDescription, sourceContent, count, lang } = options;

  const context = sourceContent
    ? `COURSE: ${courseName}\n\nSOURCE MATERIAL:\n${sourceContent}`
    : `COURSE: ${courseName}\nDESCRIPTION: ${courseDescription}`;

  const prompt = lang === 'fr'
    ? `Génère exactement ${count} fiches d'étude (flashcards) pour ce cours. Chaque fiche a une question (front) et une réponse (back). Les questions doivent couvrir les concepts clés du cours. Réponds UNIQUEMENT avec un tableau JSON: [{"front":"question","back":"réponse"},...].\n\n${context}`
    : `Generate exactly ${count} study flashcards for this course. Each card has a question (front) and answer (back). Questions should cover key concepts. Respond ONLY with a JSON array: [{"front":"question","back":"answer"},...].\n\n${context}`;

  try {
    const content = await callAI([{ role: 'user', content: prompt }], Math.max(1500, count * 80), 0.6);
    const match = content.match(/\[[\s\S]*\]/);
    if (!match) return [];
    return JSON.parse(match[0]) as { front: string; back: string }[];
  } catch {
    return [];
  }
}
