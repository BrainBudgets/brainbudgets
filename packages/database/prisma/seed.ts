import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding comprehensive micro-assessment questions...');

  // =============================================================================
  // CRISIS SCREENING QUESTIONS (Priority 1 - Immediate)
  // =============================================================================
  
  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'crisis-mood-immediate' },
    update: {},
    create: {
      id: 'crisis-mood-immediate',
      questionText: 'How are you feeling right now? This helps us understand if you need immediate support.',
      category: 'mood',
      questionType: 'crisis_screen',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Much worse' },
        { value: 2, label: 'Worse' },
        { value: 3, label: 'Same' },
        { value: 4, label: 'Better' },
        { value: 5, label: 'Much better' }
      ],
      validityWindow: 30, // 30 minutes
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'crisis-safety-check' },
    update: {},
    create: {
      id: 'crisis-safety-check',
      questionText: 'Are you in a safe place right now and feeling okay to continue?',
      category: 'mood',
      questionType: 'crisis_screen',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'No, I need help' },
        { value: 2, label: 'Not really sure' },
        { value: 3, label: 'I think so' },
        { value: 4, label: 'Yes, I\'m okay' },
        { value: 5, label: 'Yes, I\'m doing well' }
      ],
      validityWindow: 30,
      isActive: true
    }
  });

  // =============================================================================
  // ACTIVITY IMPACT QUESTIONS - EXERCISE & PHYSICAL ACTIVITY
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-exercise-mood-energy' },
    update: {},
    create: {
      id: 'activity-exercise-mood-energy',
      questionText: 'How did that exercise session affect your mood and energy?',
      category: 'energy',
      questionType: 'activity_impact',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Made me feel much worse' },
        { value: 2, label: 'Made me feel worse' },
        { value: 3, label: 'No change' },
        { value: 4, label: 'Made me feel better' },
        { value: 5, label: 'Made me feel much better' }
      ],
      activityTypes: ['exercise', 'workout', 'gym', 'run', 'running', 'walk', 'walking', 'yoga', 'pilates', 'cardio', 'strength', 'cycling', 'swimming', 'hiking'],
      validityWindow: 120, // 2 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-exercise-motivation' },
    update: {},
    create: {
      id: 'activity-exercise-motivation',
      questionText: 'How motivated do you feel to exercise again after that session?',
      category: 'energy',
      questionType: 'activity_impact',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Much less motivated' },
        { value: 2, label: 'Less motivated' },
        { value: 3, label: 'Same as before' },
        { value: 4, label: 'More motivated' },
        { value: 5, label: 'Much more motivated' }
      ],
      activityTypes: ['exercise', 'workout', 'gym', 'run', 'running', 'walk', 'walking', 'yoga', 'pilates', 'cardio', 'strength'],
      validityWindow: 180, // 3 hours
      isActive: true
    }
  });

  // =============================================================================
  // ACTIVITY IMPACT QUESTIONS - WORK & PRODUCTIVITY
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-work-stress-focus' },
    update: {},
    create: {
      id: 'activity-work-stress-focus',
      questionText: 'How did that work session impact your stress and focus levels?',
      category: 'focus',
      questionType: 'activity_impact',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Much more stressed/unfocused' },
        { value: 2, label: 'More stressed/unfocused' },
        { value: 3, label: 'No change' },
        { value: 4, label: 'More relaxed/focused' },
        { value: 5, label: 'Much more relaxed/focused' }
      ],
      activityTypes: ['work', 'meeting', 'project', 'deadline', 'presentation', 'coding', 'writing', 'planning', 'email', 'calls'],
      validityWindow: 180, // 3 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-work-accomplishment' },
    update: {},
    create: {
      id: 'activity-work-accomplishment',
      questionText: 'How accomplished do you feel after completing that work task?',
      category: 'mood',
      questionType: 'activity_impact',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Very unaccomplished' },
        { value: 2, label: 'Somewhat unaccomplished' },
        { value: 3, label: 'Neutral' },
        { value: 4, label: 'Accomplished' },
        { value: 5, label: 'Very accomplished' }
      ],
      activityTypes: ['work', 'project', 'deadline', 'presentation', 'coding', 'writing', 'planning', 'task'],
      validityWindow: 240, // 4 hours
      isActive: true
    }
  });

  // =============================================================================
  // ACTIVITY IMPACT QUESTIONS - SOCIAL INTERACTIONS
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-social-connection' },
    update: {},
    create: {
      id: 'activity-social-connection',
      questionText: 'How did that social interaction affect your sense of connection?',
      category: 'connection',
      questionType: 'activity_impact',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Much less connected' },
        { value: 2, label: 'Less connected' },
        { value: 3, label: 'No change' },
        { value: 4, label: 'More connected' },
        { value: 5, label: 'Much more connected' }
      ],
      activityTypes: ['social', 'friends', 'family', 'party', 'dinner', 'coffee', 'conversation', 'visit', 'hangout'],
      validityWindow: 240, // 4 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-social-energy' },
    update: {},
    create: {
      id: 'activity-social-energy',
      questionText: 'How did that social activity impact your energy levels?',
      category: 'energy',
      questionType: 'activity_impact',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Much more drained' },
        { value: 2, label: 'More drained' },
        { value: 3, label: 'No change' },
        { value: 4, label: 'More energized' },
        { value: 5, label: 'Much more energized' }
      ],
      activityTypes: ['social', 'friends', 'family', 'party', 'dinner', 'coffee', 'conversation', 'visit', 'hangout', 'networking'],
      validityWindow: 180, // 3 hours
      isActive: true
    }
  });

  // =============================================================================
  // ACTIVITY IMPACT QUESTIONS - SELF-CARE & RELAXATION
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-selfcare-balance' },
    update: {},
    create: {
      id: 'activity-selfcare-balance',
      questionText: 'How did that self-care activity affect your sense of balance and well-being?',
      category: 'balance',
      questionType: 'activity_impact',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Much less balanced' },
        { value: 2, label: 'Less balanced' },
        { value: 3, label: 'No change' },
        { value: 4, label: 'More balanced' },
        { value: 5, label: 'Much more balanced' }
      ],
      activityTypes: ['self-care', 'relaxation', 'meditation', 'bath', 'massage', 'spa', 'skincare', 'reading', 'music', 'art'],
      validityWindow: 180, // 3 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-relaxation-stress' },
    update: {},
    create: {
      id: 'activity-relaxation-stress',
      questionText: 'How effective was that relaxation activity in reducing your stress?',
      category: 'mood',
      questionType: 'activity_impact',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Made me more stressed' },
        { value: 2, label: 'Didn\'t help with stress' },
        { value: 3, label: 'No change' },
        { value: 4, label: 'Reduced my stress' },
        { value: 5, label: 'Significantly reduced stress' }
      ],
      activityTypes: ['relaxation', 'meditation', 'breathing', 'mindfulness', 'bath', 'massage', 'spa', 'nature', 'quiet'],
      validityWindow: 240, // 4 hours
      isActive: true
    }
  });

  // =============================================================================
  // ACTIVITY IMPACT QUESTIONS - CREATIVE & HOBBIES
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-creative-fulfillment' },
    update: {},
    create: {
      id: 'activity-creative-fulfillment',
      questionText: 'How fulfilled did that creative activity make you feel?',
      category: 'mood',
      questionType: 'activity_impact',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Very unfulfilled' },
        { value: 2, label: 'Somewhat unfulfilled' },
        { value: 3, label: 'Neutral' },
        { value: 4, label: 'Fulfilled' },
        { value: 5, label: 'Very fulfilled' }
      ],
      activityTypes: ['creative', 'art', 'music', 'writing', 'drawing', 'painting', 'photography', 'crafts', 'cooking', 'hobby'],
      validityWindow: 180, // 3 hours
      isActive: true
    }
  });

  // =============================================================================
  // GENERAL STATE QUESTIONS (Random sampling baseline)
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'general-mood-current' },
    update: {},
    create: {
      id: 'general-mood-current',
      questionText: 'How would you rate your overall mood right now?',
      category: 'mood',
      questionType: 'general_state',
      responseScale: 'none_to_extreme',
      responseOptions: [
        { value: 1, label: 'Very low' },
        { value: 2, label: 'Low' },
        { value: 3, label: 'Neutral' },
        { value: 4, label: 'Good' },
        { value: 5, label: 'Very good' }
      ],
      validityWindow: 60,
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'general-energy-current' },
    update: {},
    create: {
      id: 'general-energy-current',
      questionText: 'How would you rate your energy level right now?',
      category: 'energy',
      questionType: 'general_state',
      responseScale: 'none_to_extreme',
      responseOptions: [
        { value: 1, label: 'Very low' },
        { value: 2, label: 'Low' },
        { value: 3, label: 'Moderate' },
        { value: 4, label: 'High' },
        { value: 5, label: 'Very high' }
      ],
      validityWindow: 60,
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'general-focus-current' },
    update: {},
    create: {
      id: 'general-focus-current',
      questionText: 'How focused and clear-minded are you feeling right now?',
      category: 'focus',
      questionType: 'general_state',
      responseScale: 'none_to_extreme',
      responseOptions: [
        { value: 1, label: 'Very unfocused' },
        { value: 2, label: 'Unfocused' },
        { value: 3, label: 'Moderate focus' },
        { value: 4, label: 'Focused' },
        { value: 5, label: 'Very focused' }
      ],
      validityWindow: 60,
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'general-connection-current' },
    update: {},
    create: {
      id: 'general-connection-current',
      questionText: 'How connected to others are you feeling right now?',
      category: 'connection',
      questionType: 'general_state',
      responseScale: 'none_to_extreme',
      responseOptions: [
        { value: 1, label: 'Very disconnected' },
        { value: 2, label: 'Disconnected' },
        { value: 3, label: 'Neutral' },
        { value: 4, label: 'Connected' },
        { value: 5, label: 'Very connected' }
      ],
      validityWindow: 60,
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'general-balance-current' },
    update: {},
    create: {
      id: 'general-balance-current',
      questionText: 'How balanced and in control do you feel right now?',
      category: 'balance',
      questionType: 'general_state',
      responseScale: 'none_to_extreme',
      responseOptions: [
        { value: 1, label: 'Very unbalanced' },
        { value: 2, label: 'Unbalanced' },
        { value: 3, label: 'Neutral' },
        { value: 4, label: 'Balanced' },
        { value: 5, label: 'Very balanced' }
      ],
      validityWindow: 60,
      isActive: true
    }
  });

  // =============================================================================
  // TREND CHECK QUESTIONS (Drift detection)
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'trend-overall-pattern' },
    update: {},
    create: {
      id: 'trend-overall-pattern',
      questionText: 'We noticed your responses have been different lately. How are you feeling overall?',
      category: 'mood',
      questionType: 'trend_check',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Much worse than usual' },
        { value: 2, label: 'Worse than usual' },
        { value: 3, label: 'About the same as usual' },
        { value: 4, label: 'Better than usual' },
        { value: 5, label: 'Much better than usual' }
      ],
      validityWindow: 60,
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'trend-energy-pattern' },
    update: {},
    create: {
      id: 'trend-energy-pattern',
      questionText: 'Your energy levels seem to have shifted recently. How has your energy been?',
      category: 'energy',
      questionType: 'trend_check',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Much lower than usual' },
        { value: 2, label: 'Lower than usual' },
        { value: 3, label: 'About the same as usual' },
        { value: 4, label: 'Higher than usual' },
        { value: 5, label: 'Much higher than usual' }
      ],
      validityWindow: 60,
      isActive: true
    }
  });

  // =============================================================================
  // HIGH IMPACT VALIDATION QUESTIONS
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'impact-validation-general' },
    update: {},
    create: {
      id: 'impact-validation-general',
      questionText: 'That activity seems significant. How much did it actually impact your well-being?',
      category: 'mood',
      questionType: 'impact_validation',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Very negative impact' },
        { value: 2, label: 'Negative impact' },
        { value: 3, label: 'No real impact' },
        { value: 4, label: 'Positive impact' },
        { value: 5, label: 'Very positive impact' }
      ],
      validityWindow: 120, // 2 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'impact-validation-exercise' },
    update: {},
    create: {
      id: 'impact-validation-exercise',
      questionText: 'That exercise session seemed intense. How did it actually affect you?',
      category: 'energy',
      questionType: 'impact_validation',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Left me feeling much worse' },
        { value: 2, label: 'Left me feeling worse' },
        { value: 3, label: 'No real change' },
        { value: 4, label: 'Left me feeling better' },
        { value: 5, label: 'Left me feeling much better' }
      ],
      activityTypes: ['exercise', 'workout', 'gym', 'run', 'running', 'sports'],
      validityWindow: 120,
      isActive: true
    }
  });

  // =============================================================================
  // PAQ-9 RELATED QUESTIONS (Depression screening elements)
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'paq9-interest-pleasure' },
    update: {},
    create: {
      id: 'paq9-interest-pleasure',
      questionText: 'Over the last few days, how much interest or pleasure have you had in activities?',
      category: 'mood',
      questionType: 'clinical_screen',
      responseScale: 'frequency',
      responseOptions: [
        { value: 1, label: 'No interest at all' },
        { value: 2, label: 'Little interest' },
        { value: 3, label: 'Some interest' },
        { value: 4, label: 'Good interest' },
        { value: 5, label: 'Strong interest' }
      ],
      clinicalMapping: { scale: 'PAQ9', item: 'interest_pleasure' },
      validityWindow: 1440, // 24 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'paq9-feeling-down' },
    update: {},
    create: {
      id: 'paq9-feeling-down',
      questionText: 'Over the last few days, how often have you been feeling down, depressed, or hopeless?',
      category: 'mood',
      questionType: 'clinical_screen',
      responseScale: 'frequency',
      responseOptions: [
        { value: 1, label: 'Nearly all the time' },
        { value: 2, label: 'More than half the days' },
        { value: 3, label: 'Several days' },
        { value: 4, label: 'Rarely' },
        { value: 5, label: 'Not at all' }
      ],
      clinicalMapping: { scale: 'PAQ9', item: 'feeling_down' },
      validityWindow: 1440, // 24 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'paq9-sleep-issues' },
    update: {},
    create: {
      id: 'paq9-sleep-issues',
      questionText: 'Over the last few days, how have you been sleeping?',
      category: 'energy',
      questionType: 'clinical_screen',
      responseScale: 'frequency',
      responseOptions: [
        { value: 1, label: 'Very poorly' },
        { value: 2, label: 'Poorly' },
        { value: 3, label: 'Some issues' },
        { value: 4, label: 'Fairly well' },
        { value: 5, label: 'Very well' }
      ],
      clinicalMapping: { scale: 'PAQ9', item: 'sleep_issues' },
      validityWindow: 1440,
      isActive: true
    }
  });

  // =============================================================================
  // GAD-7 RELATED QUESTIONS (Anxiety screening elements)
  // =============================================================================

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'gad7-feeling-anxious' },
    update: {},
    create: {
      id: 'gad7-feeling-anxious',
      questionText: 'Over the last few days, how often have you felt nervous, anxious, or on edge?',
      category: 'mood',
      questionType: 'clinical_screen',
      responseScale: 'frequency',
      responseOptions: [
        { value: 1, label: 'Nearly all the time' },
        { value: 2, label: 'More than half the days' },
        { value: 3, label: 'Several days' },
        { value: 4, label: 'Rarely' },
        { value: 5, label: 'Not at all' }
      ],
      clinicalMapping: { scale: 'GAD7', item: 'feeling_anxious' },
      validityWindow: 1440, // 24 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'gad7-worry-control' },
    update: {},
    create: {
      id: 'gad7-worry-control',
      questionText: 'Over the last few days, how often have you been unable to stop or control worrying?',
      category: 'focus',
      questionType: 'clinical_screen',
      responseScale: 'frequency',
      responseOptions: [
        { value: 1, label: 'Nearly all the time' },
        { value: 2, label: 'More than half the days' },
        { value: 3, label: 'Several days' },
        { value: 4, label: 'Rarely' },
        { value: 5, label: 'Not at all' }
      ],
      clinicalMapping: { scale: 'GAD7', item: 'worry_control' },
      validityWindow: 1440,
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'gad7-restless' },
    update: {},
    create: {
      id: 'gad7-restless',
      questionText: 'Over the last few days, how often have you been feeling restless or having trouble sitting still?',
      category: 'energy',
      questionType: 'clinical_screen',
      responseScale: 'frequency',
      responseOptions: [
        { value: 1, label: 'Nearly all the time' },
        { value: 2, label: 'More than half the days' },
        { value: 3, label: 'Several days' },
        { value: 4, label: 'Rarely' },
        { value: 5, label: 'Not at all' }
      ],
      clinicalMapping: { scale: 'GAD7', item: 'restless' },
      validityWindow: 1440,
      isActive: true
    }
  });

  console.log('✅ Comprehensive micro-assessment questions seeded successfully!');
  console.log('📊 Total questions created:');
  console.log('   - 2 Crisis screening questions');
  console.log('   - 8 Activity impact questions (exercise, work, social, self-care)');
  console.log('   - 5 General state questions (all wellness dimensions)');  
  console.log('   - 2 Trend check questions');
  console.log('   - 2 Impact validation questions');
  console.log('   - 3 PAQ-9 related questions');
  console.log('   - 3 GAD-7 related questions');
  console.log('   - Total: 25 comprehensive micro-assessment questions');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });