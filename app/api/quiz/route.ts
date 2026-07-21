import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const db = getDb();
    const results = db.prepare("SELECT * FROM quiz_results ORDER BY completed_at DESC LIMIT 20").all();
    return NextResponse.json(results);
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch quiz results" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = getDb();
    const { quiz_type, score, total } = await request.json();

    const result = db
      .prepare("INSERT INTO quiz_results (quiz_type, score, total) VALUES (?, ?, ?)")
      .run(quiz_type, score, total);

    const xpGained = Math.floor((score / total) * 50);
    db.prepare("UPDATE user_progress SET quizzes_taken = quizzes_taken + 1, total_xp = total_xp + ? WHERE id = 1").run(xpGained);

    return NextResponse.json({ id: result.lastInsertRowid, xpGained });
  } catch (e) {
    return NextResponse.json({ error: "Failed to save quiz result" }, { status: 500 });
  }
}
