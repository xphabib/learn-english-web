import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "english_learning.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS vocabulary (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word TEXT NOT NULL,
      definition TEXT NOT NULL,
      example TEXT,
      category TEXT DEFAULT 'basic',
      difficulty INTEGER DEFAULT 1,
      mastered INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS grammar_lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL,
      difficulty INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS grammar_exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lesson_id INTEGER NOT NULL,
      question TEXT NOT NULL,
      exercise_type TEXT NOT NULL CHECK(exercise_type IN ('fill_blank', 'multiple_choice', 'sentence_correction')),
      options TEXT,
      correct_answer TEXT NOT NULL,
      explanation TEXT,
      FOREIGN KEY (lesson_id) REFERENCES grammar_lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reading_passages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      difficulty INTEGER DEFAULT 1,
      category TEXT DEFAULT 'general'
    );

    CREATE TABLE IF NOT EXISTS reading_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      passage_id INTEGER NOT NULL,
      question TEXT NOT NULL,
      options TEXT NOT NULL,
      correct_answer TEXT NOT NULL,
      FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS listening_exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      question TEXT NOT NULL,
      options TEXT NOT NULL,
      correct_answer TEXT NOT NULL,
      difficulty INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS quiz_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_type TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      completed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      total_xp INTEGER DEFAULT 0,
      current_streak INTEGER DEFAULT 0,
      last_activity_date TEXT,
      words_learned INTEGER DEFAULT 0,
      lessons_completed INTEGER DEFAULT 0,
      quizzes_taken INTEGER DEFAULT 0
    );
  `);

  // Ensure at least one progress row exists
  const count = db.prepare("SELECT COUNT(*) as count FROM user_progress").get() as { count: number };
  if (count.count === 0) {
    db.prepare("INSERT INTO user_progress (total_xp, current_streak, last_activity_date) VALUES (0, 0, ?)").run(
      new Date().toISOString().split("T")[0]
    );
  }
}

export default getDb;
