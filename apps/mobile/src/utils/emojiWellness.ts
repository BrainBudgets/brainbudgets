// Emoji-Based Wellness Interface System
// Transforms abstract percentages into intuitive emotional status indicators

export interface EmojiWellnessStatus {
  emoji: string;
  label: string;
  description: string;
  color: string;
  range: [number, number];
}

export interface WellnessMomentum {
  direction: 'up' | 'down' | 'stable';
  speed: 'slow' | 'moderate' | 'fast';
  emoji: string;
  description: string;
}

export interface EmojiWellnessState {
  energy: EmojiWellnessStatus;
  mood: EmojiWellnessStatus;
  focus: EmojiWellnessStatus;
  connection: EmojiWellnessStatus;
  balance: EmojiWellnessStatus;
  overall: {
    score: number;
    emoji: string;
    message: string;
    color: string;
  };
  momentum: {
    energy: WellnessMomentum;
    mood: WellnessMomentum;
    focus: WellnessMomentum;
    connection: WellnessMomentum;
    balance: WellnessMomentum;
  };
}

// Energy Category 🔥 - Weather-inspired metaphors
export const ENERGY_LEVELS: EmojiWellnessStatus[] = [
  {
    emoji: '🔥',
    label: 'Blazing',
    description: 'Abundant energy, ready for anything',
    color: '#16a34a',
    range: [75, 100]
  },
  {
    emoji: '⚡',
    label: 'Charged',
    description: 'High energy, feeling great',
    color: '#65a30d',
    range: [60, 74]
  },
  {
    emoji: '💡',
    label: 'Bright',
    description: 'Good energy, productive mood',
    color: '#eab308',
    range: [45, 59]
  },
  {
    emoji: '🔋',
    label: 'Steady',
    description: 'Moderate energy, getting by',
    color: '#f97316',
    range: [30, 44]
  },
  {
    emoji: '📴',
    label: 'Drained',
    description: 'Low energy, need recharging',
    color: '#dc2626',
    range: [15, 29]
  },
  {
    emoji: '🆘',
    label: 'Depleted',
    description: 'Crisis level, urgent attention needed',
    color: '#991b1b',
    range: [0, 14]
  }
];

// Mood Category ☀️ - Weather system metaphors
export const MOOD_LEVELS: EmojiWellnessStatus[] = [
  {
    emoji: '☀️',
    label: 'Radiant',
    description: 'Joy, optimism, everything feels possible',
    color: '#16a34a',
    range: [75, 100]
  },
  {
    emoji: '🌤️',
    label: 'Sunny',
    description: 'Happy, content, positive outlook',
    color: '#65a30d',
    range: [60, 74]
  },
  {
    emoji: '⛅',
    label: 'Partly',
    description: 'Mixed feelings, generally okay',
    color: '#eab308',
    range: [45, 59]
  },
  {
    emoji: '🌥️',
    label: 'Cloudy',
    description: 'Subdued, a bit down',
    color: '#f97316',
    range: [30, 44]
  },
  {
    emoji: '🌧️',
    label: 'Stormy',
    description: 'Difficult emotions, struggling',
    color: '#dc2626',
    range: [15, 29]
  },
  {
    emoji: '🆘',
    label: 'Crisis',
    description: 'Severe distress, need support',
    color: '#991b1b',
    range: [0, 14]
  }
];

// Focus Category 👁️ - Vision clarity metaphors
export const FOCUS_LEVELS: EmojiWellnessStatus[] = [
  {
    emoji: '🎯',
    label: 'Laser',
    description: 'Complete concentration, in the zone',
    color: '#16a34a',
    range: [75, 100]
  },
  {
    emoji: '👁️',
    label: 'Sharp',
    description: 'Clear thinking, good concentration',
    color: '#65a30d',
    range: [60, 74]
  },
  {
    emoji: '👀',
    label: 'Alert',
    description: 'Reasonably focused, some distractions',
    color: '#eab308',
    range: [45, 59]
  },
  {
    emoji: '😐',
    label: 'Scattered',
    description: 'Mild difficulty concentrating',
    color: '#f97316',
    range: [30, 44]
  },
  {
    emoji: '😵‍💫',
    label: 'Fuzzy',
    description: 'Hard to focus, mind wandering',
    color: '#dc2626',
    range: [15, 29]
  },
  {
    emoji: '🆘',
    label: 'Lost',
    description: 'Cannot concentrate, need help',
    color: '#991b1b',
    range: [0, 14]
  }
];

// Connection Category 🤝 - Social bond metaphors
export const CONNECTION_LEVELS: EmojiWellnessStatus[] = [
  {
    emoji: '🤗',
    label: 'Embraced',
    description: 'Deeply connected, feeling loved',
    color: '#16a34a',
    range: [75, 100]
  },
  {
    emoji: '🤝',
    label: 'Bonded',
    description: 'Strong relationships, supported',
    color: '#65a30d',
    range: [60, 74]
  },
  {
    emoji: '👋',
    label: 'Social',
    description: 'Good connections, engaging well',
    color: '#eab308',
    range: [45, 59]
  },
  {
    emoji: '🙂',
    label: 'Friendly',
    description: 'Some connection, could be stronger',
    color: '#f97316',
    range: [30, 44]
  },
  {
    emoji: '😔',
    label: 'Distant',
    description: 'Feeling disconnected, lonely',
    color: '#dc2626',
    range: [15, 29]
  },
  {
    emoji: '🆘',
    label: 'Isolated',
    description: 'Severe disconnection, need support',
    color: '#991b1b',
    range: [0, 14]
  }
];

// Balance Category ⚖️ - Harmony metaphors
export const BALANCE_LEVELS: EmojiWellnessStatus[] = [
  {
    emoji: '🧘‍♀️',
    label: 'Harmonious',
    description: 'Perfect life balance, all areas aligned',
    color: '#16a34a',
    range: [75, 100]
  },
  {
    emoji: '⚖️',
    label: 'Balanced',
    description: 'Good balance, managing well',
    color: '#65a30d',
    range: [60, 74]
  },
  {
    emoji: '🎪',
    label: 'Juggling',
    description: 'Managing multiple areas, some stress',
    color: '#eab308',
    range: [45, 59]
  },
  {
    emoji: '🌀',
    label: 'Spinning',
    description: 'Feeling pulled in different directions',
    color: '#f97316',
    range: [30, 44]
  },
  {
    emoji: '🌪️',
    label: 'Chaotic',
    description: 'Life feels out of control',
    color: '#dc2626',
    range: [15, 29]
  },
  {
    emoji: '🆘',
    label: 'Crisis',
    description: 'Complete overwhelm, need help',
    color: '#991b1b',
    range: [0, 14]
  }
];

// Momentum indicators
export const MOMENTUM_EMOJIS = {
  up: {
    slow: { emoji: '📈', description: 'Slowly improving' },
    moderate: { emoji: '⬆️', description: 'Steadily rising' },
    fast: { emoji: '🚀', description: 'Rapidly improving' }
  },
  down: {
    slow: { emoji: '📉', description: 'Slightly declining' },
    moderate: { emoji: '⬇️', description: 'Steadily dropping' },
    fast: { emoji: '⚠️', description: 'Rapidly declining' }
  },
  stable: {
    slow: { emoji: '➡️', description: 'Staying steady' },
    moderate: { emoji: '〰️', description: 'Minor fluctuations' },
    fast: { emoji: '🎯', description: 'Very stable' }
  }
};

export function getWellnessEmojiStatus(score: number, category: 'energy' | 'mood' | 'focus' | 'connection' | 'balance'): EmojiWellnessStatus {
  const levels = {
    energy: ENERGY_LEVELS,
    mood: MOOD_LEVELS,
    focus: FOCUS_LEVELS,
    connection: CONNECTION_LEVELS,
    balance: BALANCE_LEVELS
  };

  const categoryLevels = levels[category];
  const status = categoryLevels.find(level => score >= level.range[0] && score <= level.range[1]);
  
  return status || categoryLevels[categoryLevels.length - 1]; // Fallback to lowest level
}

export function calculateWellnessMomentum(
  current: number,
  previous: number,
  timeHours: number = 24
): WellnessMomentum {
  const change = current - previous;
  const absChange = Math.abs(change);
  
  // Determine direction
  let direction: 'up' | 'down' | 'stable';
  if (absChange < 3) {
    direction = 'stable';
  } else {
    direction = change > 0 ? 'up' : 'down';
  }
  
  // Determine speed based on change magnitude and time
  let speed: 'slow' | 'moderate' | 'fast';
  const changeRate = absChange / timeHours;
  
  if (changeRate < 0.2) {
    speed = 'slow';
  } else if (changeRate < 0.5) {
    speed = 'moderate';
  } else {
    speed = 'fast';
  }
  
  const momentum = MOMENTUM_EMOJIS[direction][speed];
  
  return {
    direction,
    speed,
    emoji: momentum.emoji,
    description: momentum.description
  };
}

export function calculateOverallWellness(wellnessState: {
  energy: number;
  mood: number;
  focus: number;
  connection: number;
  balance: number;
}): { score: number; emoji: string; message: string; color: string } {
  const { energy, mood, focus, connection, balance } = wellnessState;
  
  // Weighted average - mood and energy are slightly more important
  const score = (
    energy * 0.25 +
    mood * 0.25 +
    focus * 0.2 +
    connection * 0.15 +
    balance * 0.15
  );
  
  // Overall status messaging
  if (score >= 75) {
    return {
      score,
      emoji: '🌟',
      message: "You're thriving! Keep up the excellent work.",
      color: '#ffd700'
    };
  } else if (score >= 60) {
    return {
      score,
      emoji: '✨',
      message: "You're doing well with room for growth.",
      color: '#32cd32'
    };
  } else if (score >= 45) {
    return {
      score,
      emoji: '💪',
      message: "Some areas need attention to improve your wellbeing.",
      color: '#ffa500'
    };
  } else if (score >= 30) {
    return {
      score,
      emoji: '😞',
      message: "Several areas need immediate focus for better wellness.",
      color: '#ff6347'
    };
  } else {
    return {
      score,
      emoji: '🆘',
      message: "Your wellness needs urgent attention. Consider reaching out for support.",
      color: '#dc143c'
    };
  }
}

export function getEmojiWellnessState(
  wellnessState: {
    energy: number;
    mood: number;
    focus: number;
    connection: number;
    balance: number;
  },
  previousState?: {
    energy: number;
    mood: number;
    focus: number;
    connection: number;
    balance: number;
  }
): EmojiWellnessState {
  const current = {
    energy: getWellnessEmojiStatus(wellnessState.energy, 'energy'),
    mood: getWellnessEmojiStatus(wellnessState.mood, 'mood'),
    focus: getWellnessEmojiStatus(wellnessState.focus, 'focus'),
    connection: getWellnessEmojiStatus(wellnessState.connection, 'connection'),
    balance: getWellnessEmojiStatus(wellnessState.balance, 'balance')
  };

  const overall = calculateOverallWellness(wellnessState);

  // Calculate momentum if previous state is available
  const momentum = previousState ? {
    energy: calculateWellnessMomentum(wellnessState.energy, previousState.energy),
    mood: calculateWellnessMomentum(wellnessState.mood, previousState.mood),
    focus: calculateWellnessMomentum(wellnessState.focus, previousState.focus),
    connection: calculateWellnessMomentum(wellnessState.connection, previousState.connection),
    balance: calculateWellnessMomentum(wellnessState.balance, previousState.balance)
  } : {
    energy: { direction: 'stable' as const, speed: 'slow' as const, emoji: '➡️', description: 'Staying steady' },
    mood: { direction: 'stable' as const, speed: 'slow' as const, emoji: '➡️', description: 'Staying steady' },
    focus: { direction: 'stable' as const, speed: 'slow' as const, emoji: '➡️', description: 'Staying steady' },
    connection: { direction: 'stable' as const, speed: 'slow' as const, emoji: '➡️', description: 'Staying steady' },
    balance: { direction: 'stable' as const, speed: 'slow' as const, emoji: '➡️', description: 'Staying steady' }
  };

  return {
    ...current,
    overall,
    momentum
  };
}