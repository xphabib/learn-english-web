"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Headphones, Volume2, CheckCircle, XCircle, Sparkles, RotateCcw, Trophy, ArrowRight, BarChart2 } from "lucide-react";

interface Exercise {
  text: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

interface State {
  examType: "academic" | "general";
  section: number;
  exercises: Exercise[];
  currentExercise: number;
  answer: string;
  submitted: boolean;
  isCorrect: boolean;
  loading: boolean;
  totalScore: number;
  totalAnswered: number;
  evaluation: string;
  bandScore: number;
  loadingEvaluation: boolean;
  isSpeaking: boolean;
  audioUrl: string | null;
  loadingAudio: boolean;
  done: boolean;
}

const sectionDescriptions = [
  "Social conversation between two people in an everyday context",
  "A monologue on a topic of general interest",
  "A conversation between up to four people in an educational or training context",
  "A monologue on an academic subject",
];

function getBandScore(correct: number): number {
  if (correct >= 39) return 9;
  if (correct >= 37) return 8.5;
  if (correct >= 35) return 8;
  if (correct >= 33) return 7.5;
  if (correct >= 30) return 7;
  if (correct >= 27) return 6.5;
  if (correct >= 23) return 6;
  if (correct >= 20) return 5.5;
  if (correct >= 16) return 5;
  if (correct >= 13) return 4.5;
  if (correct >= 10) return 4;
  if (correct >= 8)  return 3.5;
  return 3;
}

function IELTSListeningInner() {
  const searchParams = useSearchParams();
  const examTypeParam = (searchParams.get("type") || "academic") as "academic" | "general";

  const [state, setState] = useState<State>({
    examType: examTypeParam,
    section: 0,
    exercises: [],
    currentExercise: 0,
    answer: "",
    submitted: false,
    isCorrect: false,
    loading: false,
    totalScore: 0,
    totalAnswered: 0,
    evaluation: "",
    bandScore: 0,
    loadingEvaluation: false,
    isSpeaking: false,
    audioUrl: null,
    loadingAudio: false,
    done: false,
  });

  const loadSection = async (section: number, examType: "academic" | "general", prevScore: number, prevAnswered: number) => {
    setState((p) => ({ ...p, section, exercises: [], currentExercise: 0, answer: "", submitted: false, loading: true }));

    const prompt = `Create 10 IELTS Listening Section ${section} exercises for ${examType === "academic" ? "Academic" : "General Training"} IELTS.
Section ${section} context: ${sectionDescriptions[section - 1]}.
Each exercise must have a spoken text (2-3 natural sentences) and a comprehension question with 4 options.
Return ONLY a JSON array:
[{"text":"...","question":"...","options":["A","B","C","D"],"correctAnswer":"A","explanation":"..."}]`;

    try {
      const res = await fetch("/api/ai-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: prompt }) });
      const data = await res.json();
      let exercises: Exercise[] = [];
      try {
        const json = data.message.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        exercises = JSON.parse(json);
      } catch { exercises = []; }
      setState((p) => ({ ...p, exercises, loading: false }));
    } catch {
      setState((p) => ({ ...p, loading: false }));
    }
  };

  const speak = async (text: string) => {
    if (state.audioUrl) URL.revokeObjectURL(state.audioUrl);
    setState((p) => ({ ...p, loadingAudio: true }));
    try {
      const res = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const data = await res.json();
      const bytes = new Uint8Array(atob(data.audio).split("").map((c) => c.charCodeAt(0)));
      const audioUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
      const audio = new Audio(audioUrl);
      audio.onplay = () => setState((p) => ({ ...p, isSpeaking: true, loadingAudio: false }));
      audio.onended = () => setState((p) => ({ ...p, isSpeaking: false }));
      audio.onerror = () => setState((p) => ({ ...p, isSpeaking: false, loadingAudio: false }));
      setState((p) => ({ ...p, audioUrl }));
      await audio.play();
    } catch {
      setState((p) => ({ ...p, loadingAudio: false }));
    }
  };

  const submitAnswer = () => {
    const ex = state.exercises[state.currentExercise];
    if (!ex) return;
    const correct = state.answer === ex.correctAnswer;
    setState((p) => ({ ...p, submitted: true, isCorrect: correct, totalScore: correct ? p.totalScore + 1 : p.totalScore, totalAnswered: p.totalAnswered + 1 }));
  };

  const next = async () => {
    if (state.audioUrl) URL.revokeObjectURL(state.audioUrl);

    const isLastInSection = state.currentExercise >= state.exercises.length - 1;
    const isLastSection = state.section >= 4;

    if (!isLastInSection) {
      setState((p) => ({ ...p, currentExercise: p.currentExercise + 1, answer: "", submitted: false, audioUrl: null }));
      return;
    }

    if (isLastSection) {
      // Done — evaluate
      const newScore = state.totalScore;
      const band = getBandScore(newScore);
      setState((p) => ({ ...p, loadingEvaluation: true, audioUrl: null, bandScore: band }));
      try {
        const evalPrompt = `A student completed the IELTS Listening test (${state.examType}).
Score: ${newScore}/40 — Band ${band}.
Provide encouragement, 2-3 tips to improve IELTS Listening, and next steps. No bold formatting.`;
        const res = await fetch("/api/ai-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: evalPrompt }) });
        const data = await res.json();
        setState((p) => ({ ...p, evaluation: data.message.replace(/\*\*/g, ""), loadingEvaluation: false, done: true }));
      } catch {
        setState((p) => ({ ...p, evaluation: `You scored ${newScore}/40. Band ${band}. Keep practising!`, loadingEvaluation: false, done: true }));
      }
      return;
    }

    // Next section
    await loadSection(state.section + 1, state.examType, state.totalScore, state.totalAnswered + 1);
  };

  if (state.section === 0) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
              <Headphones className="text-white" size={24} />
            </div>
            IELTS Listening
          </h1>
          <p className="text-muted-foreground mt-1 capitalize">{state.examType} · 4 Sections · 40 Questions</p>
        </div>
        <div className="grid gap-4">
          {sectionDescriptions.map((desc, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 rounded-xl p-5 border border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">{i + 1}</div>
                <p className="text-sm text-gray-700 dark:text-gray-300">{desc}</p>
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={() => loadSection(1, state.examType, 0, 0)}
          className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-bold text-lg hover:shadow-lg transition-all flex items-center justify-center gap-2"
        >
          Start Test <ArrowRight size={20} />
        </button>
      </div>
    );
  }

  if (state.loading) {
    return (
      <div className="max-w-3xl mx-auto flex flex-col items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4" />
        <p className="text-lg font-medium text-gray-900 dark:text-white">Generating Section {state.section}…</p>
      </div>
    );
  }

  if (state.done && state.evaluation) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-8 text-white shadow-xl text-center">
          <Headphones size={48} className="mx-auto mb-3 opacity-80" />
          <h2 className="text-3xl font-bold mb-1">Listening Complete!</h2>
          <div className="text-6xl font-bold my-4">{state.totalScore}/40</div>
          <p className="text-xl text-white/90">Band Score: <span className="font-bold">{state.bandScore}</span></p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles size={18} className="text-blue-500" />
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">AI Feedback</h3>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/10 dark:to-cyan-900/10 rounded-xl p-5 border border-blue-100 dark:border-blue-800">
            <p className="text-gray-900 dark:text-white leading-relaxed whitespace-pre-wrap">{state.evaluation}</p>
          </div>
        </div>
        <a href="/ielts" className="block w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-medium text-center hover:shadow-lg transition-all">
          Back to IELTS Hub
        </a>
      </div>
    );
  }

  if (state.loadingEvaluation) {
    return (
      <div className="max-w-3xl mx-auto flex flex-col items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4" />
        <p className="text-lg font-medium text-gray-900 dark:text-white">AI is evaluating your performance…</p>
      </div>
    );
  }

  const exercise = state.exercises[state.currentExercise];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
            <Headphones className="text-white" size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Section {state.section} of 4</h1>
            <p className="text-xs text-muted-foreground">Question {state.currentExercise + 1} of {state.exercises.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-yellow-50 dark:bg-yellow-900/20 px-4 py-2 rounded-xl border border-yellow-200 dark:border-yellow-800 flex items-center gap-1">
            <Trophy size={16} className="text-yellow-600" />
            <span className="font-bold text-gray-900 dark:text-white text-sm">{state.totalScore}/40</span>
          </div>
          <a href="/ielts" className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
            <RotateCcw size={18} />
          </a>
        </div>
      </div>

      {/* Audio Card */}
      <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-8 text-white shadow-xl text-center">
        <div className={`w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3 ${state.isSpeaking ? "animate-pulse" : ""}`}>
          <Volume2 size={40} />
        </div>
        <p className="mb-4 text-white/90">Listen to the audio, then answer the question</p>
        <button
          onClick={() => exercise && speak(exercise.text)}
          disabled={state.isSpeaking || state.loadingAudio}
          className="px-6 py-3 bg-white text-blue-600 rounded-xl font-semibold hover:bg-white/90 transition-all disabled:opacity-50 shadow-lg"
        >
          {state.loadingAudio ? "Loading…" : state.isSpeaking ? "Playing…" : "Play Audio"}
        </button>
      </div>

      {/* Question */}
      {exercise && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">{exercise.question}</h3>
          <div className="space-y-2">
            {exercise.options.map((opt) => {
              const sel = state.answer === opt;
              const correct = opt === exercise.correctAnswer;
              return (
                <button
                  key={opt}
                  onClick={() => !state.submitted && setState((p) => ({ ...p, answer: opt }))}
                  disabled={state.submitted}
                  className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all flex items-center gap-2 ${
                    state.submitted && correct ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                    : state.submitted && sel && !correct ? "border-red-500 bg-red-50 dark:bg-red-900/20"
                    : sel ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                    : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
                  }`}
                >
                  <span className="flex-1">{opt}</span>
                  {state.submitted && correct && <CheckCircle size={18} className="text-green-600" />}
                  {state.submitted && sel && !correct && <XCircle size={18} className="text-red-600" />}
                </button>
              );
            })}
          </div>

          {state.submitted && (
            <div className={`rounded-xl p-4 border-2 ${state.isCorrect ? "border-green-500 bg-green-50 dark:bg-green-900/20" : "border-red-500 bg-red-50 dark:bg-red-900/20"}`}>
              <p className={`font-bold mb-1 ${state.isCorrect ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"}`}>
                {state.isCorrect ? "Correct!" : `Incorrect — ${exercise.correctAnswer}`}
              </p>
              <p className="text-sm text-muted-foreground">{exercise.explanation}</p>
            </div>
          )}

          {/* Transcript */}
          {state.submitted && (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Transcript</p>
              <p className="text-sm text-gray-900 dark:text-white italic">"{exercise.text}"</p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            {!state.submitted ? (
              <button onClick={submitAnswer} disabled={!state.answer} className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50">
                Submit Answer
              </button>
            ) : (
              <button onClick={next} className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-medium hover:shadow-lg transition-all flex items-center justify-center gap-2">
                {state.currentExercise < state.exercises.length - 1 ? "Next Question" : state.section < 4 ? `Section ${state.section + 1}` : "See Results"}
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function IELTSListeningPage() {
  return (
    <Suspense>
      <IELTSListeningInner />
    </Suspense>
  );
}
