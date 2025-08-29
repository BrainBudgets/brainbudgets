import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding micro-assessment questions...');

  // Crisis screening questions
  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'crisis-mood-1' },
    update: {},
    create: {
      id: 'crisis-mood-1',
      questionText: 'How are you feeling right now? This helps us understand if you need immediate support.',
      category: 'mood',
      questionType: 'crisis_screen',
      responseScale: 'much_worse_to_much_better',
      responseOptions: [
        { value: 1, label: 'Much worse', clinicalMapping: 'crisis_indicator' },
        { value: 2, label: 'Worse', clinicalMapping: 'elevated_risk' },
        { value: 3, label: 'Same', clinicalMapping: 'baseline' },
        { value: 4, label: 'Better', clinicalMapping: 'improvement' },
        { value: 5, label: 'Much better', clinicalMapping: 'significant_improvement' }
      ],
      validityWindow: 60, // 1 hour
      isActive: true
    }
  });

  // Activity impact questions
  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-impact-exercise' },
    update: {},
    create: {
      id: 'activity-impact-exercise',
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
      activityTypes: ['exercise', 'workout', 'gym', 'run', 'walk', 'yoga'],
      validityWindow: 120, // 2 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-impact-work' },
    update: {},
    create: {
      id: 'activity-impact-work',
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
      activityTypes: ['work', 'meeting', 'project', 'deadline', 'presentation'],
      validityWindow: 180, // 3 hours
      isActive: true
    }
  });

  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'activity-impact-social' },
    update: {},
    create: {
      id: 'activity-impact-social',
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
      activityTypes: ['social', 'friends', 'family', 'party', 'dinner', 'coffee'],
      validityWindow: 240, // 4 hours
      isActive: true
    }
  });

  // General state questions
  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'general-state-mood' },
    update: {},
    create: {
      id: 'general-state-mood',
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
    where: { id: 'general-state-energy' },
    update: {},
    create: {
      id: 'general-state-energy',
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

  // Trend check questions
  await prisma.microAssessmentQuestion.upsert({
    where: { id: 'trend-check-pattern' },
    update: {},
    create: {
      id: 'trend-check-pattern',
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

  console.log('✅ Micro-assessment questions seeded successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });