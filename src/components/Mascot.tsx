import React from "react";
import { Sparkles, Bot, GraduationCap, Quote } from "lucide-react";

interface MascotProps {
  expression: "happy" | "thinking" | "mindblown" | "encouraging" | "celebrating";
  message?: string;
  className?: string;
}

export default function Mascot({ expression, message, className = "" }: MascotProps) {
  const getExpressionStyles = () => {
    switch (expression) {
      case "mindblown":
        return {
          bg: "bg-amber-100 border-amber-300 text-amber-700",
          emoji: "🤯",
          color: "border-amber-400 text-amber-600",
          shadow: "shadow-amber-200/50",
          title: "Mind-Blown Twist-O-Bot!"
        };
      case "thinking":
        return {
          bg: "bg-sky-100 border-sky-300 text-sky-700",
          emoji: "🤔",
          color: "border-sky-400 text-sky-600",
          shadow: "shadow-sky-200/50",
          title: "Twist-O-Bot is Thinking..."
        };
      case "encouraging":
        return {
          bg: "bg-emerald-100 border-emerald-300 text-emerald-700",
          emoji: "💡",
          color: "border-emerald-400 text-emerald-600",
          shadow: "shadow-emerald-200/50",
          title: "Twist-O-Bot's Idea Spark"
        };
      case "celebrating":
        return {
          bg: "bg-rose-100 border-rose-300 text-rose-700",
          emoji: "🎉",
          color: "border-rose-400 text-rose-600",
          shadow: "shadow-rose-200/50",
          title: "Hurrah! You Did It!"
        };
      default:
        return {
          bg: "bg-indigo-100 border-indigo-300 text-indigo-700",
          emoji: "🤖",
          color: "border-indigo-400 text-indigo-600",
          shadow: "shadow-indigo-200/50",
          title: "Friendly Twist-O-Bot"
        };
    }
  };

  const style = getExpressionStyles();

  return (
    <div id="mascot-container" className={`flex flex-col md:flex-row items-center gap-4 bg-white/75 backdrop-blur-sm p-4 rounded-2xl border border-indigo-100 shadow-md ${style.shadow} ${className}`}>
      {/* Bot Icon and Badge */}
      <div id="mascot-badge" className="relative flex-shrink-0">
        <div className={`w-16 h-16 rounded-full border-2 ${style.bg} flex items-center justify-center text-3xl shadow-inner relative animate-pulse`}>
          {style.emoji}
        </div>
        <div className="absolute -bottom-1 -right-1 bg-indigo-600 text-white rounded-full p-1 border border-white shadow-sm">
          <Sparkles className="w-4.5 h-4.5" />
        </div>
      </div>

      {/* Mascot Message Bubble */}
      <div id="mascot-speech" className="flex-1 text-center md:text-left">
        <div className="flex items-center justify-center md:justify-start gap-1.5 mb-1">
          <Bot className="w-4 h-4 text-indigo-600" />
          <span className="font-sans font-bold text-sm tracking-tight text-indigo-900 uppercase">
            {style.title}
          </span>
          <GraduationCap className="w-4 h-4 text-indigo-600 ml-1.5" />
          <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-mono font-medium">Socratic Guide</span>
        </div>
        {message ? (
          <p className="font-sans text-sm md:text-base text-gray-700 leading-relaxed font-normal">
            "{message}"
          </p>
        ) : (
          <p className="font-sans text-sm text-gray-400 italic">
            Ready to help you turn your story upside down!
          </p>
        )}
      </div>
    </div>
  );
}
