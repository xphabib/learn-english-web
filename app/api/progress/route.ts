import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const db = getDb();
    const progress = db.prepare("SELECT * FROM user_progress WHERE id = 1").get();
    return NextResponse.json(progress || { total_xp: 0, current_streak: 0, words_learned: 0, lessons_completed: 0, quizzes_taken: 0 });
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch progress" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = getDb();
    const { xp, streak, wordsLearned, lessonsCompleted, quizzesTaken } = await request.json();

    const updates: string[] = [];
    const params: any[] = [];

    if (xp !== undefined) {
      updates.push("total_xp = total_xp + ?");
      params.push(xp);
    }
    if (streak !== undefined) {
      updates.push("current_streak = ?");
      params.push(streak);
    }
    if (wordsLearned !== undefined) {
      updates.push("words_learned = words_learned + ?");
      params.push(wordsLearned);
    }
    if (lessonsCompleted !== undefined) {
      updates.push("lessons_completed = lessons_completed + ?");
      params.push(lessonsCompleted);
    }
    if (quizzesTaken !== undefined) {
      updates.push("quizzes_taken = quizzes_taken + ?");
      params.push(quizzesTaken);
    }

    updates.push("last_activity_date = ?");
    params.push(new Date().toISOString().split("T")[0]);

    params.push(1); // WHERE id = 1

    if (updates.length > 0) {
      db.prepare(`UPDATE user_progress SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    }

    const progress = db.prepare("SELECT * FROM user_progress WHERE id = 1").get();
    return NextResponse.json(progress);
  } catch (e) {
    return NextResponse.json({ error: "Failed to update progress" }, { status: 500 });
  }
}
