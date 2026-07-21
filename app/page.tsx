"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Flame, BookOpen, Brain, Trophy, TrendingUp, Award, Target, Calendar } from "lucide-react";

interface Progress {
  total_xp: number;
  current_streak: number;
  words_learned: number;
  lessons_completed: number;
  quizzes_taken: number;
  last_activity_date: string;
}

export default function HomePage() {
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    fetch("/api/progress")
      .then((r) => r.json())
      .then(setProgress)
      .catch(console.error);
  }, []);

  const stats = [
    { label: "Words Learned", value: progress?.words_learned || 0, icon: BookOpen, color: "from-blue-500 to-cyan-500" },
    { label: "Lessons Completed", value: progress?.lessons_completed || 0, icon: Brain, color: "from-purple-500 to-pink-500" },
    { label: "Quizzes Taken", value: progress?.quizzes_taken || 0, icon: Trophy, color: "from-orange-500 to-red-500" },
    { label: "Day Streak", value: progress?.current_streak || 0, icon: Flame, color: "from-yellow-500 to-orange-500" },
  ];

  const modules = [
    { title: "Vocabulary", desc: "Build your word bank", icon: BookOpen, href: "/vocabulary", gradient: "from-blue-500 to-cyan-500" },
    { title: "Grammar", desc: "Master the rules", icon: Brain, href: "/grammar", gradient: "from-purple-500 to-pink-500" },
    { title: "Reading", desc: "Comprehension practice", icon: BookOpen, href: "/reading", gradient: "from-green-500 to-emerald-500" },
    { title: "Listening", desc: "Improve understanding", icon: BookOpen, href: "/listening", gradient: "from-indigo-500 to-blue-500" },
    { title: "Take a Quiz", desc: "Test your skills", icon: Trophy, href: "/quiz", gradient: "from-orange-500 to-red-500" },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 p-8 text-white shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -ml-48 -mb-48" />
        <div className="relative z-10">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Welcome back! 👋</h1>
          <p className="text-white/90 text-lg">Ready to continue your English learning journey?</p>
          <div className="flex items-center gap-4 mt-6">
            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
              <Award className="text-yellow-300" size={20} />
              <span className="font-bold">{progress?.total_xp || 0} XP</span>
            </div>
            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
              <Flame className="text-orange-300" size={20} />
              <span className="font-bold">{progress?.current_streak || 0} Day Streak</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm card-hover">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center mb-4 shadow-lg`}>
                <Icon className="text-white" size={20} />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
            </div>
          );
        })}
      </div>

      {/* Learning Modules */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Learning Modules</h2>
          <TrendingUp className="text-green-500" size={20} />
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link key={mod.title} href={mod.href}>
                <div className="group bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm card-hover cursor-pointer">
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${mod.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                    <Icon className="text-white" size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{mod.title}</h3>
                  <p className="text-sm text-muted-foreground">{mod.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Daily Goal */}
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/10 dark:to-emerald-900/10 rounded-2xl p-6 border border-green-100 dark:border-green-800">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Target className="text-green-600 dark:text-green-400" size={20} />
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Daily Goal</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">Complete at least 3 activities today!</p>
            <div className="w-full bg-white dark:bg-gray-800 rounded-full h-3 overflow-hidden shadow-inner">
              <div className="bg-gradient-to-r from-green-500 to-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: "60%" }} />
            </div>
            <p className="text-xs text-muted-foreground mt-2">2 of 3 activities completed</p>
          </div>
          <Calendar className="text-green-500" size={24} />
        </div>
      </div>
    </div>
  );
}
