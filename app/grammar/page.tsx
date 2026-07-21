"use client";
import { useState } from "react";
import { Brain, Sparkles, ArrowRight, CheckCircle, XCircle, Lightbulb, RotateCcw, BookOpen } from "lucide-react";

type GrammarTopic = {
  id: string;
  title: string;
  description: string;
  difficulty: number;
  gradient: string;
};

interface Exercise {
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

interface LessonState {
  topic: GrammarTopic | null;
  lessonContent: string;
  exercises: Exercise[];
  currentExercise: number;
  userAnswer: string;
  showResult: boolean;
  isCorrect: boolean;
  loading: boolean;
  loadingExercises: boolean;
  userAnswers: string[];
  score: number;
  evaluation: string;
  loadingEvaluation: boolean;
}

const grammarTopics: GrammarTopic[] = [
  { id: "tenses", title: "Tenses", description: "Past, Present, Future", difficulty: 1, gradient: "from-blue-500 to-cyan-500" },
  { id: "modals", title: "Modal Verbs", description: "Can, Should, Must, etc.", difficulty: 2, gradient: "from-purple-500 to-pink-500" },
  { id: "conditionals", title: "Conditionals", description: "If clauses", difficulty: 2, gradient: "from-green-500 to-emerald-500" },
  { id: "passive", title: "Passive Voice", description: "Active vs Passive", difficulty: 3, gradient: "from-orange-500 to-red-500" },
  { id: "articles", title: "Articles", description: "A, An, The", difficulty: 1, gradient: "from-indigo-500 to-blue-500" },
  { id: "prepositions", title: "Prepositions", description: "In, On, At, etc.", difficulty: 2, gradient: "from-pink-500 to-rose-500" },
  { id: "reported", title: "Reported Speech", description: "Direct to Indirect", difficulty: 3, gradient: "from-violet-500 to-purple-500" },
  { id: "relative", title: "Relative Clauses", description: "Who, Which, That", difficulty: 2, gradient: "from-teal-500 to-cyan-500" },
];

export default function GrammarPage() {
  const [lessonState, setLessonState] = useState<LessonState>({
    topic: null,
    lessonContent: "",
    exercises: [],
    currentExercise: 0,
    userAnswer: "",
    showResult: false,
    isCorrect: false,
    loading: false,
    loadingExercises: false,
    userAnswers: [],
    score: 0,
    evaluation: "",
    loadingEvaluation: false,
  });

  const startLesson = async (topic: GrammarTopic) => {
    setLessonState({
      topic,
      lessonContent: "",
      exercises: [],
      currentExercise: 0,
      userAnswer: "",
      showResult: false,
      isCorrect: false,
      loading: true,
      loadingExercises: false,
      userAnswers: [],
      score: 0,
      evaluation: "",
      loadingEvaluation: false,
    });

    try {
      const lessonPrompt = `Create a clear and concise English grammar lesson about "${topic.title}" (${topic.description}).

Include:
1. A brief explanation of the grammar rule
2. Key points to remember
3. 3-4 example sentences showing correct usage

Keep it educational but easy to understand. Format it clearly with headers and bullet points where appropriate. Don't use ** for bold text.`;

      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: lessonPrompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load lesson");
      }

      const cleanContent = data.message.replace(/\*\*/g, '');

      setLessonState((prev) => ({
        ...prev,
        lessonContent: cleanContent,
        loading: false,
        loadingExercises: true,
      }));

      // Now generate exercises (15-20 exercises)
      const exercisePrompt = `Based on the grammar topic "${topic.title}" (${topic.description}), create 18 practice exercises with varying difficulty.

For each exercise, provide:
1. A question (fill in the blank or multiple choice)
2. If multiple choice, provide 3-4 options
3. The correct answer
4. A brief explanation

Start with easier questions and gradually increase difficulty. Mix different types of questions.

Format your response as a JSON array like this:
[
  {
    "question": "She ___ to the store yesterday.",
    "options": ["go", "goes", "went", "going"],
    "correctAnswer": "went",
    "explanation": "Use past simple 'went' for completed actions in the past"
  }
]

Return ONLY the JSON array with 18 exercises, no other text.`;

      const exerciseResponse = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: exercisePrompt }),
      });

      const exerciseData = await exerciseResponse.json();

      if (!exerciseResponse.ok) {
        throw new Error(exerciseData.error || "Failed to load exercises");
      }

      // Try to parse JSON from the response
      let exercises: Exercise[] = [];
      try {
        // Remove markdown code blocks if present
        let jsonText = exerciseData.message.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        exercises = JSON.parse(jsonText);
      } catch (e) {
        console.error("Failed to parse exercises JSON:", e);
        // Fallback exercises
        exercises = [
          {
            question: `Practice question about ${topic.title}`,
            options: ["Option A", "Option B", "Option C"],
            correctAnswer: "Option A",
            explanation: "This is a practice exercise.",
          },
        ];
      }

      setLessonState((prev) => ({
        ...prev,
        exercises,
        loadingExercises: false,
      }));

      // Update progress
      await fetch("/api/grammar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: topic.id }),
      });
    } catch (error) {
      console.error("Error loading lesson:", error);
      setLessonState((prev) => ({
        ...prev,
        lessonContent: "Error: Could not connect to AI service. Please make sure it's running.",
        loading: false,
        loadingExercises: false,
      }));
    }
  };

  const checkAnswer = () => {
    const exercise = lessonState.exercises[lessonState.currentExercise];
    if (!exercise) return;

    const correct = lessonState.userAnswer.trim().toLowerCase() === exercise.correctAnswer.toLowerCase();

    // Store the user's answer
    const updatedAnswers = [...lessonState.userAnswers];
    updatedAnswers[lessonState.currentExercise] = lessonState.userAnswer;

    setLessonState((prev) => ({
      ...prev,
      isCorrect: correct,
      showResult: true,
      userAnswers: updatedAnswers,
      score: correct ? prev.score + 1 : prev.score,
    }));
  };

  const nextExercise = async () => {
    if (lessonState.currentExercise < lessonState.exercises.length - 1) {
      setLessonState((prev) => ({
        ...prev,
        currentExercise: prev.currentExercise + 1,
        userAnswer: "",
        showResult: false,
      }));
    } else {
      // Completed all exercises - get AI evaluation
      setLessonState((prev) => ({
        ...prev,
        userAnswer: "",
        showResult: false,
        loadingEvaluation: true,
      }));

      try {
        const percentage = Math.round((lessonState.score / lessonState.exercises.length) * 100);
        const evaluationPrompt = `A student just completed a grammar lesson on "${lessonState.topic?.title}".

Results:
- Score: ${lessonState.score} out of ${lessonState.exercises.length} (${percentage}%)
- Topic: ${lessonState.topic?.description}

Provide:
1. A congratulatory or encouraging opening based on their score
2. Brief assessment of their understanding (excellent/good/needs improvement)
3. 2-3 specific areas they did well in or need to focus on
4. Encouraging closing with next steps

Keep it positive, constructive, and motivating. No bold formatting.`;

        const response = await fetch("/api/ai-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: evaluationPrompt }),
        });

        const data = await response.json();

        if (response.ok) {
          const cleanEvaluation = data.message.replace(/\*\*/g, '');
          setLessonState((prev) => ({
            ...prev,
            evaluation: cleanEvaluation,
            loadingEvaluation: false,
          }));
        } else {
          throw new Error("Failed to get evaluation");
        }
      } catch (error) {
        console.error("Error getting evaluation:", error);
        setLessonState((prev) => ({
          ...prev,
          evaluation: `Great effort! You scored ${lessonState.score} out of ${lessonState.exercises.length}. Keep practicing to improve your grammar skills!`,
          loadingEvaluation: false,
        }));
      }
    }
  };

  const resetLesson = () => {
    setLessonState({
      topic: null,
      lessonContent: "",
      exercises: [],
      currentExercise: 0,
      userAnswer: "",
      showResult: false,
      isCorrect: false,
      loading: false,
      loadingExercises: false,
      userAnswers: [],
      score: 0,
      evaluation: "",
      loadingEvaluation: false,
    });
  };

  // Topic selection screen
  if (!lessonState.topic) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
              <Brain className="text-white" size={24} />
            </div>
            AI Grammar Lessons
          </h1>
          <p className="text-muted-foreground mt-1">Choose a topic and learn with AI-powered lessons</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/10 dark:to-pink-900/10 rounded-2xl p-6 border border-purple-100 dark:border-purple-800">
          <div className="flex items-start gap-3">
            <Sparkles size={20} className="text-purple-500 mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-1">AI-Powered Learning</h3>
              <p className="text-sm text-muted-foreground">
                Each lesson is generated by AI with personalized explanations and practice exercises tailored to help you master English grammar.
              </p>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {grammarTopics.map((topic) => (
            <button
              key={topic.id}
              onClick={() => startLesson(topic)}
              className="group bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm card-hover text-left"
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${topic.gradient} flex items-center justify-center shadow-lg mb-4 group-hover:scale-110 transition-transform`}>
                <BookOpen className="text-white" size={20} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{topic.title}</h3>
              <p className="text-sm text-muted-foreground mb-3">{topic.description}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs px-2 py-1 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 font-medium">
                  Level {topic.difficulty}
                </span>
                <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400 text-sm font-medium group-hover:gap-2 transition-all">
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

  // Lesson screen
  const exercise = lessonState.exercises[lessonState.currentExercise];
  const allExercisesComplete = lessonState.evaluation !== "" || (lessonState.currentExercise >= lessonState.exercises.length && lessonState.exercises.length > 0 && lessonState.showResult);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${lessonState.topic.gradient} flex items-center justify-center shadow-lg`}>
            <Brain className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{lessonState.topic.title}</h1>
            <p className="text-sm text-muted-foreground">{lessonState.topic.description}</p>
          </div>
        </div>
        <button
          onClick={resetLesson}
          className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          title="Back to topics"
        >
          <RotateCcw size={18} />
        </button>
      </div>

      {/* Lesson Content */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Sparkles size={18} className="text-purple-500" />
          Lesson
        </h2>
        {lessonState.loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
            <span className="ml-3 text-muted-foreground">AI is creating your lesson...</span>
          </div>
        ) : (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <div className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
              {lessonState.lessonContent}
            </div>
          </div>
        )}
      </div>

      {/* Exercises */}
      {!lessonState.loading && lessonState.exercises.length > 0 && !allExercisesComplete && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Practice Exercises</h2>
            <span className="text-sm text-muted-foreground">
              {lessonState.currentExercise + 1} / {lessonState.exercises.length}
            </span>
          </div>

          {exercise && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/10 dark:to-pink-900/10 rounded-xl p-4 border border-purple-100 dark:border-purple-800">
                <p className="text-gray-900 dark:text-white font-medium">{exercise.question}</p>
              </div>

              {exercise.options && exercise.options.length > 0 ? (
                <div className="space-y-2">
                  {exercise.options.map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => setLessonState((prev) => ({ ...prev, userAnswer: opt }))}
                      disabled={lessonState.showResult}
                      className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all ${
                        lessonState.userAnswer === opt
                          ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                          : "border-gray-200 dark:border-gray-800 hover:border-purple-300"
                      } ${lessonState.showResult ? "opacity-60" : ""}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  value={lessonState.userAnswer}
                  onChange={(e) => setLessonState((prev) => ({ ...prev, userAnswer: e.target.value }))}
                  disabled={lessonState.showResult}
                  placeholder="Type your answer here..."
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              )}

              {lessonState.showResult && (
                <div
                  className={`rounded-xl p-4 border-2 ${
                    lessonState.isCorrect
                      ? "bg-green-50 dark:bg-green-900/20 border-green-500"
                      : "bg-red-50 dark:bg-red-900/20 border-red-500"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {lessonState.isCorrect ? (
                      <CheckCircle className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
                    ) : (
                      <XCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
                    )}
                    <div className="flex-1">
                      <p
                        className={`font-bold mb-1 ${
                          lessonState.isCorrect ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"
                        }`}
                      >
                        {lessonState.isCorrect ? "Correct!" : "Not quite right"}
                      </p>
                      {!lessonState.isCorrect && (
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                          Correct answer: <span className="font-semibold">{exercise.correctAnswer}</span>
                        </p>
                      )}
                      <div className="flex items-start gap-2 mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                        <Lightbulb size={16} className="text-yellow-500 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-muted-foreground">{exercise.explanation}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                {!lessonState.showResult ? (
                  <button
                    onClick={checkAnswer}
                    disabled={!lessonState.userAnswer}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Check Answer
                  </button>
                ) : (
                  <button
                    onClick={nextExercise}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    {lessonState.currentExercise < lessonState.exercises.length - 1 ? (
                      <>
                        Next Exercise
                        <ArrowRight size={18} />
                      </>
                    ) : (
                      "Complete Lesson"
                    )}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Loading exercises */}
      {lessonState.loadingExercises && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
            <span className="ml-3 text-muted-foreground">Creating practice exercises...</span>
          </div>
        </div>
      )}

      {/* Loading evaluation */}
      {lessonState.loadingEvaluation && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
            <span className="ml-3 text-muted-foreground">AI is evaluating your performance...</span>
          </div>
        </div>
      )}

      {/* Completion with Score and Evaluation */}
      {allExercisesComplete && !lessonState.loadingEvaluation && lessonState.evaluation && (
        <div className="space-y-4">
          {/* Score Card */}
          <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl p-8 text-white shadow-xl">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm mb-4">
                <Brain size={40} />
              </div>
              <h2 className="text-3xl font-bold mb-2">Lesson Complete!</h2>
              <div className="text-6xl font-bold my-4">
                {lessonState.score}/{lessonState.exercises.length}
              </div>
              <p className="text-xl text-white/90">
                {Math.round((lessonState.score / lessonState.exercises.length) * 100)}% Correct
              </p>
            </div>
          </div>

          {/* AI Evaluation */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles size={20} className="text-purple-500" />
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">AI Evaluation</h3>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/10 dark:to-pink-900/10 rounded-xl p-5 border border-purple-100 dark:border-purple-800">
              <p className="text-gray-900 dark:text-white leading-relaxed whitespace-pre-wrap">
                {lessonState.evaluation}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={resetLesson}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
            >
              Learn Another Topic
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
