import React, { useState, useEffect } from "react";
import { 
  Sparkles, 
  BookOpen, 
  HelpCircle, 
  Lightbulb, 
  Zap, 
  Plus, 
  Trash2, 
  Copy, 
  RotateCcw, 
  User, 
  Award, 
  Flame, 
  BookOpenCheck,
  CheckCircle2, 
  ArrowRight,
  RefreshCw,
  HelpCircle as QuestionIcon,
  Smile,
  Frown,
  Compass,
  CornerDownRight,
  BookMarked
} from "lucide-react";
import { StoryStarter, STORY_STARTERS } from "./components/StoryIdeas";
import { StorySession, TwistChoice, StoryAnalysisResponse, TwistEvaluationResponse } from "./types";
import Mascot from "./components/Mascot";
import StoryHelperGuide from "./components/StoryHelperGuide";

export default function App() {
  // --- Profile & Gamification States ---
  const [studentName, setStudentName] = useState<string>(() => {
    return localStorage.getItem("twist_student_name") || "Leo B.";
  });
  const [studentXP, setStudentXP] = useState<number>(() => {
    const savedXP = localStorage.getItem("twist_student_xp");
    return savedXP ? parseInt(savedXP, 10) : 450;
  });
  const [streakDays, setStreakDays] = useState<number>(3);

  // --- Saved Tales list ---
  const [savedLibrary, setSavedLibrary] = useState<StorySession[]>(() => {
    try {
      const data = localStorage.getItem("twist_story_library");
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  });

  // --- Current Active Session State ---
  const [step, setStep] = useState<"input" | "socraticCode" | "evaluation" | "reflection" | "finished">("input");
  const [customStarterText, setCustomStarterText] = useState("");
  const [selectedStarter, setSelectedStarter] = useState<StoryStarter | null>(null);
  
  // Active API Response states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [encouragingFeedback, setEncouragingFeedback] = useState("");
  const [socraticQuestion, setSocraticQuestion] = useState("");
  const [scaffoldChoices, setScaffoldChoices] = useState<TwistChoice[]>([]);
  
  // Scaffold Helper triggers (Struggling state)
  const [showScaffold, setShowScaffold] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<TwistChoice | null>(null);
  const [studentTwistInput, setStudentTwistInput] = useState("");
  
  // Evaluation API result states
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isActuallyTwisty, setIsActuallyTwisty] = useState<boolean | null>(null);
  const [coachFeedback, setCoachFeedback] = useState("");
  const [reflectionPrompt, setReflectionPrompt] = useState("");
  
  // Student rating states (to measure if they feel it is twisty enough)
  const [studentTwistyRating, setStudentTwistyRating] = useState<number>(3);
  const [studentReflectiveAnswer, setStudentReflectiveAnswer] = useState("");
  const [isTwistyEnoughConfirmed, setIsTwistyEnoughConfirmed] = useState<boolean | null>(null);
  const [showStatusTooltip, setShowStatusTooltip] = useState<string | null>(null);

  // Save Name / Session configurations
  useEffect(() => {
    localStorage.setItem("twist_student_name", studentName);
  }, [studentName]);

  useEffect(() => {
    localStorage.setItem("twist_student_xp", studentXP.toString());
  }, [studentXP]);

  const saveLibraryToCookies = (newLib: StorySession[]) => {
    setSavedLibrary(newLib);
    localStorage.setItem("twist_story_library", JSON.stringify(newLib));
  };

  // Helper: Earn XP
  const earnXP = (points: number) => {
    setStudentXP(prev => prev + points);
    triggerAlert(`+${points} XP Points Earned! 🚀`);
  };

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const triggerAlert = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // --- Handlers ---
  const handleSelectStarter = (starter: StoryStarter) => {
    setSelectedStarter(starter);
    setCustomStarterText(starter.starterText);
  };

  // Step 1: Submit Story Starter for analysis
  const handleAnalyzeStory = async () => {
    const finalStoryText = customStarterText.trim();
    if (!finalStoryText) {
      setApiError("Please choose an idea or type your own story starter first!");
      return;
    }
    if (finalStoryText.split(/\s+/).length < 5) {
      setApiError("Write a slightly longer story starter so Twist-O-Bot has characters to play with! (At least 5 words)");
      return;
    }

    setApiError(null);
    setIsAnalyzing(true);
    try {
      const response = await fetch("/api/twist/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originalStory: finalStoryText })
      });
      if (!response.ok) {
        throw new Error("Could not connect with Twist-O-Bot. Please check your API key setup in Secrets panel!");
      }

      const data: StoryAnalysisResponse = await response.json();
      setEncouragingFeedback(data.encouragingFeedback);
      setSocraticQuestion(data.socraticQuestion);
      setScaffoldChoices(data.scaffoldChoices);
      
      // Advance to Socratic Mode
      setStep("socraticCode");
      setShowScaffold(false);
      setSelectedChoice(null);
      setStudentTwistInput("");
      earnXP(50);
    } catch (err: any) {
      setApiError(err.message || "Failed to analyze your story.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handle choice selection if student clicked "I'm stuck"
  const handleSelectChoice = (choice: TwistChoice) => {
    setSelectedChoice(choice);
    // Populate simple prefix or guidelines in text field but force them to write descriptions
    // DO NOT write the whole Twist for them - they must customize and elaborate!
    const guidancePrefix = `For my twist, I choose "${choice.title}". Here is how it happens: `;
    setStudentTwistInput(guidancePrefixContent => {
      if (guidancePrefixContent.startsWith("For my twist, I choose")) {
        return guidancePrefix;
      }
      return guidancePrefix + guidancePrefixContent;
    });
  };

  // Step 2: Submit Student Twist for evaluation
  const handleEvaluateTwist = async () => {
    const twistText = studentTwistInput.trim();
    if (!twistText) {
      setApiError("Please type your twist ideas! Twist-O-Bot wants to hear what wild surprise you can cook up.");
      return;
    }

    // Cognitive Offloading Check: Prevents lazy short inputs like "yes", "i don't know", the literal starter choice name etc.
    const cleanTwist = twistText.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    const tooShort = cleanTwist.split(/\s+/).length < 4;
    const isLazyChoiceFallback = selectedChoice && cleanTwist === `for my twist i choose ${selectedChoice.title.toLowerCase()} here is how it happens`;
    const isUnimaginativeCopy = selectedChoice && cleanTwist.includes(selectedChoice.description.toLowerCase().slice(0, 15));

    if (tooShort) {
      setApiError("Oh! That is a bit too short. To prove you are doing the thinking, write a longer surprise! Add some actions or sensory details.");
      return;
    }

    if (isLazyChoiceFallback) {
      setApiError("Nice start! But don't just leave the blank template! Type what happens next in your own words, to keep your brain active!");
      return;
    }

    setApiError(null);
    setIsEvaluating(true);

    try {
      const response = await fetch("/api/twist/evaluate-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalStory: customStarterText,
          socraticQuestion: socraticQuestion,
          studentTwist: twistText,
          wasChoiceSelected: !!selectedChoice,
          selectedChoiceTitle: selectedChoice?.title || ""
        })
      });

      if (!response.ok) {
        throw new Error("Unable to check your twist idea. Try again!");
      }

      const data: TwistEvaluationResponse = await response.json();
      setIsActuallyTwisty(data.isActuallyTwisty);
      setCoachFeedback(data.coachFeedback);
      setReflectionPrompt(data.reflectionPrompt);

      // Advance to Reflection & Twistiness-Meter Step
      setStep("evaluation");
      setStudentTwistyRating(data.isActuallyTwisty ? 4 : 2);
      setIsTwistyEnoughConfirmed(null);
      setStudentReflectiveAnswer("");
      earnXP(100);
    } catch (err: any) {
      setApiError(err.message || "Failed to evaluate your twist.");
    } finally {
      setIsEvaluating(false);
    }
  };

  // Move from Evaluation feedback to active student self check
  const handleProceedToReflection = () => {
    if (isTwistyEnoughConfirmed === null) {
      setApiError("Please tell Twist-O-Bot if you feel your choice is twisty enough!");
      return;
    }
    setApiError(null);
    setStep("reflection");
  };

  // Step 3: Finish story & save to local library
  const handleFinishAndSave = () => {
    if (!studentReflectiveAnswer.trim()) {
      setApiError("Please answer the reflection question first! Writing down why it works helps solidify your storytelling skills!");
      return;
    }

    setApiError(null);
    
    // Synthesize final creative summary
    const surpriseHeader = studentTwistInput.trim();
    const compositeSummary = `${customStarterText.trim()} But then, suddenly, a wild twist occurs: ${surpriseHeader}`;

    const newSession: StorySession = {
      id: "session_" + Date.now(),
      title: selectedStarter?.title || "My Custom Myth",
      originalStory: customStarterText,
      encouragingFeedback,
      socraticQuestion,
      scaffoldChoices,
      studentTwistInput,
      wasChoiceSelected: !!selectedChoice,
      selectedChoiceId: selectedChoice?.id,
      selectedChoiceTitle: selectedChoice?.title,
      struggledAndTookChoices: showScaffold,
      isActuallyTwisty: isActuallyTwisty ?? false,
      coachFeedback,
      reflectionPrompt,
      studentTwistyRating,
      studentReflectiveAnswer,
      isTwistyEnoughConfirmed: isTwistyEnoughConfirmed ?? false,
      finalStorySummary: compositeSummary,
      createdAt: Date.now()
    };

    const updatedLibrary = [newSession, ...savedLibrary];
    saveLibraryToCookies(updatedLibrary);
    
    setStep("finished");
    earnXP(150);
    triggerAlert("Story Finished and Saved to your Library Box! 🎉 +150 XP");
  };

  // Reset / Start over
  const handleReset = () => {
    setStep("input");
    setCustomStarterText("");
    setSelectedStarter(null);
    setEncouragingFeedback("");
    setSocraticQuestion("");
    setScaffoldChoices([]);
    setShowScaffold(false);
    setSelectedChoice(null);
    setStudentTwistInput("");
    setIsActuallyTwisty(null);
    setCoachFeedback("");
    setReflectionPrompt("");
    setIsTwistyEnoughConfirmed(null);
    setStudentReflectiveAnswer("");
    setApiError(null);
  };

  // Delete a story
  const handleDeleteStory = (id: string) => {
    const nextLib = savedLibrary.filter(story => story.id !== id);
    saveLibraryToCookies(nextLib);
    triggerAlert("Story deleted from library.");
  };

  // Copy composite story to clipboard
  const handleCopyStory = (summaryText: string) => {
    navigator.clipboard.writeText(summaryText);
    triggerAlert("Copied entire story to clipboard! 📋");
  };

  return (
    <div id="twist-app-root" className="min-h-screen bg-[#FAF9F6] text-[#1A1A1A] p-4 md:p-8 flex flex-col font-sans selection:bg-[#FFD700]">
      
      {/* Toast Alert Popup */}
      {toastMessage && (
        <div id="toast-banner" className="fixed top-5 right-5 z-50 bg-[#FFD700] border-2 border-[#1A1A1A] px-6 py-3 rounded-xl font-bold shadow-[4px_4px_0px_0px_rgba(26,26,26,1)] flex items-center gap-2 animate-bounce">
          <Award className="w-5 h-5 text-indigo-950" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER SECTION (Bento Style) */}
      <header id="app-header" className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-[#5A5A40] opacity-80 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#5A5A40]" />
            Storycraft Workshop
          </p>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-[#1A1A1A] flex items-center gap-3">
             The Twist Architect
            <span className="text-3xl md:text-4xl animate-pulse">🌪️</span>
          </h1>
          <p className="text-sm font-medium text-gray-500 max-w-xl">
            Learn to break expectations, think critically, and conquer writer's block. No copy-pasting allowed!
          </p>
        </div>

        {/* Gamification Badges Box */}
        <div id="gamification-badging" className="flex flex-wrap gap-3 w-full md:w-auto">
          {/* Student Profile Input */}
          <div className="bg-white border-2 border-[#1A1A1A] px-4 py-2 rounded-2xl flex items-center gap-2 shadow-[3px_3px_0px_0px_rgba(26,26,26,1)] w-full sm:w-auto">
            <span className="text-xs font-bold uppercase text-[#5A5A40]">Student:</span>
            <input 
              type="text" 
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="font-bold text-sm bg-transparent outline-none border-b border-dashed border-gray-400 focus:border-indigo-600 transition-colors w-24"
              placeholder="Your Name"
            />
          </div>

          <div className="bg-[#E9F0E6] border-2 border-[#1A1A1A] px-4 py-2 rounded-2xl flex items-center gap-2 shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">
            <Award className="w-4.5 h-4.5 text-[#5A5A40]" />
            <span className="text-xs font-bold text-gray-600 uppercase">XP Eearned</span>
            <span className="text-sm font-black text-[#1A1A1A] bg-white px-2 py-0.5 rounded border border-[#1A1A1A]">{studentXP}</span>
          </div>

          <div className="bg-[#FDF4E3] border-2 border-[#1A1A1A] px-4 py-2 rounded-2xl flex items-center gap-2 shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]">
            <Flame className="w-4.5 h-4.5 text-orange-500 animate-bounce" />
            <span className="text-xs font-bold text-gray-600 uppercase">Streak</span>
            <span className="text-sm font-black text-[#1A1A1A]">{streakDays} Days</span>
          </div>
        </div>
      </header>

      {/* API Configuration & Connection Status Indicator */}
      {apiError && (
        <div id="error-card" className="bg-red-50 border-2 border-red-500 text-red-900 rounded-2xl p-4 mb-6 shadow-[4px_4px_0px_0px_rgba(220,38,38,1)] flex flex-col gap-1">
          <div className="flex items-center gap-2 font-black text-sm uppercase">
            <span>⚠️ Sparky Warning!</span>
          </div>
          <p className="text-xs md:text-sm font-normal">
            {apiError}
          </p>
          <p className="text-xs text-red-700/80 mt-1 italic font-medium">To fix, ensure you configured GEMINI_API_KEY in the Secrets panel!</p>
        </div>
      )}

      {/* CORE BENTO CONTAINER (Grid & Flex Layouts combined) */}
      <main id="bento-layout-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-grow items-start">
        
        {/* ================= LEFT GRID COLUMN (STORY CORE MODULES) - 7 cols ================= */}
        <section id="story-studio-container" className="lg:col-span-8 space-y-6">
          
          {/* Interactive Lesson Panel / Mascot Message box */}
          <div id="bot-mascot-box" className="w-full">
            <Mascot 
              expression={
                step === "input" 
                  ? (isAnalyzing ? "thinking" : "happy") 
                  : step === "socraticCode"
                    ? (showScaffold ? "encouraging" : "thinking")
                    : step === "evaluation"
                      ? (isActuallyTwisty ? "mindblown" : "thinking")
                      : step === "reflection"
                        ? "encouraging"
                        : "celebrating"
              } 
              message={
                step === "input" 
                  ? "Welcome, Storyteller! Give me a simple premise or select one of my fun starters below, and we'll engineer an epic mystery plot twist together!"
                  : step === "socraticCode"
                    ? encouragingFeedback + " " + socraticQuestion
                    : step === "evaluation"
                      ? coachFeedback
                      : step === "reflection"
                        ? reflectionPrompt
                        : "Amazing work! You successfully engineered a plot twist that breaks expectation without getting your brain offloaded! Let's save this masterpiece!"
              }
            />
          </div>

          {/* ACTIVE STUDIO BOARD */}
          <div id="active-studio-board" className="bg-white border-2 border-[#1A1A1A] rounded-[2rem] p-6 md:p-8 shadow-[8px_8px_0px_0px_rgba(26,26,26,1)] relative transition-all duration-300">
            
            {/* Active Step Progress Flags (Top Neobrutalist Sticker Badge) */}
            <div className="absolute -top-4 -left-4 bg-[#FFD700] border-2 border-[#1A1A1A] px-4 py-1.5 font-sans font-black text-xs uppercase rounded-lg tracking-wide transform -rotate-1 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] flex items-center gap-1">
              <span>Step {step === "input" ? "1" : step === "socraticCode" ? "2" : step === "evaluation" ? "3" : step === "reflection" ? "4" : "5"} of 5</span>
              <span>•</span>
              <span className="text-[#5A5A40]">
                {step === "input" && "Spark your story"}
                {step === "socraticCode" && "Socratic Challenge"}
                {step === "evaluation" && "Is It Twisty?"}
                {step === "reflection" && "Reflection Journal"}
                {step === "finished" && "Completed Showcase"}
              </span>
            </div>

            {/* Step 1: Input Story Spark */}
            {step === "input" && (
              <div id="studio-step-1" className="pt-4 space-y-6">
                <div>
                  <h2 className="font-sans font-black text-xl text-[#1A1A1A] mb-2 uppercase tracking-tight flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-indigo-600" />
                    1. Write or Pick Your Story Starter
                  </h2>
                  <p className="font-sans text-xs text-gray-500 font-medium max-w-lg mb-4">
                    Describe your opening scene. Tell us who the characters are and what normal mission they are setting out to complete.
                  </p>

                  {/* Built-in starters deck */}
                  <div className="mb-4">
                    <label className="block text-xs font-bold uppercase text-[#5A5A40] mb-2 font-mono tracking-tight">
                      Or pick a fun base card below:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {STORY_STARTERS.map((starter) => {
                        const isChosen = selectedStarter?.title === starter.title;
                        return (
                          <button
                            key={starter.title}
                            type="button"
                            onClick={() => handleSelectStarter(starter)}
                            className={`p-3 text-left rounded-xl border-2 transition-all cursor-pointer flex flex-col gap-1 group ${
                              isChosen 
                                ? "bg-[#FFD700]/30 border-2 border-[#1A1A1A] shadow-[3px_3px_0px_0px_rgba(26,26,26,1)]" 
                                : "bg-gray-50 border-gray-200 hover:bg-white hover:border-[#1A1A1A]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-xs font-sans text-indigo-950 flex items-center gap-1.5">
                                <span className="text-lg">{starter.emoji}</span>
                                {starter.title}
                              </span>
                              <span className="text-[10px] font-mono text-gray-400 bg-white px-1.5 py-0.5 rounded border border-gray-100 uppercase group-hover:border-[#1A1A1A]">
                                {starter.category}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                              "{starter.starterText}"
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Character Input Area */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold uppercase text-[#5A5A40] font-mono">
                        Write down your story starter here:
                      </label>
                      <span className="text-xs text-gray-450 font-mono">{customStarterText.length} chars</span>
                    </div>
                    <textarea
                      value={customStarterText}
                      onChange={(e) => {
                        setCustomStarterText(e.target.value);
                        if (selectedStarter && e.target.value !== selectedStarter.starterText) {
                          setSelectedStarter(null); // Deselect premade deck as user edited
                        }
                      }}
                      rows={4}
                      placeholder="e.g. A space adventurer landed on Mars to collect red soil, but all he found was..."
                      className="w-full bg-slate-50 border-2 border-[#1A1A1A] focus:bg-white p-4 rounded-xl focus:ring-0 outline-none text-sm md:text-base text-[#1A1A1A] font-medium leading-relaxed shadow-inner"
                    />
                  </div>
                </div>

                {/* Socratic Helper Guideline block */}
                <div className="bg-[#FDF4E3] border border-[#1A1A1A] rounded-xl p-4 flex gap-3 text-xs md:text-sm text-[#1A1A1A]">
                  <span className="text-2xl flex-shrink-0">🧙‍♂️</span>
                  <div>
                    <span className="font-bold block mb-0.5 text-[#5A5A40] uppercase text-xs">Twist Architect Socratic Guideline:</span>
                    We will analyze your script first, then give you custom praise & a Socratic guide question. Try your hardest to invent a plot twist!
                  </div>
                </div>

                {/* Submit Action Button */}
                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleAnalyzeStory}
                    disabled={isAnalyzing}
                    className="w-full sm:w-auto bg-[#5A5A40] text-white border-2 border-[#1A1A1A] px-8 py-3.5 rounded-xl font-bold tracking-wide hover:bg-[#4a4a34] active:translate-y-0.5 shadow-[4px_4px_0px_0px_rgba(26,26,26,1)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {isAnalyzing ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        Analyzing Story Seed...
                      </>
                    ) : (
                      <>
                        <span>Get Socratic Coaching Guidance</span>
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Socratic Challenge & Text input with Optional Scaffolding */}
            {step === "socraticCode" && (
              <div id="studio-step-2" className="pt-4 space-y-6">
                
                {/* Visual Copy of Original Starter */}
                <div className="bg-slate-50 border border-dashed border-[#1A1A1A] p-4 rounded-xl">
                  <span className="text-xs uppercase font-bold text-gray-400 block font-mono mb-1">Your Original Story Beginning:</span>
                  <p className="font-serif italic text-sm text-[#333] leading-relaxed">
                    "{customStarterText}"
                  </p>
                </div>

                {/* Central Socratic Question Board */}
                <div className="bg-[#E9F0E6] border-2 border-[#1A1A1A] p-5 rounded-2xl shadow-[4px_4px_0px_0px_rgba(26,26,26,1)]">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-white border border-[#1A1A1A] text-lg flex items-center justify-center font-bold shadow-xs">
                      ?
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">Your Socratic Mindbreaker:</span>
                      <p className="text-base md:text-lg font-black text-emerald-950 font-sans leading-snug">
                        {socraticQuestion || "What unexpected secret could be hiding behind the main character's next obstacle?"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Socratic Input for twist writing */}
                <div className="space-y-3">
                  <div className="flex justify-between items-end flex-wrap gap-2">
                    <div>
                      <label className="text-xs font-bold uppercase text-[#1A1A1A] font-mono tracking-wide block">
                        Write your surprising plot twist idea below:
                      </label>
                      <span className="text-xs text-indigo-800 font-medium">To avoid offloading, write it out yourself in your own magical words!</span>
                    </div>
                    <span className="text-xs text-gray-400 font-mono">Min 5 words</span>
                  </div>

                  <textarea
                    value={studentTwistInput}
                    onChange={(e) => setStudentTwistInput(e.target.value)}
                    rows={4}
                    placeholder="e.g. But then the knight discovers the red dragon was actually crying! It had captured the princess so she could help read the instructions on a baby dragon's throat remedy..."
                    className="w-full bg-slate-50 border-2 border-[#1A1A1A] focus:bg-white p-4 rounded-xl outline-none text-sm md:text-base font-medium shadow-inner leading-relaxed"
                  />
                  
                  {/* Selected Choice Warning Banner */}
                  {selectedChoice && (
                    <div className="bg-[#FFD700]/25 border border-[#1A1A1A] rounded-xl p-3 text-xs text-[#1A1A1A] flex items-center gap-2">
                      <CornerDownRight className="w-4 h-4 flex-shrink-0 text-[#1A1A1A]" />
                      <span>
                        Starting direction loaded: <strong>"{selectedChoice.title}"</strong>. Remember to build on top of this! Briefly write down the specifics of what they say, look like, or do.
                      </span>
                    </div>
                  )}
                </div>

                {/* Choice Scaffold Button (If Struggling) */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-2">
                  
                  <div className="w-full sm:w-auto">
                    {!showScaffold ? (
                      <button
                        type="button"
                        onClick={() => setShowScaffold(true)}
                        className="text-xs font-bold text-gray-500 hover:text-indigo-600 border-2 border-dashed border-gray-300 hover:border-indigo-600 bg-white px-4 py-2.5 rounded-xl cursor-pointer transition-all flex items-center gap-1.5"
                      >
                        <Compass className="w-4 h-4 animate-spin-slow text-gray-400" />
                        <span>I understand the prompt, but I'm stuck... Show twist inspirations</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowScaffold(false)}
                        className="text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-lg cursor-pointer hover:bg-indigo-100 transition-colors"
                      >
                        Hide the Twist Choice Bank
                      </button>
                    )}
                  </div>

                  <div className="flex gap-3 w-full sm:w-auto">
                    <button
                      onClick={handleReset}
                      className="bg-transparent text-gray-500 border border-gray-300 hover:text-red-600 hover:border-red-600 font-bold text-xs px-4 py-2 rounded-xl transition-all"
                    >
                      Restart From Step 1
                    </button>

                    <button
                      onClick={handleEvaluateTwist}
                      disabled={isEvaluating}
                      className="flex-1 sm:flex-initial bg-[#5A5A40] text-white border-2 border-[#1A1A1A] px-6 py-3 rounded-xl font-bold text-sm tracking-wide shadow-[3px_3px_0px_0px_rgba(26,26,26,1)] hover:bg-[#4a4a34] transition-all flex items-center justify-center gap-1.5"
                    >
                      {isEvaluating ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Evaluation Mode...
                        </>
                      ) : (
                        <>
                          <span>Check My Twist!</span>
                          <CheckCircle2 className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* THE SCAFFOLDED CHOICE BANK (Fades in if struggling) */}
                {showScaffold && (
                  <div id="choice-scaffold-bank" className="bg-[#FDF4E3] border-2 border-[#1A1A1A] rounded-2xl p-5 shadow-[4px_4px_0px_0px_rgba(26,26,26,1)] mt-4 animate-fade-in space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🛠️</span>
                      <div>
                        <h3 className="font-sans font-black text-sm text-[#1A1A1A] uppercase tracking-wide">
                          Scaffolded Plot Twist Inspirations
                        </h3>
                        <p className="text-xs text-gray-550 font-normal">
                          Choose one of these creative angles to break assumptions, and write your story detail.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {scaffoldChoices.map((choice) => {
                        const isChosen = selectedChoice?.id === choice.id;
                        return (
                          <div
                            key={choice.id}
                            onClick={() => handleSelectChoice(choice)}
                            className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between text-left ${
                              isChosen
                                ? "bg-white border-[#1A1A1A] shadow-[3px_3px_0px_0px_rgba(26,26,26,1)] translate-x-[-1px] translate-y-[-1px]"
                                : "bg-white/60 border-orange-100 hover:bg-white hover:border-[#1A1A1A]"
                            }`}
                          >
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold text-orange-600 bg-orange-100/50 px-2 py-0.5 rounded-full uppercase">
                                Idea Type
                              </span>
                              <h4 className="font-sans font-bold text-xs text-[#1A1A1A] uppercase block">
                                {choice.title}
                              </h4>
                              <p className="text-[11px] text-gray-700 leading-normal font-normal">
                                {choice.description}
                              </p>
                            </div>
                            <div className="mt-3 pt-2 border-t border-dashed border-gray-200">
                              <span className="text-[10px] text-gray-500 font-semibold block">WHY IT'S TWISTY:</span>
                              <p className="text-[10px] text-indigo-950 italic">
                                "{choice.whyItsTwisty}"
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: View Evaluation from coach + Twist-o-meter & "Is it twisty enough?" vote */}
            {step === "evaluation" && (
              <div id="studio-step-3" className="pt-4 space-y-6">
                
                {/* Verdict Sticker */}
                <div className="flex items-center gap-3">
                  <div className={`px-4 py-2 rounded-xl font-bold uppercase tracking-wide text-xs border-2 border-[#1A1A1A] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] ${
                    isActuallyTwisty 
                      ? "bg-[#FFD700] text-[#1A1A1A]" 
                      : "bg-[#FF6321] text-white"
                  }`}>
                    {isActuallyTwisty ? "🌟 Real Plat Twist Found!" : "💡 Predictable Ending Detected!"}
                  </div>
                </div>

                {/* Socratic Coaches assessment */}
                <div className="bg-slate-50 border border-[#1A1A1A] p-5 rounded-2xl space-y-2">
                  <h3 className="font-sans font-black text-sm text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
                    <span>Twist-O-Bot's Review:</span>
                  </h3>
                  <p className="text-sm md:text-base text-gray-800 leading-relaxed font-normal">
                    {coachFeedback}
                  </p>
                </div>

                {/* Twist-O-Meter Interactive Dial */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  
                  {/* Gauge layout column (5 cols) */}
                  <div className="md:col-span-5 bg-[#FDF4E3] border-2 border-[#1A1A1A] rounded-2xl p-5 shadow-[4px_4px_0px_0px_rgba(26,26,26,1)] flex flex-col items-center text-center">
                    <span className="text-xs font-black uppercase text-[#5A5A40] mb-2 tracking-wide block">
                      The Twist-O-Meter Dial
                    </span>

                    {/* Simple needle SVG dial */}
                    <div className="relative w-36 h-20 overflow-hidden mb-3">
                      {/* Semi circle background arc */}
                      <svg className="w-full h-full" viewBox="0 0 100 50">
                        <defs>
                          <linearGradient id="meter-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#ef4444" />
                            <stop offset="50%" stopColor="#eab308" />
                            <stop offset="100%" stopColor="#22c55e" />
                          </linearGradient>
                        </defs>
                        <path 
                          d="M10,50 A40,40 0 0,1 90,50" 
                          fill="none" 
                          stroke="url(#meter-grad)" 
                          strokeWidth="8" 
                          strokeLinecap="round" 
                        />
                        {/* Needle */}
                        <g transform={`translate(50,50) rotate(${(studentTwistyRating - 1) * 45 - 90})`}>
                          <line x1="0" y1="0" x2="0" y2="-42" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round" />
                          <polygon points="-4,0 4,0 0,-10" fill="#1A1A1A" />
                        </g>
                        <circle cx="50" cy="50" r="5" fill="#1A1A1A" />
                      </svg>
                    </div>

                    {/* Slider selector for rating twistyness scale 1-5 */}
                    <div className="w-full space-y-1">
                      <div className="flex justify-between text-[10px] uppercase font-bold text-gray-550 px-1">
                        <span>1: Plain 💤</span>
                        <span>3: Surprising 😮</span>
                        <span>5: Epic Twist! 🤯</span>
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="5" 
                        step="1"
                        value={studentTwistyRating}
                        onChange={(e) => setStudentTwistyRating(parseInt(e.target.value, 10))}
                        className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#5A5A40]"
                      />
                      <span className="text-xs font-mono font-bold block text-[#1A1A1A]">
                        Current Setting: Scale Level {studentTwistyRating} / 5
                      </span>
                    </div>
                  </div>

                  {/* "Twisty Enough" Critical Question (7 cols) */}
                  <div className="md:col-span-7 bg-white border-2 border-[#1A1A1A] rounded-2xl p-5 shadow-[4px_4px_0px_0px_rgba(26,26,26,1)] space-y-3">
                    <span className="text-xs font-black uppercase text-purple-800 tracking-wider flex items-center gap-1.5">
                      <QuestionIcon className="w-4.5 h-4.5" />
                      Critical Student Check!
                    </span>
                    <p className="text-sm font-black text-purple-950 font-sans">
                      Let's reflect! In your opinion, do you feel this plot twist is twisty and unexpected enough for your reader?
                    </p>
                    <p className="text-xs text-gray-500 font-medium">
                      (Remember, a great twist breaks expectations but STILL makes complete logical sense based on earlier clues!)
                    </p>

                    <div id="vote-selector-buttons" className="flex gap-3">
                      <button
                        onClick={() => {
                          setIsTwistyEnoughConfirmed(false);
                          setStudentTwistyRating(prev => Math.max(1, prev - 1));
                          triggerAlert("It's okay to want to improve it! Let's think how to twist it more.");
                        }}
                        className={`flex-1 font-bold border-2 p-3 rounded-xl cursor-pointer text-xs uppercase flex items-center justify-center gap-1.5 ${
                          isTwistyEnoughConfirmed === false
                            ? "bg-[#FF6321] text-white border-[#1A1A1A] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]"
                            : "bg-gray-50 border-gray-200 text-[#1A1A1A] hover:bg-gray-100"
                        }`}
                      >
                        <Frown className="w-4 h-4" />
                        <span>No, needs more twist 💤</span>
                      </button>

                      <button
                        onClick={() => {
                          setIsTwistyEnoughConfirmed(true);
                          setStudentTwistyRating(prev => Math.min(5, prev + 1));
                          triggerAlert("Awesome! Rate it highly and let's back it up in reflection!");
                        }}
                        className={`flex-1 font-bold border-2 p-3 rounded-xl cursor-pointer text-xs uppercase flex items-center justify-center gap-1.5 ${
                          isTwistyEnoughConfirmed === true
                            ? "bg-[#E9F0E6] text-emerald-950 border-[#1A1A1A] shadow-[2px_2px_0px_0px_rgba(26,26,26,1)]"
                            : "bg-gray-50 border-gray-200 text-[#1A1A1A] hover:bg-gray-100"
                        }`}
                      >
                        <Smile className="w-4 h-4" />
                        <span>Yes, it is twisty enough! ⚡</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Final Navigation in step 3 */}
                <div className="flex gap-3 justify-end pt-2">
                  <button
                    onClick={() => {
                      setStep("socraticCode"); 
                      setIsTwistyEnoughConfirmed(null);
                    }}
                    className="border border-gray-300 font-bold text-xs hover:text-[#FF6321] px-5 py-2.5 rounded-xl text-gray-550 transition-colors"
                  >
                    ✏️ Rewrite / Refine My Story Text
                  </button>

                  <button
                    onClick={handleProceedToReflection}
                    className="bg-[#5A5A40] text-white border-2 border-[#1A1A1A] px-7 py-3 rounded-xl font-bold text-sm tracking-wide shadow-[3px_3px_0px_0px_rgba(26,26,26,1)] hover:bg-[#4a4a34] transition-all flex items-center gap-1.5"
                  >
                    <span>Proceed to Reflection Prompt</span>
                    <ArrowRight className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Reflection Prompt Journal */}
            {step === "reflection" && (
              <div id="studio-step-4" className="pt-4 space-y-6">
                
                {/* Visual context */}
                <div className="bg-[#1A1A1A] text-white p-5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-orange-400 font-mono tracking-widest uppercase block">Reflecting on:</span>
                    <p className="text-base font-serif italic text-gray-200">
                      "{reflectionPrompt || "How does your twist break assumptions?"}"
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-[#FF6321] border-2 border-white flex-shrink-0 flex items-center justify-center font-bold text-lg text-white shadow-md">
                    💭
                  </div>
                </div>

                {/* Written Socratic Reflection */}
                <div className="space-y-3">
                  <div className="flex justify-between items-end flex-wrap gap-2">
                    <div>
                      <label className="text-xs font-bold uppercase text-[#1A1A1A] font-mono tracking-wide block">
                        Write down your reflection to Twist-O-Bot's question:
                      </label>
                      <span className="text-xs font-semibold text-purple-700 italic">
                        Why does your chosen ending work better than the boring normal one?
                      </span>
                    </div>
                  </div>

                  <textarea
                    value={studentReflectiveAnswer}
                    onChange={(e) => setStudentReflectiveAnswer(e.target.value)}
                    rows={4}
                    placeholder="e.g. My twist works because everyone thinks dragons are mean, so when she sees it crying looking for cold throat remedy, it surprises the reader and makes them laugh, showing that knights and monsters can work together!"
                    className="w-full bg-slate-50 border-2 border-[#1A1A1A] focus:bg-white p-4 rounded-xl outline-none text-sm md:text-base font-medium shadow-inner leading-relaxed"
                  />
                  <p className="text-xs text-gray-400 font-medium italic">
                    💡 High-energy reward: Finishing this reflection logs your completed story to your private showcase scroll and gives you +150 XP!
                  </p>
                </div>

                {/* Step 4 Controls */}
                <div className="flex justify-between pt-2">
                  <button
                    onClick={() => setStep("evaluation")}
                    className="text-xs hover:text-black font-bold text-gray-400 p-2"
                  >
                    ← Back to Twist-O-Meter
                  </button>

                  <button
                    onClick={handleFinishAndSave}
                    className="bg-[#5A5A40] text-white border-2 border-[#1A1A1A] px-8 py-3.5 rounded-xl font-bold text-sm tracking-wide shadow-[4px_4px_0px_0px_rgba(26,26,26,1)] hover:bg-[#4a4a34] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Save My Masterpiece & Earn XP! 🚀</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 5: Finished Celebrating Card */}
            {step === "finished" && (
              <div id="studio-step-5" className="pt-4 space-y-6 text-center">
                <div className="py-6 flex flex-col items-center">
                  <div className="w-20 h-20 rounded-full bg-[#E9F0E6] border-2 border-[#1A1A1A] flex items-center justify-center text-5xl mb-4 shadow-[4px_4px_0px_0px_rgba(26,26,26,1)] animate-bounce">
                    🏆
                  </div>
                  <h2 className="text-3xl font-black text-[#1A1A1A] uppercase tracking-tight font-sans">
                     Twist Architect Certified! 
                  </h2>
                  <p className="text-sm text-emerald-800 font-bold mt-1 max-w-md">
                    Incredible job! You successfully defeated cognitive offloading by choosing a Socratic challenge direction, writing custom story details, and self-reflecting!
                  </p>
                </div>

                {/* Show completed compound copyable story block */}
                <div className="bg-gradient-to-tr from-yellow-50 to-amber-100/50 border-2 border-[#1A1A1A] rounded-2xl p-6 text-left relative shadow-[4px_4px_0px_0px_rgba(26,26,26,1)]">
                  <span className="absolute -top-3.5 right-4 bg-white border border-[#1A1A1A] text-[10px] font-bold text-indigo-950 px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Your Complete Tale 📜
                  </span>
                  <div className="space-y-3 font-serif">
                    <p className="text-sm md:text-base leading-relaxed text-[#1A1A1A] italic">
                      "{customStarterText}"
                    </p>
                    <div className="flex gap-2 items-center text-xs text-orange-600 font-bold font-mono">
                      <span>THE TWIST REVEAL:</span>
                      <span className="w-full h-px bg-orange-200"></span>
                    </div>
                    <p className="text-sm md:text-base leading-relaxed text-indigo-950 font-bold italic">
                      "But then, suddenly, an unexpected twist happens: {studentTwistInput}"
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-dashed border-[#1A1A1A]/20 flex flex-wrap justify-between items-center gap-3">
                    <div className="flex gap-2">
                      <span className="text-xs bg-white px-2.5 py-1 rounded border border-[#1A1A1A] font-sans font-bold">
                        🌟 Self-Rating: {studentTwistyRating}/5 Twistiness
                      </span>
                      <span className="text-xs bg-[#5A5A40] text-white px-2.5 py-1 rounded border border-[#1A1A1A] font-sans font-bold">
                        {isTwistyEnoughConfirmed ? "Checked: Twisty Enough!" : "Needs More Twisting"}
                      </span>
                    </div>
                    
                    <button
                      onClick={() => handleCopyStory(`${customStarterText} Let's add a twist: ${studentTwistInput}`)}
                      className="bg-white border hover:bg-gray-50 border-[#1A1A1A] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shadow-[2px_2px_0px_0px_rgba(26,26,26,1)] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Story Text</span>
                    </button>
                  </div>
                </div>

                {/* Final step choices */}
                <div className="flex gap-3 justify-center pt-2">
                  <button
                    onClick={handleReset}
                    className="bg-[#5A5A40] text-white border-2 border-[#1A1A1A] px-8 py-3.5 rounded-xl font-bold text-sm tracking-wide shadow-[4px_4px_0px_0px_rgba(26,26,26,1)] hover:bg-[#4a4a34] transition-all flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Create Another Twist Story!</span>
                  </button>
                </div>

              </div>
            )}

            {/* Error indicators inside bento box */}
            {apiError && step === "socraticCode" && (
              <p className="text-xs text-red-500 font-bold mt-2 font-mono text-center">
                ⚠️ Connection Warning: Please ensure API key details are validated.
              </p>
            )}

          </div>

          {/* PLOT TWIST COCH TEACHING REFERENCE INFO CARD */}
          <StoryHelperGuide />

        </section>

        {/* ================= RIGHT GRID COLUMN (STUDENT LIBRARY SHOWCASE) - 4 cols ================= */}
        <section id="student-sidebar-showcase" className="lg:col-span-4 space-y-6">
          
          {/* Bento Block: Quick Stats */}
          <div id="stats-dashboard" className="bg-[#FAF9F6] border-2 border-[#1A1A1A] rounded-[2rem] p-6 shadow-[8px_8px_0px_0px_rgba(26,26,26,1)] space-y-3">
            <span className="text-xs font-bold tracking-widest text-[#5A5A40] uppercase block">
              Architect Stats Card
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white border border-[#1A1A1A] rounded-xl p-3 text-center">
                <span className="text-2xl block">📚</span>
                <span className="font-extrabold text-lg text-[#1A1A1A]">{savedLibrary.length}</span>
                <span className="text-[10px] text-gray-500 font-bold block uppercase">Stories Built</span>
              </div>
              <div className="bg-[#E9F0E6] border border-[#1A1A1A] rounded-xl p-3 text-center">
                <span className="text-2xl block">🌟</span>
                <span className="font-extrabold text-[#1A1A1A] text-lg">{savedLibrary.filter(s => s.isActuallyTwisty).length}</span>
                <span className="text-[10px] text-emerald-800 font-bold block uppercase">Twisty Certified</span>
              </div>
            </div>
          </div>

          {/* Bento Box: Your Twisty Library Showcase */}
          <div id="school-showcase-pouch" className="bg-white border-2 border-[#1A1A1A] rounded-[2rem] p-6 shadow-[8px_8px_0px_0px_rgba(26,26,26,1)]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-sans font-black text-sm uppercase text-[#1A1A1A] flex items-center gap-1.5 tracking-tight">
                <BookMarked className="w-4 h-4 text-[#5A5A40]" />
                Your Twisty Tales Pouch
              </h3>
              <span className="text-xs font-mono font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                {savedLibrary.length} saved
              </span>
            </div>

            {savedLibrary.length === 0 ? (
              <div className="text-center py-8 px-4 border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
                <span className="text-3xl block mb-2">🦖</span>
                <p className="font-sans font-medium text-xs text-gray-400">
                  Your story pouch is empty right now! 
                </p>
                <p className="text-[10px] text-gray-400 italic mt-0.5">
                  Complete your first Socratic challenge to pack a certified twist story!
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                {savedLibrary.map((story) => (
                  <div 
                    key={story.id} 
                    className="p-4 rounded-xl border border-[#1A1A1A] bg-[#FAF9F6] relative group hover:shadow-[3px_3px_0px_0px_rgba(26,26,26,1)] transition-all flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs font-sans text-indigo-950 truncate max-w-[150px]">
                        {story.title}
                      </span>
                      <div className="flex gap-1.5 items-center">
                        <span className="text-[9px] bg-indigo-50 border border-indigo-200 text-indigo-700 px-1.5 py-0.5 rounded font-mono">
                          ⭐ Level {story.studentTwistyRating}/5
                        </span>
                        
                        {/* Delete action button */}
                        <button
                          onClick={() => handleDeleteStory(story.id)}
                          title="Delete story"
                          className="text-gray-450 hover:text-red-500 p-1 rounded-sm hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] text-gray-600 line-clamp-3 italic leading-relaxed">
                      "{story.originalStory}"... <strong>[TWIST]</strong> "{story.studentTwistInput}"
                    </p>

                    <div className="pt-2 border-t border-dashed border-gray-200 flex justify-between items-center bg-white/50 p-1.5 rounded-lg text-[10px]">
                      <span className="text-indigo-900 font-semibold truncate max-w-[160px]">
                        💭 Self test: {story.isTwistyEnoughConfirmed ? "Twisty Enough!" : "Needs more punch"}
                      </span>
                      <button
                        onClick={() => handleCopyStory(story.finalStorySummary || `${story.originalStory} Let's add a twist: ${story.studentTwistInput}`)}
                        className="text-indigo-600 font-black hover:underline cursor-pointer flex items-center gap-0.5"
                      >
                        Copy Tale
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bento Banner: Anti-Cognitive Offloading Rule Sticker */}
          <div id="cognitive-warning-sticker" className="bg-[#FF6321] text-white border-2 border-[#1A1A1A] rounded-[2rem] p-6 shadow-[8px_8px_0px_0px_rgba(26,26,26,1)] relative overflow-hidden flex flex-col justify-between">
            <span className="absolute -right-6 -bottom-6 text-7xl opacity-15 rotate-12">🧠</span>
            <div className="space-y-2">
              <span className="text-[10px] font-black tracking-widest text-[#FDF4E3] uppercase block font-mono">
                The Architect Agreement
              </span>
              <h4 className="text-lg font-serif font-bold leading-snug">
                The No-Cheat Classroom
              </h4>
              <p className="text-xs text-[#FFF0E6] leading-relaxed font-normal">
                An algorithm can write simple templates, but only a human writer possesses true surprise imagination! To help students make critical decisions, copying blank cards verbatim turns off XP eligibility.
              </p>
            </div>
          </div>

        </section>

      </main>

      {/* FOOTER FOOTNOTES */}
      <footer id="app-footer" className="mt-12 pt-6 border-t border-[#1A1A1A]/10 text-center space-y-2">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
          The Twist Architect • Chapter 03 • The unexpected turn
        </p>
        <p className="text-[11px] text-gray-400 font-normal">
          Designed with a lovely neobrutalist Bento Grid structure. Supported by Twist-O-Bot Socratic Learning Engine.
        </p>
      </footer>
    </div>
  );
}
