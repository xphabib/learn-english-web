"use client";
import { useState } from "react";
import { Headphones, Volume2, CheckCircle, XCircle, Sparkles, RotateCcw, Trophy, ArrowRight } from "lucide-react";

type ListeningLevel = {
  id: string;
  title: string;
  description: string;
  difficulty: number;
  gradient: string;
};

interface Exercise {
  text: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

interface ListeningState {
  level: ListeningLevel | null;
  exercises: Exercise[];
  currentExercise: number;
  answer: string;
  submitted: boolean;
  isCorrect: boolean;
  loading: boolean;
  score: number;
  evaluation: string;
  loadingEvaluation: boolean;
  isSpeaking: boolean;
  audioUrl: string | null;
  loadingAudio: boolean;
}

const listeningLevels: ListeningLevel[] = [
  { id: "beginner", title: "Beginner", description: "Simple conversations & basic vocabulary", difficulty: 1, gradient: "from-blue-500 to-cyan-500" },
  { id: "intermediate", title: "Intermediate", description: "Everyday situations & moderate speed", difficulty: 2, gradient: "from-purple-500 to-pink-500" },
  { id: "advanced", title: "Advanced", description: "Complex topics & natural speech", difficulty: 3, gradient: "from-orange-500 to-red-500" },
];

export default function ListeningPage() {
  const [state, setState] = useState<ListeningState>({
    level: null,
    exercises: [],
    currentExercise: 0,
    answer: "",
    submitted: false,
    isCorrect: false,
    loading: false,
    score: 0,
    evaluation: "",
    loadingEvaluation: false,
    isSpeaking: false,
    audioUrl: null,
    loadingAudio: false,
  });

  const startLevel = async (level: ListeningLevel) => {
    setState({
      level,
      exercises: [],
      currentExercise: 0,
      answer: "",
      submitted: false,
      isCorrect: false,
      loading: true,
      score: 0,
      evaluation: "",
      loadingEvaluation: false,
      isSpeaking: false,
      audioUrl: null,
      loadingAudio: false,
    });

    try {
      const difficultyGuide = {
        1: "Use simple vocabulary, short sentences (5-8 words), present tense, common everyday topics like introducing yourself, ordering food, asking directions.",
        2: "Use moderate vocabulary, medium sentences (8-12 words), mix of tenses, topics like work, hobbies, travel experiences, giving opinions.",
        3: "Use advanced vocabulary, longer sentences (12-15 words), complex grammar structures, abstract topics like technology, culture, social issues, idioms.",
      };

      const prompt = `Create 12 listening comprehension exercises for ${level.title} level English learners.

Difficulty guidelines: ${difficultyGuide[level.difficulty]}

For each exercise:
1. Write a spoken text (2-3 sentences) that sounds natural when read aloud
2. Create a comprehension question about the text
3. Provide 4 answer options
4. Mark the correct answer
5. Add a brief explanation

Format as JSON array:
[
  {
    "text": "Hello, my name is Sarah. I work as a teacher at a local high school.",
    "question": "What is Sarah's job?",
    "options": ["Doctor", "Teacher", "Engineer", "Nurse"],
    "correctAnswer": "Teacher",
    "explanation": "Sarah clearly states 'I work as a teacher'."
  }
]

Return ONLY the JSON array with 12 exercises, no other text.`;

      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate exercises");
      }

      let exercises: Exercise[] = [];
      try {
        let jsonText = data.message.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        exercises = JSON.parse(jsonText);
      } catch (e) {
        console.error("Failed to parse exercises JSON:", e);
        exercises = [
          {
            text: "This is a sample listening exercise. Please make sure the AI service is running correctly.",
            question: "What should you check?",
            options: ["AI service", "Internet", "Browser", "Computer"],
            correctAnswer: "AI service",
            explanation: "The AI service needs to be running to generate exercises.",
          },
        ];
      }

      setState((prev) => ({
        ...prev,
        exercises,
        loading: false,
      }));
    } catch (error) {
      console.error("Error generating exercises:", error);
      setState((prev) => ({
        ...prev,
        loading: false,
        exercises: [],
      }));
    }
  };

  const speak = async (text: string) => {
    // Clean up previous audio
    if (state.audioUrl) {
      URL.revokeObjectURL(state.audioUrl);
    }

    setState((prev) => ({ ...prev, loadingAudio: true }));

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          level: state.level?.id || "intermediate",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate audio");
      }

      // Convert base64 to audio blob
      const binaryString = atob(data.audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const audioBlob = new Blob([bytes], { type: "audio/mpeg" });
      const audioUrl = URL.createObjectURL(audioBlob);

      // Create and play audio
      const audio = new Audio(audioUrl);
      audio.onplay = () => setState((prev) => ({ ...prev, isSpeaking: true, loadingAudio: false }));
      audio.onended = () => setState((prev) => ({ ...prev, isSpeaking: false }));
      audio.onerror = () => {
        console.error("Audio playback error");
        setState((prev) => ({ ...prev, isSpeaking: false, loadingAudio: false }));
      };

      setState((prev) => ({ ...prev, audioUrl }));
      await audio.play();
    } catch (error) {
      console.error("Error generating audio:", error);
      setState((prev) => ({ ...prev, loadingAudio: false }));
      alert("Failed to generate audio. Please check the console for errors.");
    }
  };

  const submitAnswer = () => {
    const exercise = state.exercises[state.currentExercise];
    if (!exercise) return;

    const correct = state.answer === exercise.correctAnswer;
    setState((prev) => ({
      ...prev,
      submitted: true,
      isCorrect: correct,
      score: correct ? prev.score + 1 : prev.score,
    }));
  };

  const nextExercise = async () => {
    // Clean up current audio
    if (state.audioUrl) {
      URL.revokeObjectURL(state.audioUrl);
      setState((prev) => ({ ...prev, audioUrl: null }));
    }

    if (state.currentExercise < state.exercises.length - 1) {
      setState((prev) => ({
        ...prev,
        currentExercise: prev.currentExercise + 1,
        answer: "",
        submitted: false,
      }));
    } else {
      // Get AI evaluation
      setState((prev) => ({
        ...prev,
        loadingEvaluation: true,
      }));

      try {
        const percentage = Math.round((state.score / state.exercises.length) * 100);
        const evaluationPrompt = `A student completed ${state.level?.title} level listening comprehension exercises.

Results:
- Score: ${state.score} out of ${state.exercises.length} (${percentage}%)
- Level: ${state.level?.description}

Provide:
1. Encouraging opening based on their score
2. Assessment of their listening skills
3. 2-3 specific tips to improve listening comprehension
4. Motivating closing

Keep it positive and actionable. No bold formatting.`;

        const response = await fetch("/api/ai-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: evaluationPrompt }),
        });

        const data = await response.json();

        if (response.ok) {
          const cleanEvaluation = data.message.replace(/\*\*/g, '');
          setState((prev) => ({
            ...prev,
            evaluation: cleanEvaluation,
            loadingEvaluation: false,
          }));
        } else {
          throw new Error("Failed to get evaluation");
        }
      } catch (error) {
        console.error("Error getting evaluation:", error);
        setState((prev) => ({
          ...prev,
          evaluation: `Great work! You scored ${state.score} out of ${state.exercises.length}. Keep practicing to improve your listening skills!`,
          loadingEvaluation: false,
        }));
      }
    }
  };

  const resetLevel = () => {
    // Clean up audio URL
    if (state.audioUrl) {
      URL.revokeObjectURL(state.audioUrl);
    }

    setState({
      level: null,
      exercises: [],
      currentExercise: 0,
      answer: "",
      submitted: false,
      isCorrect: false,
      loading: false,
      score: 0,
      evaluation: "",
      loadingEvaluation: false,
      isSpeaking: false,
      audioUrl: null,
      loadingAudio: false,
    });
  };

  // Level selection
  if (!state.level) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-500 flex items-center justify-center shadow-lg">
              <Headphones className="text-white" size={24} />
            </div>
            AI Listening Practice
          </h1>
          <p className="text-muted-foreground mt-1">Choose your level and improve listening comprehension with AI</p>
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/10 dark:to-blue-900/10 rounded-2xl p-6 border border-indigo-100 dark:border-indigo-800">
          <div className="flex items-start gap-3">
            <Sparkles size={20} className="text-indigo-500 mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-1">AI-Generated Exercises</h3>
              <p className="text-sm text-muted-foreground">
                Each session generates unique listening exercises with text-to-speech audio and comprehension questions tailored to your level.
              </p>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {listeningLevels.map((level) => (
            <button
              key={level.id}
              onClick={() => startLevel(level)}
              className="group bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm card-hover text-left"
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${level.gradient} flex items-center justify-center shadow-lg mb-4 group-hover:scale-110 transition-transform`}>
                <Volume2 className="text-white" size={20} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{level.title}</h3>
              <p className="text-sm text-muted-foreground mb-3">{level.description}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs px-2 py-1 rounded-full bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-medium">
                  Level {level.difficulty}
                </span>
                <div className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 text-sm font-medium group-hover:gap-2 transition-all">
                  Start
                  <ArrowRight size={14} />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Loading
  if (state.loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-12 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex flex-col items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mb-4"></div>
            <p className="text-lg text-gray-900 dark:text-white font-medium">Generating listening exercises...</p>
            <p className="text-sm text-muted-foreground mt-2">AI is creating personalized content for you</p>
          </div>
        </div>
      </div>
    );
  }

  // Evaluation screen
  if (state.evaluation) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        {/* Score Card */}
        <div className="bg-gradient-to-br from-indigo-500 to-blue-500 rounded-2xl p-8 text-white shadow-xl">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm mb-4">
              <Headphones size={40} />
            </div>
            <h2 className="text-3xl font-bold mb-2">Listening Complete!</h2>
            <div className="text-6xl font-bold my-4">
              {state.score}/{state.exercises.length}
            </div>
            <p className="text-xl text-white/90">
              {Math.round((state.score / state.exercises.length) * 100)}% Correct
            </p>
          </div>
        </div>

        {/* AI Evaluation */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles size={20} className="text-indigo-500" />
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">AI Feedback</h3>
          </div>
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/10 dark:to-blue-900/10 rounded-xl p-5 border border-indigo-100 dark:border-indigo-800">
            <p className="text-gray-900 dark:text-white leading-relaxed whitespace-pre-wrap">
              {state.evaluation}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={resetLevel}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
          >
            Choose Another Level
          </button>
        </div>
      </div>
    );
  }

  // Exercise screen
  const exercise = state.exercises[state.currentExercise];
  if (!exercise) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <p className="text-muted-foreground mb-4">No exercises available. Please try again.</p>
        <button
          onClick={resetLevel}
          className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
        >
          Back to Levels
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${state.level.gradient} flex items-center justify-center shadow-lg`}>
            <Headphones className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{state.level.title} Listening</h1>
            <p className="text-sm text-muted-foreground">
              Exercise {state.currentExercise + 1} of {state.exercises.length}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 px-4 py-2 rounded-xl border border-yellow-200 dark:border-yellow-800">
            <div className="flex items-center gap-2">
              <Trophy size={18} className="text-yellow-600 dark:text-yellow-400" />
              <span className="font-bold text-gray-900 dark:text-white">{state.score}/{state.exercises.length}</span>
            </div>
          </div>
          <button
            onClick={resetLevel}
            className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Back to levels"
          >
            <RotateCcw size={18} />
          </button>
        </div>
      </div>

      {/* Audio Player */}
      <div className="bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-500 rounded-2xl p-8 shadow-xl">
        <div className="flex flex-col items-center justify-center text-white space-y-4">
          <div className={`w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center ${state.isSpeaking ? "animate-pulse" : ""}`}>
            <Volume2 size={40} />
          </div>
          <p className="text-lg font-medium">Listen carefully</p>
          <button
            onClick={() => speak(exercise.text)}
            disabled={state.isSpeaking || state.loadingAudio}
            className="px-6 py-3 bg-white text-indigo-600 rounded-xl font-medium hover:bg-white/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          >
            {state.loadingAudio ? "Loading Audio..." : state.isSpeaking ? "Playing..." : "Play Audio"}
          </button>
        </div>
      </div>

      {/* Question */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{exercise.question}</h3>

        <div className="space-y-2">
          {exercise.options.map((opt) => {
            const isSelected = state.answer === opt;
            const isCorrectAnswer = opt === exercise.correctAnswer;
            const showCorrect = state.submitted && isCorrectAnswer;
            const showWrong = state.submitted && isSelected && !isCorrectAnswer;

            return (
              <button
                key={opt}
                onClick={() => !state.submitted && setState((prev) => ({ ...prev, answer: opt }))}
                disabled={state.submitted}
                className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all flex items-center gap-2 ${
                  showCorrect
                    ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                    : showWrong
                    ? "border-red-500 bg-red-50 dark:bg-red-900/20"
                    : isSelected
                    ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20"
                    : "border-gray-200 dark:border-gray-800 hover:border-indigo-300"
                } ${state.submitted ? "opacity-100" : ""}`}
              >
                <span className="flex-1">{opt}</span>
                {showCorrect && <CheckCircle size={18} className="text-green-600" />}
                {showWrong && <XCircle size={18} className="text-red-600" />}
              </button>
            );
          })}
        </div>

        {state.submitted && (
          <div
            className={`rounded-xl p-4 border-2 ${
              state.isCorrect
                ? "bg-green-50 dark:bg-green-900/20 border-green-500"
                : "bg-red-50 dark:bg-red-900/20 border-red-500"
            }`}
          >
            <p className={`font-bold mb-2 ${state.isCorrect ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"}`}>
              {state.isCorrect ? "Correct! 🎉" : "Not quite right"}
            </p>
            <p className="text-sm text-gray-700 dark:text-gray-300">{exercise.explanation}</p>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          {!state.submitted ? (
            <button
              onClick={submitAnswer}
              disabled={!state.answer}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Submit Answer
            </button>
          ) : (
            <button
              onClick={nextExercise}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-medium hover:shadow-lg transition-all flex items-center justify-center gap-2"
            >
              {state.currentExercise < state.exercises.length - 1 ? "Next Exercise" : "See Results"}
              <ArrowRight size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Transcript (after submission) */}
      {state.submitted && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Transcript</h4>
          <p className="text-gray-900 dark:text-white italic">&ldquo;{exercise.text}&rdquo;</p>
        </div>
      )}

      {/* Loading evaluation */}
      {state.loadingEvaluation && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
            <span className="ml-3 text-muted-foreground">AI is evaluating your performance...</span>
          </div>
        </div>
      )}
    </div>
  );
}
