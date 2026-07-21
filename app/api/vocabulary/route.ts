import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";

// Seed vocabulary if empty
function seedVocabulary(db: ReturnType<typeof getDb>) {
  const count = db.prepare("SELECT COUNT(*) as c FROM vocabulary").get() as { c: number };
  if (count.c > 0) return;

  const words = [
    { word: "Eloquent", definition: "Fluent or persuasive in speaking or writing", example: "She gave an eloquent speech at the conference.", category: "advanced", difficulty: 3 },
    { word: "Perseverance", definition: "Continued effort to do or achieve something despite difficulty", example: "His perseverance paid off after years of practice.", category: "motivation", difficulty: 2 },
    { word: "Ambiguous", definition: "Open to more than one interpretation; not having one obvious meaning", example: "The contract terms were ambiguous and needed clarification.", category: "academic", difficulty: 3 },
    { word: "Benevolent", definition: "Well meaning and kindly; generous", example: "The benevolent organization donated millions to charity.", category: "character", difficulty: 2 },
    { word: "Collaborate", definition: "Work jointly on an activity or project", example: "The two companies decided to collaborate on the new product.", category: "work", difficulty: 1 },
    { word: "Diligent", definition: "Having or showing care and conscientiousness in work", example: "She is a diligent student who never misses a deadline.", category: "character", difficulty: 2 },
    { word: "Ephemeral", definition: "Lasting for a very short time; transitory", example: "Fame can be ephemeral in the world of social media.", category: "advanced", difficulty: 3 },
    { word: "Facilitate", definition: "Make an action or process easy or easier", example: "Technology facilitates communication across the globe.", category: "academic", difficulty: 2 },
    { word: "Gratitude", definition: "The quality of being thankful; readiness to show appreciation", example: "She expressed her gratitude with a heartfelt thank-you note.", category: "emotion", difficulty: 1 },
    { word: "Innovate", definition: "Make changes in something established by introducing new methods or ideas", example: "Companies must innovate to stay competitive.", category: "work", difficulty: 1 },
    { word: "Jubilant", definition: "Feeling or expressing great happiness and triumph", example: "The team was jubilant after winning the championship.", category: "emotion", difficulty: 2 },
    { word: "Meticulous", definition: "Showing great attention to detail; very careful and precise", example: "She is meticulous in her approach to quality control.", category: "character", difficulty: 2 },
    { word: "Nuance", definition: "A subtle difference in or shade of meaning, expression, or sound", example: "Understanding cultural nuance is key to good communication.", category: "academic", difficulty: 3 },
    { word: "Optimistic", definition: "Hopeful and confident about the future", example: "Despite the setbacks, he remained optimistic about the outcome.", category: "emotion", difficulty: 1 },
    { word: "Profound", definition: "Very great or intense; having deep insight or understanding", example: "The book had a profound impact on her thinking.", category: "advanced", difficulty: 2 },
  ];

  const stmt = db.prepare(
    "INSERT INTO vocabulary (word, definition, example, category, difficulty) VALUES (?, ?, ?, ?, ?)"
  );
  for (const w of words) {
    stmt.run(w.word, w.definition, w.example, w.category, w.difficulty);
  }
}

export async function GET(request: Request) {
  try {
    const db = getDb();
    seedVocabulary(db);
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const query = category && category !== "all"
      ? db.prepare("SELECT * FROM vocabulary WHERE category = ? ORDER BY difficulty, word").all(category)
      : db.prepare("SELECT * FROM vocabulary ORDER BY difficulty, word").all();
    return NextResponse.json(query);
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch vocabulary" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = getDb();
    const body = await request.json();
    const { word, definition, example, category, difficulty } = body;
    if (!word || !definition) {
      return NextResponse.json({ error: "Word and definition are required" }, { status: 400 });
    }
    const result = db
      .prepare("INSERT INTO vocabulary (word, definition, example, category, difficulty) VALUES (?, ?, ?, ?, ?)")
      .run(word, definition, example || null, category || "basic", difficulty || 1);
    return NextResponse.json({ id: result.lastInsertRowid, word, definition, example, category, difficulty });
  } catch (e) {
    return NextResponse.json({ error: "Failed to create word" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const db = getDb();
    const { id, mastered } = await request.json();
    db.prepare("UPDATE vocabulary SET mastered = ? WHERE id = ?").run(mastered ? 1 : 0, id);
    if (mastered) {
      db.prepare("UPDATE user_progress SET words_learned = words_learned + 1, total_xp = total_xp + 10 WHERE id = 1").run();
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}
