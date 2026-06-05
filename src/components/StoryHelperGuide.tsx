import React from "react";
import { BookOpen, HelpCircle, Lightbulb, Zap } from "lucide-react";

export default function StoryHelperGuide() {
  return (
    <div id="story-helper-guide" className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100 p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <div className="bg-indigo-600 text-white rounded-lg p-1.5 shadow-sm">
          <BookOpen className="w-5 h-5" />
        </div>
        <h2 className="font-sans font-bold text-lg text-indigo-950">
          What is a Story Twist? 🌪️
        </h2>
      </div>

      <p className="font-sans text-sm md:text-base text-indigo-900 mb-5 leading-relaxed font-normal">
        A <strong>plot twist</strong> is like a magic trick in a story! It's an unexpected turn of events that completely surprises your reader because it changes what they <em>assumed</em> was happening.
      </p>

      {/* Interactive Rules */}
      <div id="twist-rules-grid" className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
        <div className="bg-white p-4 rounded-xl border border-indigo-100/50 shadow-xs flex flex-col gap-2">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">💡</span>
            <span className="font-sans font-bold text-sm text-indigo-950">1. Break an Assumption</span>
          </div>
          <p className="font-sans text-xs text-indigo-800 leading-normal font-normal">
            Think of what the reader expects to happen next. Now, do the exact opposite or find a clever detour!
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-indigo-100/50 shadow-xs flex flex-col gap-2">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">😲</span>
            <span className="font-sans font-bold text-sm text-indigo-950">2. Bring on the Surprise</span>
          </div>
          <p className="font-sans text-xs text-indigo-800 leading-normal font-normal">
            Make your reader go, "Wait, what?!" Or make them laugh out loud at a funny reveal.
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-indigo-100/50 shadow-xs flex flex-col gap-2">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">🧩</span>
            <span className="font-sans font-bold text-sm text-indigo-950">3. Must Make Sense</span>
          </div>
          <p className="font-sans text-xs text-indigo-800 leading-normal font-normal">
            A good twist cannot just be "it was all a dream." It has to fit the characters like a puzzle piece when you think about it!
          </p>
        </div>
      </div>

      {/* Comparison Drawer */}
      <div id="twist-comparison" className="bg-white rounded-xl border border-purple-100 p-4 shadow-xs">
        <h3 className="font-sans font-bold text-sm text-purple-950 mb-3 flex items-center gap-1.5">
          <Zap className="w-4.5 h-4.5 text-purple-600 animate-bounce" />
          The Difference a Twist Makes:
        </h3>
        <div id="comparison-panels" className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs md:text-sm">
          <div className="bg-gray-50 border border-gray-100 rounded-lg p-3">
            <div className="font-sans font-semibold text-gray-500 mb-1">Standard Ending (Boring 💤)</div>
            <p className="font-sans text-gray-700 font-normal italic">
              "The boy chases a shadowy ghost down the hallway. He hits it with a broom, and the ghost flies away into the night sky, never to return."
            </p>
          </div>
          <div className="bg-purple-50/50 border border-purple-100 rounded-lg p-3">
            <div className="font-sans font-semibold text-purple-700 mb-1">Twisty Ending (Epic! 🚀)</div>
            <p className="font-sans text-indigo-950 font-medium italic">
              "The boy chases the shadowy ghost. He pulls back the white bedsheet, only to find his own little dog wearing a laundry slip and holding a toy!"
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
