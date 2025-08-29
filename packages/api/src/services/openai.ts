import { OpenAI } from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface EventAnalysis {
  // Original 5-dimension wellness impact (for compatibility)
  wellnessImpact: {
    energy: number;
    mood: number;
    focus: number;
    connection: number;
    balance: number;
  };
  
  // Overall impact score for micro-assessment triggers
  overallImpact: number;
  
  // Risk factors for crisis detection
  riskFactors?: {
    stress: number;
    isolation: number;
    negativity: number;
  };
  
  // Activity type for new activity detection
  activityType?: string;
  
  // Enhanced 17-variable analysis system
  detailedAnalysis: {
    // Intensity Components (0-10 scale)
    intensityComponents: {
      physical: number;     // Metabolic/bodily demand
      cognitive: number;    // Mental effort/complexity  
      emotional: number;    // Emotional activation level
      social: number;       // Interpersonal complexity
      temporal: number;     // Inherent time pressure
    };
    
    // Activity Classification
    primaryType: 'restorative' | 'depleting' | 'building' | 'maintaining';
    energyPattern: 'immediate_drain' | 'delayed_recovery' | 'energizing' | 'neutral';
    
    // Context Variables
    duration: 'brief' | 'moderate' | 'extended' | 'marathon';
    environment: 'indoor' | 'outdoor' | 'digital' | 'mixed';
    autonomy: number;     // 0-10 scale of personal control
    novelty: number;      // 0-10 scale of newness/familiarity
    
    // Relationship Dynamics
    groupSize: 'solo' | 'pair' | 'small_group' | 'large_group';
    relationshipType: 'family' | 'friends' | 'colleagues' | 'strangers' | 'mixed' | 'none';
    
    // Achievement & Growth
    skillAlignment: number;  // 0-10 how well matched to current abilities
    growthPotential: number; // 0-10 opportunity for development
  };
  
  category: string;
  suggestedTags: string[];
  insights: string[];
  confidence: number;
}

export async function analyzeEvent(description: string, userContext?: any): Promise<EventAnalysis> {
  try {
    const prompt = `
You are a PhD-level wellness intelligence expert. Analyze this wellness event with sophisticated multi-dimensional analysis:

Event: "${description}"

Please analyze this event and return a JSON response with the following structure:
{
  "wellnessImpact": {
    "energy": <score from -10 to 10>,
    "mood": <score from -10 to 10>,
    "focus": <score from -10 to 10>,
    "connection": <score from -10 to 10>,
    "balance": <score from -10 to 10>
  },
  "overallImpact": <average wellness impact from -10 to 10>,
  "riskFactors": {
    "stress": <0-10 stress level detected>,
    "isolation": <0-10 social isolation level>,
    "negativity": <0-10 negative thinking patterns>
  },
  "activityType": "<specific activity type: exercise, work, social, relaxation, etc>",
  "detailedAnalysis": {
    "intensityComponents": {
      "physical": <0-10 metabolic/bodily demand>,
      "cognitive": <0-10 mental effort/complexity>,
      "emotional": <0-10 emotional activation level>,
      "social": <0-10 interpersonal complexity>,
      "temporal": <0-10 inherent time pressure>
    },
    "primaryType": "<'restorative' | 'depleting' | 'building' | 'maintaining'>",
    "energyPattern": "<'immediate_drain' | 'delayed_recovery' | 'energizing' | 'neutral'>",
    "duration": "<'brief' | 'moderate' | 'extended' | 'marathon'>",
    "environment": "<'indoor' | 'outdoor' | 'digital' | 'mixed'>",
    "autonomy": <0-10 scale of personal control>,
    "novelty": <0-10 scale of newness vs familiarity>,
    "groupSize": "<'solo' | 'pair' | 'small_group' | 'large_group'>",
    "relationshipType": "<'family' | 'friends' | 'colleagues' | 'strangers' | 'mixed' | 'none'>",
    "skillAlignment": <0-10 how well matched to current abilities>,
    "growthPotential": <0-10 opportunity for development>
  },
  "category": "<sophisticated category like 'exercise', 'work', 'social', 'self-care', etc>",
  "suggestedTags": ["<array of relevant tags>"],
  "insights": ["<array of brief insights about wellness impact>"],
  "confidence": <confidence score from 0.0 to 1.0>
}

Analysis Guidelines:
- Wellness impact: -10 (very harmful) to +10 (very beneficial)
- Intensity components: Consider the actual demands of the activity
- Primary type: restorative (replenishing), depleting (draining), building (developing), maintaining (sustaining)
- Energy pattern: immediate effects vs delayed recovery patterns
- Duration: infer from activity type if not specified
- Environment: consider where activity typically occurs
- Autonomy: how much personal choice/control was involved
- Novelty: 0=routine/familiar, 10=completely new experience
- Group dynamics: infer from activity description
- Skill alignment: 0=too easy/hard, 5=perfect match, 10=challenging but achievable
- Growth potential: learning/development opportunity
- Keep insights sophisticated but actionable
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are a wellness analysis expert. Analyze events and provide structured insights about their impact on mental health and wellbeing. Always respond with valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    let analysis: EventAnalysis;
    
    try {
      analysis = JSON.parse(content) as EventAnalysis;
    } catch (parseError) {
      console.error('Failed to parse OpenAI response:', content);
      throw new Error('Invalid JSON response from OpenAI');
    }
    
    // Validate the response structure with more detailed logging
    if (!analysis.wellnessImpact || !analysis.detailedAnalysis || !analysis.category || 
        typeof analysis.confidence !== 'number' || typeof analysis.overallImpact !== 'number' ||
        !analysis.riskFactors || !analysis.activityType) {
      console.error('Invalid OpenAI response structure:', analysis);
      throw new Error('Invalid response structure from OpenAI');
    }

    // Validate detailed analysis structure
    const { detailedAnalysis } = analysis;
    if (!detailedAnalysis.intensityComponents || 
        !detailedAnalysis.primaryType || 
        !detailedAnalysis.energyPattern ||
        typeof detailedAnalysis.autonomy !== 'number' ||
        typeof detailedAnalysis.novelty !== 'number' ||
        typeof detailedAnalysis.skillAlignment !== 'number' ||
        typeof detailedAnalysis.growthPotential !== 'number') {
      console.error('Invalid detailed analysis structure:', detailedAnalysis);
      throw new Error('Invalid detailed analysis structure from OpenAI');
    }

    return analysis;
  } catch (error) {
    console.error('Error analyzing event:', error);
    
    // Return a fallback analysis
    return {
      wellnessImpact: {
        energy: 0,
        mood: 0,
        focus: 0,
        connection: 0,
        balance: 0,
      },
      overallImpact: 0,
      riskFactors: {
        stress: 0,
        isolation: 0,
        negativity: 0
      },
      activityType: 'general',
      detailedAnalysis: {
        intensityComponents: {
          physical: 5,
          cognitive: 5,
          emotional: 5,
          social: 5,
          temporal: 5,
        },
        primaryType: 'maintaining' as const,
        energyPattern: 'neutral' as const,
        duration: 'moderate' as const,
        environment: 'mixed' as const,
        autonomy: 5,
        novelty: 5,
        groupSize: 'solo' as const,
        relationshipType: 'none' as const,
        skillAlignment: 5,
        growthPotential: 5,
      },
      category: 'general',
      suggestedTags: [],
      insights: ['Analysis temporarily unavailable'],
      confidence: 0.1,
    };
  }
}