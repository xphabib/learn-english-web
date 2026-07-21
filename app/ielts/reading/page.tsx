"use client";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen, Sparkles, RotateCcw, CheckCircle, XCircle, ArrowRight, Trophy } from "lucide-react";

interface Question {
  type: "mcq" | "tfng" | "fill";
  question: string;
  options?: string[];
  correctAnswer: string;
}

interface Passage {
  title: string;
  text: string;
  questions: Question[];
}

interface State {
  examType: "academic" | "general";
  passageNum: number;
  passage: Passage | null;
  answers: Record<number, string>;
  submitted: boolean;
  loading: boolean;
  score: number;
  totalScore: number;
  evaluation: string;
  bandScore: number;
  loadingEvaluation: boolean;
  done: boolean;
}

function getBandScore(correct: number): number {
  if (correct >= 39) return 9;
  if (correct >= 37) return 8.5;
  if (correct >= 35) return 8;
  if (correct >= 33) return 7.5;
  if (correct >= 30) return 7;
  if (correct >= 26) return 6.5;
  if (correct >= 23) return 6;
  if (correct >= 19) return 5.5;
  if (correct >= 15) return 5;
  if (correct >= 13) return 4.5;
  return 4;
}

function IELTSReadingInner() {
  const searchParams = useSearchParams();
  const examTypeParam = (searchParams.get("type") || "academic") as "academic" | "general";

  const [state, setState] = useState<State>({
    examType: examTypeParam,
    passageNum: 0,
    passage: null,
    answers: {},
    submitted: false,
    loading: false,
    score: 0,
    totalScore: 0,
    evaluation: "",
    bandScore: 0,
    loadingEvaluation: false,
    done: false,
  });

  const loadPassage = async (num: number, prevTotal: number) => {
    setState((p) => ({ ...p, passageNum: num, passage: null, answers: {}, submitted: false, loading: true, score: 0 }));

    const topics = ["environment and technology", "history and society", "science and health"];
    const topic = topics[num - 1];

    const prompt = `Generate an IELTS ${state.examType === "academic" ? "Academic" : "General Training"} Reading passage about "${topic}".
The passage should be 300-400 words, formal, and informative.
Then create exactly 13 comprehension questions: mix of multiple choice (MCQ), True/False/Not Given (TFNG), and fill-in-the-blank (fill).
Return ONLY this JSON (no extra text):
{
  "title": "...",
  "text": "...",
  "questions": [
    {"type":"mcq","question":"...","options":["A","B","C","D"],"correctAnswer":"A"},
    {"type":"tfng","question":"...","correctAnswer":"True"},
    {"type":"fill","question":"The ___ is important because...","correctAnswer":"word"}
  ]
}`;

    try {
      const res = await fetch("/api/ai-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: prompt }) });
      const data = await res.json();
      let passage: Passage | null = null;
      try {
        const json = data.message.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        passage = JSON.parse(json);
      } catch { passage = null; }
      setState((p) => ({ ...p, passage, loading: false }));
    } catch {
      setState((p) => ({ ...p, loading: false }));
    }
  };

  const submit = async () => {
    if (!state.passage) return;
    let correct = 0;
    state.passage.questions.forEach((q, i) => {
      if ((state.answers[i] || "").trim().toLowerCase() === q.correctAnswer.toLowerCase()) correct++;
    });
    const newTotal = state.totalScore + correct;
    setState((p) => ({ ...p, submitted: true, score: correct }));

    if (state.passageNum === 3) {
      const band = getBandScore(newTotal);
      setState((p) => ({ ...p, loadingEvaluation: true, bandScore: band, totalScore: newTotal }));
      try {
        const evalPrompt = `A student completed the IELTS Reading test (${state.examType}).
Score: ${newTotal}/39 — Band ${band}.
Provide encouragement, 2-3 tips to improve IELTS Reading, and actionable next steps. No bold formatting.`;
        const res = await fetch("/api/ai-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: evalPrompt }) });
        const data = await res.json();
        setState((p) => ({ ...p, evaluation: data.message.replace(/\*\*/g, ""), loadingEvaluation: false, done: true, totalScore: newTotal }));
      } catch {
        setState((p) => ({ ...p, evaluation: `You scored ${newTotal}/39. Band ${band}.`, loadingEvaluation: false, done: true }));
      }
    } else {
      setState((p) => ({ ...p, totalScore: newTotal }));
    }
  };

  if (state.passageNum === 0) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg">
            <BookOpen className="text-white" size={24} />
          </div>
          IELTS Reading
        </h1>
        <p className="text-muted-foreground capitalize">{state.examType} · 3 Passages · 39 Questions</p>
        <div className="grid gap-3">
          {["Environment & Technology", "History & Society", "Science & Health"].map((t, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">{i + 1}</div>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{t} — 13 questions</span>
            </div>
          ))}
        </div>
        <button
          onClick={() => loadPassage(1, 0)}
          className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-bold text-lg hover:shadow-lg transition-all flex items-center justify-center gap-2"
        >
          Start Test <ArrowRight size={20} />
        </button>
      </div>
    );
  }

  if (state.loading) {
    return (
      <div className="max-w-3xl mx-auto flex flex-col items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mb-4" />
        <p className="text-lg font-medium text-gray-900 dark:text-white">Generating Passage {state.passageNum}…</p>
      </div>
    );
  }

  if (state.loadingEvaluation) {
    return (
      <div className="max-w-3xl mx-auto flex flex-col items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mb-4" />
        <p className="text-lg font-medium text-gray-900 dark:text-white">AI is evaluating your performance…</p>
      </div>
    );
  }

  if (state.done && state.evaluation) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl p-8 text-white shadow-xl text-center">
          <BookOpen size={48} className="mx-auto mb-3 opacity-80" />
          <h2 className="text-3xl font-bold mb-1">Reading Complete!</h2>
          <div className="text-6xl font-bold my-4">{state.totalScore}/39</div>
          <p className="text-xl text-white/90">Band Score: <span className="font-bold">{state.bandScore}</span></p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-2 mb-4"><Sparkles size={18} className="text-emerald-500" /><h3 className="text-lg font-bold text-gray-900 dark:text-white">AI Feedback</h3></div>
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/10 dark:to-teal-900/10 rounded-xl p-5 border border-emerald-100 dark:border-emerald-800">
            <p className="text-gray-900 dark:text-white leading-relaxed whitespace-pre-wrap">{state.evaluation}</p>
          </div>
        </div>
        <a href="/ielts" className="block w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-medium text-center hover:shadow-lg transition-all">
          Back to IELTS Hub
        </a>
      </div>
    );
  }

  const { passage } = state;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg">
            <BookOpen className="text-white" size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Passage {state.passageNum} of 3</h1>
            <p className="text-xs text-muted-foreground capitalize">{state.examType} · 13 questions</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-yellow-50 dark:bg-yellow-900/20 px-4 py-2 rounded-xl border border-yellow-200 dark:border-yellow-800 flex items-center gap-1">
            <Trophy size={16} className="text-yellow-600" />
            <span className="font-bold text-sm text-gray-900 dark:text-white">{state.totalScore + (state.submitted ? state.score : 0)}/39</span>
          </div>
          <a href="/ielts" className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 hover:dark:bg-gray-700 transition-colors">
            <RotateCcw size={18} />
          </a>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Passage */}
        <div className="lg:col-span-3 bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{passage?.title}</h2>
          <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{passage?.text}</div>
        </div>

        {/* Questions */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Questions</h3>
          <div className="space-y-5">
            {passage?.questions.map((q, i) => (
              <div key={i}>
                <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">{i + 1}. {q.question}</p>
                {q.type === "mcq" && q.options ? (
                  <div className="space-y-1.5">
                    {q.options.map((opt) => {
                      const sel = state.answers[i] === opt;
                      const correct = opt === q.correctAnswer;
                      return (
                        <button
                          key={opt}
                          onClick={() => !state.submitted && setState((p) => ({ ...p, answers: { ...p.answers, [i]: opt } }))}
                          disabled={state.submitted}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-sm transition-all flex items-center gap-2 ${
                            state.submitted && correct ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                            : state.submitted && sel && !correct ? "border-red-500 bg-red-50 dark:bg-red-900/20"
                            : sel ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20"
                            : "border-gray-200 dark:border-gray-700 hover:border-emerald-300"
                          }`}
                        >
                          <span className="flex-1">{opt}</span>
                          {state.submitted && correct && <CheckCircle size={14} className="text-green-600" />}
                          {state.submitted && sel && !correct && <XCircle size={14} className="text-red-600" />}
                        </button>
                      );
                    })}
                  </div>
                ) : q.type === "tfng" ? (
                  <div className="flex gap-2">
                    {["True", "False", "Not Given"].map((opt) => {
                      const sel = state.answers[i] === opt;
                      const correct = opt === q.correctAnswer;
                      return (
                        <button
                          key={opt}
                          onClick={() => !state.submitted && setState((p) => ({ ...p, answers: { ...p.answers, [i]: opt } }))}
                          disabled={state.submitted}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                            state.submitted && correct ? "border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700"
                            : state.submitted && sel && !correct ? "border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700"
                            : sel ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700"
                            : "border-gray-200 dark:border-gray-700 hover:border-emerald-300 text-gray-700 dark:text-gray-300"
                          }`}
                        >{opt}</button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={state.answers[i] || ""}
                    onChange={(e) => !state.submitted && setState((p) => ({ ...p, answers: { ...p.answers, [i]: e.target.value } }))}
                    disabled={state.submitted}
                    placeholder="Your answer…"
                    className={`w-full px-3 py-2 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                      state.submitted && (state.answers[i] || "").toLowerCase() === q.correctAnswer.toLowerCase()
                        ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                        : state.submitted ? "border-red-500 bg-red-50 dark:bg-red-900/20"
                        : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
                    }`}
                  />
                )}
                {state.submitted && !["mcq","tfng"].includes(q.type) && (
                  <p className="text-xs text-muted-foreground mt-1">Answer: <span className="font-medium text-gray-900 dark:text-white">{q.correctAnswer}</span></p>
                )}
              </div>
            ))}
          </div>

          {!state.submitted ? (
            <button
              onClick={submit}
              disabled={!passage}
              className="w-full mt-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50"
            >
              Submit Passage {state.passageNum}
            </button>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/10 dark:to-teal-900/10 rounded-xl p-4 border border-emerald-100 dark:border-emerald-800 text-center">
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{state.score}/13</p>
                <p className="text-sm text-muted-foreground">Passage {state.passageNum} Score</p>
              </div>
              {state.passageNum < 3 ? (
                <button
                  onClick={() => loadPassage(state.passageNum + 1, state.totalScore)}
                  className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-medium hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  Passage {state.passageNum + 1} <ArrowRight size={18} />
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function IELTSReadingPage() {
  return <Suspense><IELTSReadingInner /></Suspense>;
}
