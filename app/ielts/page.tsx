"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  GraduationCap, Headphones, BookOpen, PenTool, Mic,
  Clock, BarChart2, ChevronRight, Info,
} from "lucide-react";

const modules = [
  {
    href: "/ielts/listening",
    title: "Listening",
    description: "4 sections · 40 questions · 30 minutes",
    detail: "AI-generated audio passages with ElevenLabs natural voice",
    icon: Headphones,
    gradient: "from-blue-500 to-cyan-500",
    time: "30 min",
    maxBand: 9,
  },
  {
    href: "/ielts/reading",
    title: "Reading",
    description: "3 passages · 40 questions · 60 minutes",
    detail: "Academic or General Training AI-generated passages",
    icon: BookOpen,
    gradient: "from-emerald-500 to-teal-500",
    time: "60 min",
    maxBand: 9,
  },
  {
    href: "/ielts/writing",
    title: "Writing",
    description: "Task 1 + Task 2 · 60 minutes",
    detail: "AI evaluates all 4 IELTS Writing criteria with band scores",
    icon: PenTool,
    gradient: "from-violet-500 to-purple-500",
    time: "60 min",
    maxBand: 9,
  },
  {
    href: "/ielts/speaking",
    title: "Speaking",
    description: "Part 1 · Part 2 · Part 3",
    detail: "AI-generated questions with 4-criterion speaking evaluation",
    icon: Mic,
    gradient: "from-orange-500 to-red-500",
    time: "15 min",
    maxBand: 9,
  },
];

const bandDescriptions = [
  { band: "8.5 – 9", label: "Expert" },
  { band: "7 – 8", label: "Very Good" },
  { band: "5.5 – 6.5", label: "Competent" },
  { band: "4 – 5", label: "Limited" },
  { band: "1 – 3.5", label: "Beginner" },
];

export default function IELTSPage() {
  const [examType, setExamType] = useState<"academic" | "general">("academic");

  useEffect(() => {
    const saved = localStorage.getItem("ielts_exam_type") as "academic" | "general" | null;
    if (saved) setExamType(saved);
  }, []);

  const handleExamTypeChange = (type: "academic" | "general") => {
    setExamType(type);
    localStorage.setItem("ielts_exam_type", type);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 p-8 text-white shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -ml-48 -mb-48" />
        <div className="relative z-10 flex items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
            <GraduationCap size={32} className="text-white" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-1">IELTS Preparation</h1>
            <p className="text-white/90 text-lg">AI-powered practice for all 4 modules</p>
          </div>
        </div>
      </div>

      {/* Exam Type Selector */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Select Exam Type</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {(["academic", "general"] as const).map((type) => (
            <button
              key={type}
              onClick={() => handleExamTypeChange(type)}
              className={`p-5 rounded-xl border-2 text-left transition-all ${
                examType === type
                  ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20"
                  : "border-gray-200 dark:border-gray-700 hover:border-emerald-300"
              }`}
            >
              <p className="font-bold text-gray-900 dark:text-white capitalize mb-1">
                {type === "academic" ? "Academic" : "General Training"}
              </p>
              <p className="text-sm text-muted-foreground">
                {type === "academic"
                  ? "For university admission — academic reading & formal writing"
                  : "For work/migration — practical reading & informal writing"}
              </p>
              {examType === type && (
                <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-300 font-medium">
                  Selected
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Module Cards */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-5">Practice Modules</h2>
        <div className="grid md:grid-cols-2 gap-5">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={`${mod.href}?type=${examType}`}
              >
                <div className="group bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm card-hover cursor-pointer">
                  <div className="flex items-start gap-4">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${mod.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform flex-shrink-0`}>
                      <Icon className="text-white" size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">{mod.title}</h3>
                        <div className="flex items-center gap-1 text-muted-foreground text-xs">
                          <Clock size={12} />
                          {mod.time}
                        </div>
                      </div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">{mod.description}</p>
                      <p className="text-xs text-muted-foreground mb-3">{mod.detail}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs px-2 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-1">
                          <BarChart2 size={10} />
                          Band 0–9
                        </span>
                        <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-sm font-medium group-hover:gap-2 transition-all">
                          Start <ChevronRight size={16} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Band Scale */}
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/10 dark:to-teal-900/10 rounded-2xl p-6 border border-emerald-100 dark:border-emerald-800">
        <div className="flex items-center gap-2 mb-4">
          <Info size={18} className="text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-bold text-gray-900 dark:text-white">IELTS Band Score Scale</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {bandDescriptions.map(({ band, label }) => (
            <div key={band} className="bg-white dark:bg-gray-900 rounded-xl p-3 text-center border border-emerald-100 dark:border-emerald-800">
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{band}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
