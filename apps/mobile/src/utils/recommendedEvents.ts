// Recommended events for improving specific wellness categories
// These are high-impact activities based on wellness research

export interface RecommendedEvent {
  id: string;
  title: string;
  description: string;
  impactScore: number; // 1-10 scale
  timeRequired: string;
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  icon: string;
  benefits: string[];
}

export const RECOMMENDED_EVENTS = {
  energy: [
    {
      id: 'energy_1',
      title: '10-Minute Power Walk',
      description: 'Take a brisk walk outside or around your building to boost circulation and alertness',
      impactScore: 8,
      timeRequired: '10-15 minutes',
      difficulty: 'easy' as const,
      category: 'energy',
      icon: '🚶‍♀️',
      benefits: ['Increases blood flow', 'Boosts natural energy', 'Improves mood']
    },
    {
      id: 'energy_2',
      title: 'Power Nap',
      description: 'Take a 10-20 minute nap to recharge your batteries without grogginess',
      impactScore: 9,
      timeRequired: '10-20 minutes',
      difficulty: 'easy' as const,
      category: 'energy',
      icon: '😴',
      benefits: ['Restores alertness', 'Improves cognitive function', 'Reduces fatigue']
    },
    {
      id: 'energy_3',
      title: 'Energizing Snack',
      description: 'Have a healthy snack with protein and complex carbs (nuts, fruit, yogurt)',
      impactScore: 7,
      timeRequired: '5 minutes',
      difficulty: 'easy' as const,
      category: 'energy',
      icon: '🥜',
      benefits: ['Stabilizes blood sugar', 'Provides sustained energy', 'Improves focus']
    },
    {
      id: 'energy_4',
      title: 'Cold Shower/Face Splash',
      description: 'Splash cold water on your face or take a quick cold shower',
      impactScore: 8,
      timeRequired: '2-5 minutes',
      difficulty: 'medium' as const,
      category: 'energy',
      icon: '🚿',
      benefits: ['Instant alertness boost', 'Improves circulation', 'Releases endorphins']
    },
    {
      id: 'energy_5',
      title: 'Deep Breathing Exercise',
      description: 'Practice 4-7-8 breathing or box breathing to increase oxygen flow',
      impactScore: 7,
      timeRequired: '5-10 minutes',
      difficulty: 'easy' as const,
      category: 'energy',
      icon: '🫁',
      benefits: ['Increases oxygen', 'Reduces stress', 'Improves alertness']
    }
  ],

  mood: [
    {
      id: 'mood_1',
      title: 'Gratitude Practice',
      description: 'Write down 3 things you\'re grateful for right now',
      impactScore: 9,
      timeRequired: '5 minutes',
      difficulty: 'easy' as const,
      category: 'mood',
      icon: '🙏',
      benefits: ['Shifts perspective', 'Increases positive emotions', 'Reduces stress']
    },
    {
      id: 'mood_2',
      title: 'Listen to Uplifting Music',
      description: 'Play 2-3 of your favorite upbeat or calming songs',
      impactScore: 8,
      timeRequired: '10-15 minutes',
      difficulty: 'easy' as const,
      category: 'mood',
      icon: '🎵',
      benefits: ['Releases dopamine', 'Improves emotional state', 'Reduces anxiety']
    },
    {
      id: 'mood_3',
      title: 'Quick Social Connection',
      description: 'Send a text, make a call, or have a brief chat with someone you care about',
      impactScore: 9,
      timeRequired: '5-15 minutes',
      difficulty: 'easy' as const,
      category: 'mood',
      icon: '📱',
      benefits: ['Increases connection', 'Boosts oxytocin', 'Improves mood']
    },
    {
      id: 'mood_4',
      title: 'Watch Something Funny',
      description: 'Watch a funny video, meme compilation, or comedy clip',
      impactScore: 7,
      timeRequired: '5-10 minutes',
      difficulty: 'easy' as const,
      category: 'mood',
      icon: '😄',
      benefits: ['Releases endorphins', 'Reduces stress hormones', 'Instant mood lift']
    },
    {
      id: 'mood_5',
      title: 'Mindfulness Moment',
      description: 'Take 5 minutes to notice your surroundings with all your senses',
      impactScore: 8,
      timeRequired: '5-10 minutes',
      difficulty: 'medium' as const,
      category: 'mood',
      icon: '🧘‍♀️',
      benefits: ['Reduces anxiety', 'Increases present-moment awareness', 'Calms mind']
    }
  ],

  focus: [
    {
      id: 'focus_1',
      title: 'Clear Your Workspace',
      description: 'Spend a few minutes organizing and decluttering your immediate area',
      impactScore: 8,
      timeRequired: '5-10 minutes',
      difficulty: 'easy' as const,
      category: 'focus',
      icon: '🧹',
      benefits: ['Reduces visual distractions', 'Creates mental clarity', 'Improves concentration']
    },
    {
      id: 'focus_2',
      title: 'Turn Off Notifications',
      description: 'Disable non-essential notifications for the next hour',
      impactScore: 9,
      timeRequired: '2 minutes',
      difficulty: 'easy' as const,
      category: 'focus',
      icon: '📵',
      benefits: ['Eliminates interruptions', 'Improves deep work', 'Reduces cognitive load']
    },
    {
      id: 'focus_3',
      title: 'Brain Dump',
      description: 'Write down all the thoughts/tasks swirling in your mind',
      impactScore: 8,
      timeRequired: '10-15 minutes',
      difficulty: 'easy' as const,
      category: 'focus',
      icon: '🧠',
      benefits: ['Clears mental clutter', 'Reduces anxiety', 'Improves focus']
    },
    {
      id: 'focus_4',
      title: 'Single-Task Focus',
      description: 'Choose one task and work on it for 25 minutes (Pomodoro technique)',
      impactScore: 9,
      timeRequired: '25 minutes',
      difficulty: 'medium' as const,
      category: 'focus',
      icon: '🍅',
      benefits: ['Improves concentration', 'Increases productivity', 'Builds focus stamina']
    },
    {
      id: 'focus_5',
      title: 'Change Your Environment',
      description: 'Move to a different location or rearrange your current space',
      impactScore: 7,
      timeRequired: '5-10 minutes',
      difficulty: 'easy' as const,
      category: 'focus',
      icon: '🪑',
      benefits: ['Refreshes perspective', 'Reduces habituation', 'Stimulates creativity']
    }
  ],

  connection: [
    {
      id: 'connection_1',
      title: 'Reach Out to Someone',
      description: 'Call, text, or message someone you haven\'t talked to in a while',
      impactScore: 9,
      timeRequired: '10-20 minutes',
      difficulty: 'medium' as const,
      category: 'connection',
      icon: '📞',
      benefits: ['Strengthens relationships', 'Increases support network', 'Boosts mood']
    },
    {
      id: 'connection_2',
      title: 'Join a Social Activity',
      description: 'Attend a meetup, join a group, or participate in a community event',
      impactScore: 9,
      timeRequired: '1-3 hours',
      difficulty: 'hard' as const,
      category: 'connection',
      icon: '👥',
      benefits: ['Expands social circle', 'Creates new connections', 'Reduces isolation']
    },
    {
      id: 'connection_3',
      title: 'Express Appreciation',
      description: 'Send a thank you message or compliment to someone who helped you',
      impactScore: 8,
      timeRequired: '5 minutes',
      difficulty: 'easy' as const,
      category: 'connection',
      icon: '💌',
      benefits: ['Strengthens bonds', 'Increases positive emotions', 'Builds goodwill']
    },
    {
      id: 'connection_4',
      title: 'Active Listening Practice',
      description: 'Have a conversation where you focus completely on the other person',
      impactScore: 8,
      timeRequired: '15-30 minutes',
      difficulty: 'medium' as const,
      category: 'connection',
      icon: '👂',
      benefits: ['Deepens relationships', 'Improves empathy', 'Builds trust']
    },
    {
      id: 'connection_5',
      title: 'Share Something Personal',
      description: 'Open up to someone about something meaningful to you',
      impactScore: 9,
      timeRequired: '20-45 minutes',
      difficulty: 'hard' as const,
      category: 'connection',
      icon: '💭',
      benefits: ['Increases intimacy', 'Builds vulnerability', 'Strengthens bonds']
    }
  ],

  balance: [
    {
      id: 'balance_1',
      title: 'Set One Clear Boundary',
      description: 'Define one limit for today (work hours, social media, commitments)',
      impactScore: 9,
      timeRequired: '10 minutes',
      difficulty: 'medium' as const,
      category: 'balance',
      icon: '🚧',
      benefits: ['Protects energy', 'Reduces overwhelm', 'Improves self-care']
    },
    {
      id: 'balance_2',
      title: 'Priority Reset',
      description: 'List your top 3 priorities for today and focus only on those',
      impactScore: 8,
      timeRequired: '10 minutes',
      difficulty: 'easy' as const,
      category: 'balance',
      icon: '📋',
      benefits: ['Clarifies focus', 'Reduces stress', 'Increases effectiveness']
    },
    {
      id: 'balance_3',
      title: 'Take a Real Break',
      description: 'Step away from work/screens for 15-30 minutes and do something enjoyable',
      impactScore: 8,
      timeRequired: '15-30 minutes',
      difficulty: 'medium' as const,
      category: 'balance',
      icon: '⏸️',
      benefits: ['Prevents burnout', 'Restores energy', 'Improves perspective']
    },
    {
      id: 'balance_4',
      title: 'Say No to One Thing',
      description: 'Decline one request or commitment that doesn\'t align with your priorities',
      impactScore: 9,
      timeRequired: '5 minutes',
      difficulty: 'hard' as const,
      category: 'balance',
      icon: '❌',
      benefits: ['Protects time', 'Reduces overcommitment', 'Honors priorities']
    },
    {
      id: 'balance_5',
      title: 'Evening Wind-Down Routine',
      description: 'Create a 30-minute transition from work/day mode to rest mode',
      impactScore: 8,
      timeRequired: '30 minutes',
      difficulty: 'easy' as const,
      category: 'balance',
      icon: '🌙',
      benefits: ['Improves sleep', 'Reduces stress', 'Creates work-life separation']
    }
  ]
};

export function getRecommendedEventsForCategory(category: string): RecommendedEvent[] {
  const events = RECOMMENDED_EVENTS[category as keyof typeof RECOMMENDED_EVENTS] || [];
  // Sort by impact score (highest first)
  return events.sort((a, b) => b.impactScore - a.impactScore);
}

export function getDifficultyColor(difficulty: 'easy' | 'medium' | 'hard'): string {
  switch (difficulty) {
    case 'easy': return '#16a34a'; // Green
    case 'medium': return '#eab308'; // Yellow
    case 'hard': return '#dc2626'; // Red
    default: return '#64748b';
  }
}

export function getImpactColor(score: number): string {
  if (score >= 9) return '#16a34a'; // Green
  if (score >= 7) return '#65a30d'; // Light green
  if (score >= 5) return '#eab308'; // Yellow
  return '#f97316'; // Orange
}