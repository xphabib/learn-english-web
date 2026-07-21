"use client";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Mic, Sparkles, RotateCcw, ArrowRight } from "lucide-react";

interface Feedback {
  bandScore: number;
  fluency: string;
  vocabulary: string;
  grammar: string;
  pronunciation: string;
  overallFeedback: string;
}

interface State {
  examType: "academic" | "general";
  part: 1 | 2 | 3 | null;
  question: string;
  cueCard: string | null;
  userResponse: string;
  loading: boolean;
  loadingFeedback: boolean;
  feedback: Feedback | null;
  round: number;
}

const partMeta = {
  1: { title: "Part 1 — Introduction", desc: "Short questions about yourself, your home, work, studies, interests", time: "4–5 min", gradient: "from-blue-500 to-cyan-500" },
  2: { title: "Part 2 — Long Turn", desc: "Speak for 1–2 minutes about a topic using a cue card", time: "3–4 min", gradient: "from-emerald-500 to-teal-500" },
  3: { title: "Part 3 — Discussion", desc: "In-depth discussion of abstract topics related to Part 2", time: "4–5 min", gradient: "from-orange-500 to-red-500" },
};

function getBandColor(band: number) {
  if (band >= 8) return "text-emerald-600 dark:text-emerald-400";
  if (band >= 6.5) return "text-blue-600 dark:text-blue-400";
  if (band >= 5) return "text-yellow-600 dark:text-yellow-400";
  return "text-red-600 dark:text-red-400";
}

function IELTSSpeakingInner() {
  const searchParams = useSearchParams();
  const examTypeParam = (searchParams.get("type") || "academic") as "academic" | "general";

  const [state, setState] = useState<State>({
    examType: examTypeParam,
    part: null,
    question: "",
    cueCard: null,
    userResponse: "",
    loading: false,
    loadingFeedback: false,
    feedback: null,
    round: 1,
  });

  const startPart = async (part: 1 | 2 | 3) => {
    setState((p) => ({ ...p, part, question: "", cueCard: null, userResponse: "", feedback: null, loading: true, round: 1 }));
    await fetchQuestion(part, state.examType);
  };

  const fetchQuestion = async (part: 1 | 2 | 3, examType: "academic" | "general") => {
    const prompts = {
      1: `Generate one IELTS Speaking Part 1 question about everyday topics (home, work, hobbies, family, food, travel). Return ONLY the question, nothing else.`,
      2: `Generate one IELTS Speaking Part 2 cue card topic. Return JSON: {"question":"Describe a time when...","cueCard":"You should say:\\n• ...\\n• ...\\n• ...\\nAnd explain why..."}`,
      3: `Generate one IELTS Speaking Part 3 discussion question on a broad societal topic. Return ONLY the question, nothing else.`,
    };

    try {
      const res = await fetch("/api/ai-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: prompts[part] }) });
      const data = await res.json();
      const text = data.message.replace(/\*\*/g, "");

      if (part === 2) {
        try {
          const json = JSON.parse(text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim());
          setState((p) => ({ ...p, question: json.question, cueCard: json.cueCard, loading: false }));
        } catch {
          setState((p) => ({ ...p, question: text, cueCard: null, loading: false }));
        }
      } else {
        setState((p) => ({ ...p, question: text, cueCard: null, loading: false }));
      }
    } catch {
      setState((p) => ({ ...p, question: "Error loading question. Please try again.", loading: false }));
    }
  };

  const submitResponse = async () => {
    if (!state.userResponse.trim() || !state.part) return;
    setState((p) => ({ ...p, loadingFeedback: true, feedback: null }));

    const evalPrompt = `You are an IELTS Speaking examiner. Evaluate this IELTS Speaking Part ${state.part} response.

Question: "${state.question}"
${state.cueCard ? `Cue card:\n${state.cueCard}\n` : ""}
Candidate response: "${state.userResponse}"

Assess using the 4 IELTS Speaking criteria. Return ONLY this JSON:
{
  "bandScore": 7.0,
  "fluency": "...",
  "vocabulary": "...",
  "grammar": "...",
  "pronunciation": "...",
  "overallFeedback": "..."
}`;

    try {
      const res = await fetch("/api/ai-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: evalPrompt }) });
      const data = await res.json();
      let feedback: Feedback | null = null;
      try {
        const json = data.message.replace(/```json\n?/g, "").replace(/```\n?/g, "").replace(/\*\*/g, "").trim();
        feedback = JSON.parse(json);
      } catch { feedback = null; }
      setState((p) => ({ ...p, feedback, loadingFeedback: false }));
    } catch {
      setState((p) => ({ ...p, loadingFeedback: false }));
    }
  };

  const nextQuestion = async () => {
    if (!state.part) return;
    setState((p) => ({ ...p, userResponse: "", feedback: null, loading: true, round: p.round + 1 }));
    await fetchQuestion(state.part, state.examType);
  };

  // Part selection
  if (!state.part) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-lg">
            <Mic className="text-white" size={24} />
          </div>
          IELTS Speaking
        </h1>
        <p className="text-muted-foreground capitalize">{state.examType} · AI-evaluated · Band 0–9 scoring</p>
        <div className="grid gap-4">
          {([1, 2, 3] as const).map((part) => {
            const meta = partMeta[part];
            return (
              <button
                key={part}
                onClick={() => startPart(part)}
                className="group bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm card-hover text-left flex items-start gap-4"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${meta.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform flex-shrink-0`}>
                  <span className="text-white font-bold text-lg">{part}</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{meta.title}</h3>
                  <p className="text-sm text-muted-foreground mb-2">{meta.desc}</p>
                  <span className="text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-muted-foreground">{meta.time}</span>
                </div>
                <ArrowRight size={18} className="text-muted-foreground group-hover:text-gray-900 dark:group-hover:text-white transition-colors mt-1" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (state.loading) {
    return (
      <div className="max-w-3xl mx-auto flex flex-col items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mb-4" />
        <p className="text-lg font-medium text-gray-900 dark:text-white">Generating Speaking question…</p>
      </div>
    );
  }

  if (state.loadingFeedback) {
    return (
      <div className="max-w-3xl mx-auto flex flex-col items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mb-4" />
        <p className="text-lg font-medium text-gray-900 dark:text-white">AI examiner is evaluating…</p>
      </div>
    );
  }

  const meta = partMeta[state.part];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${meta.gradient} flex items-center justify-center shadow-lg`}>
            <Mic className="text-white" size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{meta.title}</h1>
            <p className="text-xs text-muted-foreground">Round {state.round} · {state.examType}</p>
          </div>
        </div>
        <button onClick={() => setState((p) => ({ ...p, part: null }))} className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
          <RotateCcw size={18} />
        </button>
      </div>

      {/* Question */}
      <div className={`bg-gradient-to-br ${meta.gradient} rounded-2xl p-6 text-white shadow-xl`}>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={16} className="text-white/70" />
          <span className="text-sm font-semibold text-white/80 uppercase tracking-wider">Question</span>
        </div>
        <p className="text-xl font-semibold leading-relaxed">{state.question}</p>
      </div>

      {/* Cue Card (Part 2) */}
      {state.cueCard && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border-2 border-emerald-200 dark:border-emerald-800 shadow-sm">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-3">Cue Card</p>
          <p className="text-gray-900 dark:text-white whitespace-pre-wrap text-sm leading-relaxed">{state.cueCard}</p>
        </div>
      )}

      {/* Response or Feedback */}
      {!state.feedback ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Your Response</h3>
            <span className="text-xs text-muted-foreground">{state.userResponse.trim().split(/\s+/).filter(Boolean).length} words</span>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            {state.part === 1 ? "Write your answer as you would speak it (2–3 sentences recommended)."
            : state.part === 2 ? "Write your full 1–2 minute talk based on the cue card."
            : "Write a detailed discussion response (3–5 sentences)."}
          </p>
          <textarea
            value={state.userResponse}
            onChange={(e) => setState((p) => ({ ...p, userResponse: e.target.value }))}
            rows={state.part === 2 ? 10 : 6}
            placeholder="Write your response here…"
            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none text-sm leading-relaxed"
          />
          <button
            onClick={submitResponse}
            disabled={!state.userResponse.trim()}
            className="w-full mt-4 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            Submit for AI Evaluation <ArrowRight size={18} />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Band score */}
          <div className={`bg-gradient-to-br ${meta.gradient} rounded-2xl p-8 text-white shadow-xl text-center`}>
            <Mic size={40} className="mx-auto mb-3 opacity-80" />
            <h2 className="text-2xl font-bold mb-1">Speaking {meta.title.split("—")[0].trim()}</h2>
            <div className="text-7xl font-bold my-4">{state.feedback.bandScore}</div>
            <p className="text-xl text-white/90">Band Score</p>
          </div>

          {/* Criteria */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles size={18} className="text-orange-500" />
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Examiner Feedback</h3>
            </div>
            <div className="space-y-3">
              {[
                { label: "Fluency & Coherence", text: state.feedback.fluency },
                { label: "Lexical Resource", text: state.feedback.vocabulary },
                { label: "Grammatical Range & Accuracy", text: state.feedback.grammar },
                { label: "Pronunciation", text: state.feedback.pronunciation },
              ].map((c) => (
                <div key={c.label} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white mb-1">{c.label}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{c.text}</p>
                </div>
              ))}
              <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/10 dark:to-red-900/10 rounded-xl p-4 border border-orange-100 dark:border-orange-800">
                <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Overall Feedback</p>
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{state.feedback.overallFeedback}</p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={nextQuestion} className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl font-medium hover:shadow-lg transition-all flex items-center justify-center gap-2">
              Next Question <ArrowRight size={18} />
            </button>
            <button onClick={() => setState((p) => ({ ...p, part: null }))} className="px-5 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
              Change Part
            </button>
          </div>
          <a href="/ielts" className="block w-full py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
            Back to IELTS Hub
          </a>
        </div>
      )}
    </div>
  );
}

export default function IELTSSpeakingPage() {
  return <Suspense><IELTSSpeakingInner /></Suspense>;
}
