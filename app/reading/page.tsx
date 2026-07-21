"use client";
import { useEffect, useState } from "react";
import { FileText, CheckCircle, XCircle } from "lucide-react";

interface Question {
  id: number;
  question: string;
  options: string[];
  correct_answer: string;
}

interface Passage {
  id: number;
  title: string;
  content: string;
  difficulty: number;
  category: string;
  questions: Question[];
}

export default function ReadingPage() {
  const [passages, setPassages] = useState<Passage[]>([]);
  const [selectedPassage, setSelectedPassage] = useState<Passage | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    fetch("/api/reading")
      .then((r) => r.json())
      .then((data) => {
        setPassages(data);
        if (data.length > 0) setSelectedPassage(data[0]);
      })
      .catch(console.error);
  }, []);

  const selectPassage = (p: Passage) => {
    setSelectedPassage(p);
    setCurrentQ(0);
    setAnswers({});
    setSubmitted(false);
    setScore(0);
  };

  const submitAnswers = () => {
    if (!selectedPassage) return;
    let correct = 0;
    selectedPassage.questions.forEach((q) => {
      if (answers[q.id] === q.correct_answer) correct++;
    });
    setScore(correct);
    setSubmitted(true);

    fetch("/api/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quiz_type: "reading", score: correct, total: selectedPassage.questions.length }),
    }).catch(console.error);
  };

  if (!selectedPassage) {
    return <div className="text-center py-12">Loading...</div>;
  }

  const allAnswered = selectedPassage.questions.every((q) => answers[q.id]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg">
            <FileText className="text-white" size={24} />
          </div>
          Reading Comprehension
        </h1>
        <p className="text-muted-foreground mt-1">Improve your reading skills</p>
      </div>

      {/* Passage Selector */}
      <div className="flex gap-2 flex-wrap">
        {passages.map((p) => (
          <button
            key={p.id}
            onClick={() => selectPassage(p)}
            className={`px-4 py-2 rounded-xl font-medium transition-all ${
              selectedPassage.id === p.id
                ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg"
                : "bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-800 hover:border-green-300"
            }`}
          >
            {p.title}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Passage */}
        <div className="lg:col-span-3 bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{selectedPassage.title}</h2>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-sm font-medium">
                {selectedPassage.category}
              </span>
              <span className="px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 text-sm font-medium">
                Level {selectedPassage.difficulty}
              </span>
            </div>
          </div>
          <div className="prose prose-sm dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 leading-relaxed">
            {selectedPassage.content.split("\n\n").map((para, i) => (
              <p key={i} className="mb-4">
                {para}
              </p>
            ))}
          </div>
        </div>

        {/* Questions */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Questions</h3>
          <div className="space-y-6">
            {selectedPassage.questions.map((q, idx) => (
              <div key={q.id} className="space-y-3">
                <p className="font-medium text-gray-900 dark:text-white">
                  {idx + 1}. {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const isSelected = answers[q.id] === opt;
                    const isCorrect = opt === q.correct_answer;
                    const showCorrect = submitted && isCorrect;
                    const showWrong = submitted && isSelected && !isCorrect;

                    return (
                      <button
                        key={opt}
                        onClick={() => !submitted && setAnswers({ ...answers, [q.id]: opt })}
                        disabled={submitted}
                        className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all flex items-center gap-2 ${
                          showCorrect
                            ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                            : showWrong
                            ? "border-red-500 bg-red-50 dark:bg-red-900/20"
                            : isSelected
                            ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                            : "border-gray-200 dark:border-gray-800 hover:border-green-300"
                        } ${submitted ? "opacity-100" : ""}`}
                      >
                        <span className="flex-1">{opt}</span>
                        {showCorrect && <CheckCircle size={18} className="text-green-600" />}
                        {showWrong && <XCircle size={18} className="text-red-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {submitted && (
            <div className="mt-6 p-4 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/10 dark:to-cyan-900/10 rounded-xl border border-blue-100 dark:border-blue-800">
              <p className="text-center text-xl font-bold text-gray-900 dark:text-white">
                Score: {score} / {selectedPassage.questions.length}
              </p>
              <p className="text-center text-sm text-muted-foreground mt-1">
                {score === selectedPassage.questions.length ? "Perfect! 🎉" : "Keep practicing!"}
              </p>
            </div>
          )}

          {!submitted && (
            <button
              onClick={submitAnswers}
              disabled={!allAnswered}
              className="w-full mt-6 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Submit Answers
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
