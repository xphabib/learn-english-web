"use client";
import { useState } from "react";
import { Trophy, Brain, BookOpen, FileText, Headphones, ArrowRight } from "lucide-react";
import Link from "next/link";

const quizTypes = [
  {
    id: "vocabulary",
    title: "Vocabulary Quiz",
    description: "Test your word knowledge with this vocabulary challenge",
    icon: BookOpen,
    gradient: "from-blue-500 to-cyan-500",
    href: "/vocabulary",
  },
  {
    id: "grammar",
    title: "Grammar Quiz",
    description: "Check your understanding of English grammar rules",
    icon: Brain,
    gradient: "from-purple-500 to-pink-500",
    href: "/grammar",
  },
  {
    id: "reading",
    title: "Reading Comprehension",
    description: "Answer questions about reading passages",
    icon: FileText,
    gradient: "from-green-500 to-emerald-500",
    href: "/reading",
  },
  {
    id: "listening",
    title: "Listening Practice",
    description: "Test your listening comprehension skills",
    icon: Headphones,
    gradient: "from-indigo-500 to-blue-500",
    href: "/listening",
  },
];

export default function QuizPage() {
  const [recentScores, setRecentScores] = useState<Array<{ quiz_type: string; score: number; total: number; completed_at: string }>>([]);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-2xl mx-auto mb-4">
          <Trophy className="text-white" size={32} />
        </div>
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Quiz Center</h1>
        <p className="text-muted-foreground text-lg">Challenge yourself and track your progress</p>
      </div>

      {/* Quiz Type Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        {quizTypes.map((quiz) => {
          const Icon = quiz.icon;
          return (
            <Link key={quiz.id} href={quiz.href}>
              <div className="group bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm card-hover cursor-pointer">
                <div className="flex items-start gap-4">
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${quiz.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform flex-shrink-0`}>
                    <Icon className="text-white" size={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{quiz.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{quiz.description}</p>
                    <div className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                      Start Quiz
                      <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Info Section */}
      <div className="bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/10 dark:to-indigo-900/10 rounded-2xl p-8 border border-purple-100 dark:border-purple-800">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              1
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Choose a Topic</h3>
              <p className="text-sm text-muted-foreground">Select the area you want to practice</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              2
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Complete Exercises</h3>
              <p className="text-sm text-muted-foreground">Answer questions at your own pace</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              3
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Earn XP & Learn</h3>
              <p className="text-sm text-muted-foreground">Get instant feedback and gain experience</p>
            </div>
          </div>
        </div>
      </div>

      {/* Motivational Banner */}
      <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold mb-1">Ready to test your skills?</h3>
            <p className="text-white/90">Each quiz helps you identify areas for improvement</p>
          </div>
          <Trophy size={48} className="text-white/30" />
        </div>
      </div>
    </div>
  );
}
