import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";

function seedGrammar(db: ReturnType<typeof getDb>) {
  const count = db.prepare("SELECT COUNT(*) as c FROM grammar_lessons").get() as { c: number };
  if (count.c > 0) return;

  const lessons = [
    {
      title: "Present Tenses",
      category: "tenses",
      difficulty: 1,
      content: `# Present Tenses in English

There are four present tenses in English, each with a specific use.

## 1. Simple Present
Used for habits, facts, and routines.
- **Structure:** Subject + base verb (he/she/it + verb-s)
- **Example:** *She reads every morning.*

## 2. Present Continuous
Used for actions happening right now.
- **Structure:** Subject + am/is/are + verb-ing
- **Example:** *He is reading a book now.*

## 3. Present Perfect
Used for past actions with present relevance.
- **Structure:** Subject + have/has + past participle
- **Example:** *I have finished my homework.*

## 4. Present Perfect Continuous
Used for ongoing actions that started in the past.
- **Structure:** Subject + have/has been + verb-ing
- **Example:** *She has been studying for three hours.*`,
      exercises: [
        { question: "She ___ (read) books every evening.", type: "fill_blank", answer: "reads", explanation: "Simple present for habits — add -s for she/he/it" },
        { question: "They ___ (work) on a project right now.", type: "fill_blank", answer: "are working", explanation: "Present continuous for ongoing actions" },
        { question: "Which sentence uses the present perfect correctly?", type: "multiple_choice", options: ["I have see that movie.", "I have seen that movie.", "I has seen that movie."], answer: "I have seen that movie.", explanation: "Present perfect uses have/has + past participle (seen, not see)" },
      ],
    },
    {
      title: "Modal Verbs",
      category: "modals",
      difficulty: 2,
      content: `# Modal Verbs

Modal verbs express possibility, ability, permission, or obligation.

## Common Modals

| Modal | Use | Example |
|-------|-----|---------|
| **can** | ability | I can swim. |
| **could** | past ability / polite request | Could you help me? |
| **may** | possibility / permission | It may rain today. |
| **might** | slight possibility | She might come later. |
| **must** | strong obligation | You must wear a seatbelt. |
| **should** | advice | You should exercise regularly. |
| **would** | conditional / polite | I would like some water. |
| **will** | future intention | I will call you tonight. |

## Key Rules
- Modals are **never** conjugated (no -s, -ed, -ing)
- Modals are followed by the **base form** of the verb`,
      exercises: [
        { question: "You ___ eat more vegetables. (advice)", type: "fill_blank", answer: "should", explanation: "Should is used to give advice." },
        { question: "Which is correct? She ___ speak three languages.", type: "multiple_choice", options: ["She cans speak three languages.", "She can speaks three languages.", "She can speak three languages."], answer: "She can speak three languages.", explanation: "Modal verbs are never conjugated and are followed by the base verb form." },
        { question: "I ___ finish this by tomorrow. (determination)", type: "fill_blank", answer: "will", explanation: "Will expresses future intention or determination." },
      ],
    },
    {
      title: "Conditionals",
      category: "conditionals",
      difficulty: 3,
      content: `# Conditional Sentences

Conditionals express what happens if a condition is met.

## Types of Conditionals

### Zero Conditional (General Truths)
- **Structure:** If + simple present, simple present
- **Example:** *If you heat water to 100°C, it boils.*

### First Conditional (Real Future)
- **Structure:** If + simple present, will + base verb
- **Example:** *If it rains, I will take an umbrella.*

### Second Conditional (Unreal Present)
- **Structure:** If + simple past, would + base verb
- **Example:** *If I had more time, I would travel the world.*

### Third Conditional (Unreal Past)
- **Structure:** If + past perfect, would have + past participle
- **Example:** *If she had studied harder, she would have passed.*`,
      exercises: [
        { question: "If I ___ (be) rich, I would buy a yacht. (2nd conditional)", type: "fill_blank", answer: "were", explanation: "Second conditional uses simple past (were for all subjects in formal writing)" },
        { question: "If it rains tomorrow, we ___ (cancel) the trip.", type: "fill_blank", answer: "will cancel", explanation: "First conditional: If + simple present, will + base verb" },
        { question: "Which is a third conditional?", type: "multiple_choice", options: ["If I study, I will pass.", "If I studied, I would pass.", "If I had studied, I would have passed."], answer: "If I had studied, I would have passed.", explanation: "Third conditional: If + past perfect, would have + past participle" },
      ],
    },
  ];

  const lessonStmt = db.prepare("INSERT INTO grammar_lessons (title, content, category, difficulty) VALUES (?, ?, ?, ?)");
  const exStmt = db.prepare("INSERT INTO grammar_exercises (lesson_id, question, exercise_type, options, correct_answer, explanation) VALUES (?, ?, ?, ?, ?, ?)");

  for (const lesson of lessons) {
    const r = lessonStmt.run(lesson.title, lesson.content, lesson.category, lesson.difficulty);
    const lid = r.lastInsertRowid;
    for (const ex of lesson.exercises) {
      exStmt.run(lid, ex.question, ex.type, ex.options ? JSON.stringify(ex.options) : null, ex.answer, ex.explanation);
    }
  }
}

export async function GET() {
  try {
    const db = getDb();
    seedGrammar(db);
    const lessons = db.prepare("SELECT * FROM grammar_lessons ORDER BY difficulty, title").all() as any[];
    const exercises = db.prepare("SELECT * FROM grammar_exercises").all() as any[];

    const lessonsWithEx = lessons.map((l) => ({
      ...l,
      exercises: exercises
        .filter((e) => e.lesson_id === l.id)
        .map((e) => ({
          ...e,
          options: e.options ? JSON.parse(e.options) : null,
        })),
    }));

    return NextResponse.json(lessonsWithEx);
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch grammar" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = getDb();
    const { lessonId } = await request.json();
    db.prepare("UPDATE user_progress SET lessons_completed = lessons_completed + 1, total_xp = total_xp + 20 WHERE id = 1").run();
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to update progress" }, { status: 500 });
  }
}
