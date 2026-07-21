import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";

function seedListening(db: ReturnType<typeof getDb>) {
  const count = db.prepare("SELECT COUNT(*) as c FROM listening_exercises").get() as { c: number };
  if (count.c > 0) return;

  const exercises = [
    {
      text: "Hello, my name is Sarah and I work as a software engineer. I've been programming for five years now and I really enjoy solving complex problems with code.",
      question: "What is Sarah's profession?",
      options: ["Teacher", "Software engineer", "Doctor", "Designer"],
      answer: "Software engineer",
      difficulty: 1,
    },
    {
      text: "The meeting is scheduled for next Tuesday at 3 PM in the main conference room. Please bring your quarterly reports and be prepared to discuss the project timeline.",
      question: "When is the meeting?",
      options: ["Monday at 2 PM", "Tuesday at 3 PM", "Wednesday at 3 PM", "Thursday at 4 PM"],
      answer: "Tuesday at 3 PM",
      difficulty: 1,
    },
    {
      text: "Despite the challenges we faced during the initial phase, the team demonstrated remarkable resilience and adaptability. We managed to complete the project two weeks ahead of schedule.",
      question: "What does the speaker say about the team?",
      options: ["They gave up easily", "They showed resilience and adaptability", "They needed more time", "They worked slowly"],
      answer: "They showed resilience and adaptability",
      difficulty: 2,
    },
    {
      text: "The phenomenon of climate change has far-reaching implications for biodiversity. As temperatures rise, many species are forced to migrate to cooler regions or face extinction.",
      question: "What consequence of climate change is mentioned?",
      options: ["Economic growth", "Species migration and extinction risk", "Increased rainfall", "Technological advancement"],
      answer: "Species migration and extinction risk",
      difficulty: 3,
    },
  ];

  const stmt = db.prepare(
    "INSERT INTO listening_exercises (text, question, options, correct_answer, difficulty) VALUES (?, ?, ?, ?, ?)"
  );
  for (const e of exercises) {
    stmt.run(e.text, e.question, JSON.stringify(e.options), e.answer, e.difficulty);
  }
}

export async function GET() {
  try {
    const db = getDb();
    seedListening(db);
    const exercises = db.prepare("SELECT * FROM listening_exercises ORDER BY difficulty, id").all() as any[];
    return NextResponse.json(
      exercises.map((e) => ({ ...e, options: JSON.parse(e.options) }))
    );
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch listening" }, { status: 500 });
  }
}
