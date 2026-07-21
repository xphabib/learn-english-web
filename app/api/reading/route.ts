import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";

function seedReading(db: ReturnType<typeof getDb>) {
  const count = db.prepare("SELECT COUNT(*) as c FROM reading_passages").get() as { c: number };
  if (count.c > 0) return;

  const passages = [
    {
      title: "The Benefits of Learning Languages",
      category: "education",
      difficulty: 1,
      content: `Learning a new language offers numerous benefits beyond just communication. Studies have shown that bilingual individuals often demonstrate enhanced cognitive abilities, including better problem-solving skills and improved memory. The process of learning another language requires the brain to recognize, negotiate meaning, and communicate in different language systems, which strengthens the brain's executive function.

Additionally, knowing multiple languages can open doors to new career opportunities in our increasingly globalized world. Many international companies value employees who can communicate with clients and partners in their native languages. This skill can set job candidates apart in competitive markets.

Beyond practical benefits, learning languages also provides cultural insights. Understanding another language allows learners to appreciate literature, films, and music in their original form, gaining a deeper connection to different cultures and perspectives.`,
      questions: [
        { question: "What cognitive benefit is mentioned for bilingual individuals?", options: ["Better athletic ability", "Enhanced problem-solving skills", "Faster typing speed", "Improved eyesight"], answer: "Enhanced problem-solving skills" },
        { question: "According to the passage, why do companies value multilingual employees?", options: ["They work faster", "They can communicate with international clients", "They need less training", "They take fewer breaks"], answer: "They can communicate with international clients" },
        { question: "What cultural benefit is mentioned in the passage?", options: ["Better cooking skills", "Appreciation of literature in original form", "Understanding local sports", "Learning traditional dances"], answer: "Appreciation of literature in original form" },
      ],
    },
    {
      title: "The Evolution of Technology",
      category: "technology",
      difficulty: 2,
      content: `The pace of technological advancement in the 21st century has been unprecedented. From the advent of smartphones to artificial intelligence, technology has fundamentally transformed how we live, work, and communicate. The smartphone revolution, beginning in the late 2000s, put powerful computing devices in the pockets of billions of people worldwide, democratizing access to information and connectivity.

Artificial intelligence and machine learning have emerged as transformative forces across industries. These technologies are now being applied to healthcare diagnostics, financial forecasting, autonomous vehicles, and countless other applications. The ability of machines to learn from data and improve their performance over time represents a paradigm shift in how we approach complex problems.

However, this rapid technological progress also raises important questions about privacy, employment, and the digital divide. As technology becomes increasingly integrated into daily life, society must grapple with ensuring equitable access and addressing the potential displacement of workers in certain industries. Balancing innovation with ethical considerations remains one of the key challenges of our time.`,
      questions: [
        { question: "When did the smartphone revolution begin according to the passage?", options: ["Early 1990s", "Late 2000s", "Mid 2010s", "Early 2020s"], answer: "Late 2000s" },
        { question: "Which of the following is NOT mentioned as an application of AI?", options: ["Healthcare diagnostics", "Weather prediction", "Financial forecasting", "Autonomous vehicles"], answer: "Weather prediction" },
        { question: "What challenge is mentioned regarding rapid technological progress?", options: ["Environmental pollution", "Language barriers", "Balancing innovation with ethical considerations", "Space exploration"], answer: "Balancing innovation with ethical considerations" },
      ],
    },
    {
      title: "Climate Change and Renewable Energy",
      category: "environment",
      difficulty: 3,
      content: `Climate change represents one of the most pressing challenges facing humanity in the 21st century. The scientific consensus is clear: human activities, particularly the burning of fossil fuels, have led to a significant increase in atmospheric carbon dioxide levels, resulting in global temperature rises and increasingly severe weather patterns. The consequences of inaction are dire, including rising sea levels, ecosystem disruption, and threats to food security.

In response to this crisis, renewable energy technologies have emerged as crucial tools in the transition to a sustainable future. Solar and wind power have experienced dramatic cost reductions over the past decade, making them competitive with or even cheaper than fossil fuels in many regions. Energy storage technologies, particularly advanced battery systems, are addressing the intermittency challenges associated with renewable sources, enabling more reliable integration into electrical grids.

However, the transition to renewable energy requires more than just technological innovation. It demands comprehensive policy frameworks, significant infrastructure investments, and changes in consumer behavior. Governments worldwide are implementing various strategies, from carbon pricing mechanisms to renewable energy mandates, to accelerate this transition. International cooperation remains essential, as climate change is a global problem that requires coordinated action across borders. The success of these efforts will determine the environmental legacy we leave for future generations.`,
      questions: [
        { question: "What is identified as the primary cause of increased atmospheric CO2?", options: ["Volcanic eruptions", "Natural climate cycles", "Burning of fossil fuels", "Ocean evaporation"], answer: "Burning of fossil fuels" },
        { question: "What challenge of renewable energy is specifically mentioned?", options: ["High maintenance costs", "Intermittency issues", "Land requirements", "Noise pollution"], answer: "Intermittency issues" },
        { question: "According to the passage, what does the renewable energy transition require beyond technology?", options: ["More scientists", "Policy frameworks and infrastructure investments", "Foreign aid", "Military support"], answer: "Policy frameworks and infrastructure investments" },
      ],
    },
  ];

  const passageStmt = db.prepare("INSERT INTO reading_passages (title, content, difficulty, category) VALUES (?, ?, ?, ?)");
  const questionStmt = db.prepare("INSERT INTO reading_questions (passage_id, question, options, correct_answer) VALUES (?, ?, ?, ?)");

  for (const p of passages) {
    const r = passageStmt.run(p.title, p.content, p.difficulty, p.category);
    const pid = r.lastInsertRowid;
    for (const q of p.questions) {
      questionStmt.run(pid, q.question, JSON.stringify(q.options), q.answer);
    }
  }
}

export async function GET() {
  try {
    const db = getDb();
    seedReading(db);
    const passages = db.prepare("SELECT * FROM reading_passages ORDER BY difficulty, title").all() as any[];
    const questions = db.prepare("SELECT * FROM reading_questions").all() as any[];

    const passagesWithQ = passages.map((p) => ({
      ...p,
      questions: questions
        .filter((q) => q.passage_id === p.id)
        .map((q) => ({ ...q, options: JSON.parse(q.options) })),
    }));

    return NextResponse.json(passagesWithQ);
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch reading" }, { status: 500 });
  }
}
