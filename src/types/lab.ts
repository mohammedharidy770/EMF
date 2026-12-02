export type SectionId =
  | 'home'
  | 'faraday-exp'
  | 'faraday-law'
  | 'lenz-law'
  | 'eddy-currents'
  | 'laws'
  | 'problems'
  | 'quiz';

export interface LabProgress {
  completedLabs: SectionId[];
  faradayObservedStates: {
    approach: boolean;
    retreat: boolean;
    stop: boolean;
  };
  lenzObservedStates: {
    northApproach: boolean;
    northRetreat: boolean;
    flippedPole: boolean;
  };
  eddyObservedStates: {
    solidCore: boolean;
    laminatedCore: boolean;
    furnace: boolean;
  };
  solvedProblemIds: string[];
  quizScores: Record<number, { score: number; total: number }>;
}

export interface LawItem {
  id: string;
  number: string;
  title: string;
  formula: string;
  symbols: { symbol: string; meaning: string; unit: string }[];
  whenToUse: string;
  example: {
    statement: string;
    solution: string;
  };
  commonMistake: string;
}

export interface PhysicsProblem {
  id: string;
  category:
    | 'تغير كثافة الفيض'
    | 'تغير مساحة الملف'
    | 'تغير الزاوية'
    | 'دوران نصف دورة'
    | 'دوران دورة كاملة'
    | 'حساب EMF'
    | 'تأثير عدد اللفات'
    | 'تأثير زمن التغير';
  difficulty: 'أساسي' | 'متوسط' | 'متقدم';
  title: string;
  statement: string;
  choices: string[];
  correctChoiceIndex: number;
  hint: string;
  givens: string[];
  required: string;
  formula: string;
  substitution: string;
  steps: string[];
  finalAnswer: string;
  interpretation: string;
}

export type QuizQuestionType =
  | 'mcq'
  | 'true-false'
  | 'complete'
  | 'calculation'
  | 'direction'
  | 'interpretation';

export interface QuizQuestion {
  id: string;
  level: 1 | 2 | 3 | 4;
  type: QuizQuestionType;
  typeLabel: string;
  topic: string;
  relatedSection: SectionId;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}
