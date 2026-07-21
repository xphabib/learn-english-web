"use client";
import { useState, useEffect } from "react";
import { Sparkles, MessageCircle, BookText, Mic, PenTool, Loader2, ArrowRight, RotateCcw, Trophy, CheckCircle, XCircle } from "lucide-react";

type GameMode = "conversation" | "story" | "pronunciation" | "writing" | null;

interface GameState {
  mode: GameMode;
  scenario: string;
  userResponse: string;
  feedback: string | null;
  loading: boolean;
  score: number;
  round: number;
}

const gameModes = [
  {
    id: "conversation" as const,
    title: "Conversation Challenge",
    description: "Practice real-world conversations in different scenarios",
    icon: MessageCircle,
    gradient: "from-blue-500 to-cyan-500",
    prompt: "Generate a realistic conversation scenario (like ordering food, job interview, meeting someone new) and give me a situation to respond to. Keep it brief and natural.",
  },
  {
    id: "story" as const,
    title: "Story Builder",
    description: "Continue a story with your creative writing",
    icon: BookText,
    gradient: "from-purple-500 to-pink-500",
    prompt: "Start an interesting story with 2-3 sentences and ask me to continue it. Make it engaging and leave it at a cliffhanger.",
  },
  {
    id: "pronunciation" as const,
    title: "Pronunciation Practice",
    description: "Practice difficult words and tongue twisters",
    icon: Mic,
    gradient: "from-green-500 to-emerald-500",
    prompt: "Give me a challenging English tongue twister or a sentence with difficult pronunciation. Then I'll type how I would say it.",
  },
  {
    id: "writing" as const,
    title: "Writing Challenge",
    description: "Improve your writing with creative prompts",
    icon: PenTool,
    gradient: "from-orange-500 to-red-500",
    prompt: "Give me a creative writing prompt (describe something, write a short paragraph about a topic, etc). Keep it fun and achievable in 3-5 sentences.",
  },
];

export default function PracticePage() {
  const [gameState, setGameState] = useState<GameState>({
    mode: null,
    scenario: "",
    userResponse: "",
    feedback: null,
    loading: false,
    score: 0,
    round: 1,
  });

  const startGame = async (mode: GameMode) => {
    const modeConfig = gameModes.find((m) => m.id === mode);
    if (!modeConfig) return;

    setGameState({
      mode,
      scenario: "",
      userResponse: "",
      feedback: null,
      loading: true,
      score: 0,
      round: 1,
    });

    try {
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: modeConfig.prompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to start game");
      }

      // Remove markdown formatting from AI response
      const cleanText = data.message.replace(/\*\*/g, '');

      setGameState((prev) => ({
        ...prev,
        scenario: cleanText,
        loading: false,
      }));
    } catch (error) {
      console.error("Error starting game:", error);
      setGameState((prev) => ({
        ...prev,
        scenario: "Error: Could not connect to AI service. Please make sure it's running.",
        loading: false,
      }));
    }
  };

  const submitResponse = async () => {
    if (!gameState.userResponse.trim() || gameState.loading) return;

    setGameState((prev) => ({ ...prev, loading: true, feedback: null }));

    try {
      const modeConfig = gameModes.find((m) => m.id === gameState.mode);
      const feedbackPrompt = `Previous scenario: "${gameState.scenario}"\n\nUser's response: "${gameState.userResponse}"\n\nProvide encouraging feedback on their English (grammar, vocabulary, creativity). Point out 1-2 things they did well and 1 thing to improve. Then give them a score out of 10. Keep it brief and positive.`;

      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: feedbackPrompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to get feedback");
      }

      // Simple score extraction (look for pattern like "8/10" or "Score: 8")
      const scoreMatch = data.message.match(/(\d+)(?:\/10| out of 10)/i);
      const earnedPoints = scoreMatch ? parseInt(scoreMatch[1]) : 7; // default to 7 if no score found

      // Remove markdown formatting from AI response
      const cleanFeedback = data.message.replace(/\*\*/g, '');

      setGameState((prev) => ({
        ...prev,
        feedback: cleanFeedback,
        loading: false,
        score: prev.score + earnedPoints,
      }));
    } catch (error) {
      console.error("Error submitting response:", error);
      setGameState((prev) => ({
        ...prev,
        feedback: "Error: Could not get feedback from AI service.",
        loading: false,
      }));
    }
  };

  const nextRound = async () => {
    const modeConfig = gameModes.find((m) => m.id === gameState.mode);
    if (!modeConfig) return;

    setGameState((prev) => ({
      ...prev,
      scenario: "",
      userResponse: "",
      feedback: null,
      loading: true,
      round: prev.round + 1,
    }));

    try {
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: `${modeConfig.prompt} Make it different from before.` }),
      });

      const data = await response.json();

      // Remove markdown formatting from AI response
      const cleanText = data.message.replace(/\*\*/g, '');

      setGameState((prev) => ({
        ...prev,
        scenario: cleanText,
        loading: false,
      }));
    } catch (error) {
      setGameState((prev) => ({
        ...prev,
        scenario: "Error loading next round.",
        loading: false,
      }));
    }
  };

  const resetGame = () => {
    setGameState({
      mode: null,
      scenario: "",
      userResponse: "",
      feedback: null,
      loading: false,
      score: 0,
      round: 1,
    });
  };

  // Mode selection screen
  if (!gameState.mode) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center shadow-2xl mx-auto mb-4 animate-float">
            <Sparkles className="text-white" size={32} />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Practice by AI</h1>
          <p className="text-muted-foreground text-lg">Choose a game mode to start your interactive English practice</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {gameModes.map((mode) => {
            const Icon = mode.icon;
            return (
              <button
                key={mode.id}
                onClick={() => startGame(mode.id)}
                className="group bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm card-hover text-left"
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${mode.gradient} flex items-center justify-center shadow-lg mb-4 group-hover:scale-110 transition-transform`}>
                  <Icon className="text-white" size={24} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{mode.title}</h3>
                <p className="text-sm text-muted-foreground mb-4">{mode.description}</p>
                <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-medium group-hover:gap-3 transition-all">
                  Start Game
                  <ArrowRight size={16} />
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-900/10 dark:to-purple-900/10 rounded-2xl p-6 border border-violet-100 dark:border-violet-800">
          <h3 className="font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
            <Trophy size={20} className="text-yellow-500" />
            How It Works
          </h3>
          <ul className="text-sm text-muted-foreground space-y-2">
            <li>• Choose a game mode that interests you</li>
            <li>• AI will give you a scenario or challenge</li>
            <li>• Write your response in English</li>
            <li>• Get instant feedback and score points</li>
            <li>• Continue to the next round to improve!</li>
          </ul>
        </div>
      </div>
    );
  }

  // Game screen
  const modeConfig = gameModes.find((m) => m.id === gameState.mode);
  const Icon = modeConfig?.icon || Sparkles;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header with score */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${modeConfig?.gradient} flex items-center justify-center shadow-lg`}>
            <Icon className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{modeConfig?.title}</h1>
            <p className="text-sm text-muted-foreground">Round {gameState.round}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 px-4 py-2 rounded-xl border border-yellow-200 dark:border-yellow-800">
            <div className="flex items-center gap-2">
              <Trophy size={18} className="text-yellow-600 dark:text-yellow-400" />
              <span className="font-bold text-gray-900 dark:text-white">{gameState.score} pts</span>
            </div>
          </div>
          <button
            onClick={resetGame}
            className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Back to menu"
          >
            <RotateCcw size={18} />
          </button>
        </div>
      </div>

      {/* Scenario Card */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Sparkles size={18} className="text-purple-500" />
          Your Challenge
        </h2>
        {gameState.loading && !gameState.scenario ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={24} className="animate-spin text-purple-500" />
            <span className="ml-3 text-muted-foreground">Generating challenge...</span>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/10 dark:to-indigo-900/10 rounded-xl p-5 border border-purple-100 dark:border-purple-800">
            <p className="text-gray-900 dark:text-white leading-relaxed whitespace-pre-wrap">{gameState.scenario}</p>
          </div>
        )}
      </div>

      {/* Response Area */}
      {gameState.scenario && !gameState.feedback && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Your Response</h2>
          <textarea
            value={gameState.userResponse}
            onChange={(e) => setGameState((prev) => ({ ...prev, userResponse: e.target.value }))}
            placeholder="Type your response here..."
            disabled={gameState.loading}
            rows={6}
            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none disabled:opacity-50"
          />
          <div className="flex justify-end mt-4">
            <button
              onClick={submitResponse}
              disabled={!gameState.userResponse.trim() || gameState.loading}
              className="px-6 py-3 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {gameState.loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Getting Feedback...
                </>
              ) : (
                <>
                  Submit Response
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Feedback Card */}
      {gameState.feedback && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <CheckCircle size={18} className="text-green-500" />
            AI Feedback
          </h2>
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/10 dark:to-emerald-900/10 rounded-xl p-5 border border-green-100 dark:border-green-800 mb-4">
            <p className="text-gray-900 dark:text-white leading-relaxed whitespace-pre-wrap">{gameState.feedback}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={nextRound}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all flex items-center justify-center gap-2"
            >
              Next Round
              <ArrowRight size={18} />
            </button>
            <button
              onClick={resetGame}
              className="px-6 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              Change Game
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
