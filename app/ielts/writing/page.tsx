"use client";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PenTool, Sparkles, RotateCcw, ArrowRight, AlertCircle } from "lucide-react";

interface Feedback {
  bandScore: number;
  taskAchievement: string;
  coherence: string;
  lexicalResource: string;
  grammaticalRange: string;
  overallFeedback: string;
}

interface State {
  examType: "academic" | "general";
  task: 1 | 2 | null;
  prompt: string;
  userEssay: string;
  loading: boolean;
  loadingFeedback: boolean;
  feedback: Feedback | null;
}

function getBandColor(band: number) {
  if (band >= 8) return "text-emerald-600 dark:text-emerald-400";
  if (band >= 6.5) return "text-blue-600 dark:text-blue-400";
  if (band >= 5) return "text-yellow-600 dark:text-yellow-400";
  return "text-red-600 dark:text-red-400";
}

function CriterionCard({ label, text, band }: { label: string; text: string; band?: number }) {
  return (
    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">{label}</p>
        {band !== undefined && <span className={`text-sm font-bold ${getBandColor(band)}`}>Band {band}</span>}
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">{text}</p>
    </div>
  );
}

function IELTSWritingInner() {
  const searchParams = useSearchParams();
  const examTypeParam = (searchParams.get("type") || "academic") as "academic" | "general";

  const [state, setState] = useState<State>({
    examType: examTypeParam,
    task: null,
    prompt: "",
    userEssay: "",
    loading: false,
    loadingFeedback: false,
    feedback: null,
  });

  const wordCount = state.userEssay.trim().split(/\s+/).filter(Boolean).length;
  const minWords = state.task === 1 ? 150 : 250;

  const generatePrompt = async (task: 1 | 2) => {
    setState((p) => ({ ...p, task, prompt: "", userEssay: "", feedback: null, loading: true }));

    let promptRequest = "";
    if (task === 1 && state.examType === "academic") {
      promptRequest = "Generate an IELTS Academic Writing Task 1 prompt. Describe a chart, graph, table, map or diagram briefly (2-3 sentences). Ask the candidate to summarise the main features in at least 150 words. Return only the task prompt text, no extra commentary.";
    } else if (task === 1 && state.examType === "general") {
      promptRequest = "Generate an IELTS General Training Writing Task 1 letter prompt. Include a clear situation and 3 bullet points the candidate must cover. Ask for at least 150 words. Return only the task prompt text.";
    } else {
      promptRequest = `Generate an IELTS Writing Task 2 essay question suitable for ${state.examType} IELTS. It should ask the candidate to discuss, argue, or evaluate a topic (education, environment, technology, society, etc.). Ask for at least 250 words. Return only the essay question text.`;
    }

    try {
      const res = await fetch("/api/ai-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: promptRequest }) });
      const data = await res.json();
      setState((p) => ({ ...p, prompt: data.message.replace(/\*\*/g, ""), loading: false }));
    } catch {
      setState((p) => ({ ...p, prompt: "Error generating prompt. Please try again.", loading: false }));
    }
  };

  const submitEssay = async () => {
    if (!state.prompt || wordCount < minWords) return;
    setState((p) => ({ ...p, loadingFeedback: true, feedback: null }));

    const evalPrompt = `You are an IELTS examiner. Evaluate the following IELTS Writing Task ${state.task} response (${state.examType}).

Task prompt: "${state.prompt}"

Candidate response: "${state.userEssay}"

Assess using the 4 official IELTS Writing criteria. Return ONLY this JSON (no extra text):
{
  "bandScore": 7.0,
  "taskAchievement": "...",
  "coherence": "...",
  "lexicalResource": "...",
  "grammaticalRange": "...",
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

  const reset = () => setState((p) => ({ ...p, task: null, prompt: "", userEssay: "", feedback: null }));

  // Task selection
  if (!state.task) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center shadow-lg">
            <PenTool className="text-white" size={24} />
          </div>
          IELTS Writing
        </h1>
        <p className="text-muted-foreground capitalize">{state.examType} · AI-generated tasks · Band 0–9 scoring</p>
        <div className="grid sm:grid-cols-2 gap-4">
          {([1, 2] as const).map((t) => (
            <button
              key={t}
              onClick={() => generatePrompt(t)}
              className="group bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm card-hover text-left"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center shadow-lg mb-4 group-hover:scale-110 transition-transform">
                <span className="text-white font-bold text-lg">{t}</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Task {t}</h3>
              <p className="text-sm text-muted-foreground mb-1">
                {t === 1
                  ? state.examType === "academic" ? "Describe a graph, chart, map or diagram" : "Write a formal or informal letter"
                  : "Write a discursive essay (250+ words)"}
              </p>
              <p className="text-xs text-muted-foreground">Minimum {t === 1 ? 150 : 250} words · 20 minutes recommended</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Loading prompt
  if (state.loading) {
    return (
      <div className="max-w-3xl mx-auto flex flex-col items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-500 mb-4" />
        <p className="text-lg font-medium text-gray-900 dark:text-white">Generating Task {state.task} prompt…</p>
      </div>
    );
  }

  // Loading feedback
  if (state.loadingFeedback) {
    return (
      <div className="max-w-3xl mx-auto flex flex-col items-center justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-500 mb-4" />
        <p className="text-lg font-medium text-gray-900 dark:text-white">AI examiner is scoring your response…</p>
      </div>
    );
  }

  // Feedback results
  if (state.feedback) {
    const fb = state.feedback;
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="bg-gradient-to-br from-violet-500 to-purple-500 rounded-2xl p-8 text-white shadow-xl text-center">
          <PenTool size={48} className="mx-auto mb-3 opacity-80" />
          <h2 className="text-3xl font-bold mb-1">Task {state.task} Complete!</h2>
          <div className="text-7xl font-bold my-4">{fb.bandScore}</div>
          <p className="text-xl text-white/90">Overall Band Score</p>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles size={18} className="text-violet-500" />
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Band Score Breakdown</h3>
          </div>
          <div className="space-y-3">
            <CriterionCard label="Task Achievement / Response" text={fb.taskAchievement} />
            <CriterionCard label="Coherence & Cohesion" text={fb.coherence} />
            <CriterionCard label="Lexical Resource" text={fb.lexicalResource} />
            <CriterionCard label="Grammatical Range & Accuracy" text={fb.grammaticalRange} />
            <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-900/10 dark:to-purple-900/10 rounded-xl p-4 border border-violet-100 dark:border-violet-800">
              <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Overall Feedback</p>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{fb.overallFeedback}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={() => generatePrompt(state.task!)} className="flex-1 py-3 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all">
            New {state.task === 1 ? "Task 1" : "Task 2"} Prompt
          </button>
          <button onClick={reset} className="px-5 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
            Change Task
          </button>
        </div>
        <a href="/ielts" className="block w-full py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
          Back to IELTS Hub
        </a>
      </div>
    );
  }

  // Writing screen
  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center shadow-lg">
            <PenTool className="text-white" size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Task {state.task} — {state.examType === "academic" ? "Academic" : "General Training"}</h1>
            <p className="text-xs text-muted-foreground">Write at least {minWords} words</p>
          </div>
        </div>
        <button onClick={reset} className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
          <RotateCcw size={18} />
        </button>
      </div>

      {/* Task Prompt */}
      <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-900/10 dark:to-purple-900/10 rounded-2xl p-6 border border-violet-100 dark:border-violet-800">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={16} className="text-violet-500" />
          <h3 className="text-sm font-semibold text-violet-700 dark:text-violet-300 uppercase tracking-wider">Task {state.task} Prompt</h3>
        </div>
        <p className="text-gray-900 dark:text-white leading-relaxed">{state.prompt}</p>
      </div>

      {/* Essay Input */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Your Response</h3>
          <span className={`text-sm font-medium px-3 py-1 rounded-full ${wordCount >= minWords ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300" : "bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300"}`}>
            {wordCount} / {minWords} words
          </span>
        </div>
        <textarea
          value={state.userEssay}
          onChange={(e) => setState((p) => ({ ...p, userEssay: e.target.value }))}
          rows={14}
          placeholder={`Write your Task ${state.task} response here…`}
          className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none text-sm leading-relaxed"
        />
        {wordCount > 0 && wordCount < minWords && (
          <div className="flex items-center gap-2 mt-2 text-yellow-600 dark:text-yellow-400">
            <AlertCircle size={14} />
            <p className="text-xs">{minWords - wordCount} more words needed</p>
          </div>
        )}
        <button
          onClick={submitEssay}
          disabled={wordCount < minWords}
          className="w-full mt-4 py-3 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          Submit for AI Scoring <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

export default function IELTSWritingPage() {
  return <Suspense><IELTSWritingInner /></Suspense>;
}
