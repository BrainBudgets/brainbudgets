// Clinical Assessment Types for PAQ-9 and GAD-7

export interface PAQ9Assessment {
  id: string;
  userId: string;
  timestamp: Date;
  responses: {
    q1: number; // Little interest or pleasure in doing things
    q2: number; // Feeling down, depressed, or hopeless
    q3: number; // Trouble falling or staying asleep, or sleeping too much
    q4: number; // Feeling tired or having little energy
    q5: number; // Poor appetite or overeating
    q6: number; // Feeling bad about yourself or that you are a failure
    q7: number; // Trouble concentrating on things
    q8: number; // Moving or speaking slowly or being fidgety
    q9: number; // Thoughts that you would be better off dead
  };
  totalScore: number;
  severity: 'none' | 'mild' | 'moderate' | 'moderately-severe' | 'severe';
}

export interface GAD7Assessment {
  id: string;
  userId: string;
  timestamp: Date;
  responses: {
    q1: number; // Feeling nervous, anxious, or on edge
    q2: number; // Not being able to stop or control worrying
    q3: number; // Worrying too much about different things
    q4: number; // Trouble relaxing
    q5: number; // Being so restless that it is hard to sit still
    q6: number; // Becoming easily annoyed or irritable
    q7: number; // Feeling afraid, as if something awful might happen
  };
  totalScore: number;
  severity: 'none' | 'mild' | 'moderate' | 'severe';
}

export interface ClinicalAssessmentSummary {
  userId: string;
  latestPAQ9?: PAQ9Assessment;
  latestGAD7?: GAD7Assessment;
  assessmentHistory: {
    paq9: PAQ9Assessment[];
    gad7: GAD7Assessment[];
  };
  riskLevel: 'low' | 'moderate' | 'high';
  recommendations: string[];
}

// Assessment Questions
export const PAQ9_QUESTIONS = [
  "Little interest or pleasure in doing things",
  "Feeling down, depressed, or hopeless",
  "Trouble falling or staying asleep, or sleeping too much",
  "Feeling tired or having little energy",
  "Poor appetite or overeating",
  "Feeling bad about yourself — or that you are a failure or have let yourself or your family down",
  "Trouble concentrating on things, such as reading the newspaper or watching television",
  "Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual",
  "Thoughts that you would be better off dead, or of hurting yourself in some way"
];

export const GAD7_QUESTIONS = [
  "Feeling nervous, anxious, or on edge",
  "Not being able to stop or control worrying",
  "Worrying too much about different things",
  "Trouble relaxing",
  "Being so restless that it is hard to sit still",
  "Becoming easily annoyed or irritable",
  "Feeling afraid, as if something awful might happen"
];

// Scoring functions
export const calculatePAQ9Score = (responses: PAQ9Assessment['responses']): { total: number; severity: PAQ9Assessment['severity'] } => {
  const total = Object.values(responses).reduce((sum, score) => sum + score, 0);
  
  let severity: PAQ9Assessment['severity'];
  if (total <= 4) severity = 'none';
  else if (total <= 9) severity = 'mild';
  else if (total <= 14) severity = 'moderate';
  else if (total <= 19) severity = 'moderately-severe';
  else severity = 'severe';
  
  return { total, severity };
};

export const calculateGAD7Score = (responses: GAD7Assessment['responses']): { total: number; severity: GAD7Assessment['severity'] } => {
  const total = Object.values(responses).reduce((sum, score) => sum + score, 0);
  
  let severity: GAD7Assessment['severity'];
  if (total <= 4) severity = 'none';
  else if (total <= 9) severity = 'mild';
  else if (total <= 14) severity = 'moderate';
  else severity = 'severe';
  
  return { total, severity };
};