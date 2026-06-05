export interface TwistChoice {
  id: string;
  title: string;
  description: string;
  whyItsTwisty: string;
}

export interface StoryAnalysisResponse {
  encouragingFeedback: string;
  socraticQuestion: string;
  scaffoldChoices: TwistChoice[];
}

export interface TwistEvaluationResponse {
  isActuallyTwisty: boolean;
  coachFeedback: string;
  reflectionPrompt: string;
}

export interface StorySession {
  id: string;
  title: string;
  originalStory: string;
  
  // From Step 1
  encouragingFeedback?: string;
  socraticQuestion?: string;
  scaffoldChoices?: TwistChoice[];
  
  // From Step 2 Configuration / Student Selection
  studentTwistInput?: string;
  wasChoiceSelected?: boolean;
  selectedChoiceId?: string;
  selectedChoiceTitle?: string;
  
  // Struggled / Took Scaffolded Assist flag
  struggledAndTookChoices?: boolean;
  
  // From Step 3 evaluation
  isActuallyTwisty?: boolean;
  coachFeedback?: string;
  reflectionPrompt?: string;
  
  // Reflection/Self-Assessment Phase
  studentTwistyRating?: number; // 1-5 Scale Twistiness
  studentReflectiveAnswer?: string; // Child explains why it's twisty enough
  isTwistyEnoughConfirmed?: boolean; // Yes/No button reply to "Is it twisty enough?"
  
  // Final composite summary
  finalStorySummary?: string; // The original story + the surprise twist
  createdAt: number;
}
