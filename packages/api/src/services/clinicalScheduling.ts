import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface PAQ9Question {
  id: string;
  text: string;
  category: string;
}

export interface GAD7Question {
  id: string;
  text: string;
  category: string;
}

// Standard PAQ-9 questions
export const PAQ9_QUESTIONS: PAQ9Question[] = [
  { id: 'paq9_1', text: 'Little interest or pleasure in doing things', category: 'interest' },
  { id: 'paq9_2', text: 'Feeling down, depressed, or hopeless', category: 'mood' },
  { id: 'paq9_3', text: 'Trouble falling or staying asleep, or sleeping too much', category: 'sleep' },
  { id: 'paq9_4', text: 'Feeling tired or having little energy', category: 'energy' },
  { id: 'paq9_5', text: 'Poor appetite or overeating', category: 'appetite' },
  { id: 'paq9_6', text: 'Feeling bad about yourself or that you are a failure', category: 'self_worth' },
  { id: 'paq9_7', text: 'Trouble concentrating on things, such as reading or watching TV', category: 'concentration' },
  { id: 'paq9_8', text: 'Moving or speaking slowly, or being fidgety or restless', category: 'psychomotor' },
  { id: 'paq9_9', text: 'Thoughts that you would be better off dead or hurting yourself', category: 'suicidal_ideation' },
];

// Standard GAD-7 questions
export const GAD7_QUESTIONS: GAD7Question[] = [
  { id: 'gad7_1', text: 'Feeling nervous, anxious, or on edge', category: 'nervousness' },
  { id: 'gad7_2', text: 'Not being able to stop or control worrying', category: 'worry_control' },
  { id: 'gad7_3', text: 'Worrying too much about different things', category: 'excessive_worry' },
  { id: 'gad7_4', text: 'Trouble relaxing', category: 'relaxation' },
  { id: 'gad7_5', text: 'Being so restless that it is hard to sit still', category: 'restlessness' },
  { id: 'gad7_6', text: 'Becoming easily annoyed or irritable', category: 'irritability' },
  { id: 'gad7_7', text: 'Feeling afraid, as if something awful might happen', category: 'fear' },
];

// Clinical response options (0-3 scale)
export const CLINICAL_RESPONSE_OPTIONS = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' },
];

export class ClinicalSchedulingService {

  /**
   * Create a new clinical assessment schedule for a patient
   */
  async createSchedule(
    userId: string,
    therapistId: string,
    assessmentType: 'PAQ9' | 'GAD7' | 'COMBINED',
    frequencyDays: number,
    options: {
      validityPeriodDays?: number;
      distributionStrategy?: 'even' | 'front_loaded' | 'therapist_specified';
      targetQuestionsPerWeek?: number;
    } = {}
  ) {
    console.log(`📋 Creating ${assessmentType} schedule for user ${userId}, frequency: ${frequencyDays} days`);
    
    const {
      validityPeriodDays = 14,
      distributionStrategy = 'even',
      targetQuestionsPerWeek
    } = options;

    // Get or create user assessment profile
    let profile = await prisma.userAssessmentProfile.findUnique({
      where: { userId }
    });

    if (!profile) {
      profile = await prisma.userAssessmentProfile.create({
        data: { 
          userId,
          preferredTimes: [9, 12, 15, 18]
        }
      });
    }

    const now = new Date();
    const cycleEndDate = new Date(now.getTime() + frequencyDays * 24 * 60 * 60 * 1000);
    const nextCycleDate = new Date(cycleEndDate.getTime() + 1 * 24 * 60 * 60 * 1000);

    // Determine required questions based on assessment type
    let requiredQuestions: any[] = [];
    if (assessmentType === 'PAQ9' || assessmentType === 'COMBINED') {
      requiredQuestions = [...requiredQuestions, ...PAQ9_QUESTIONS];
    }
    if (assessmentType === 'GAD7' || assessmentType === 'COMBINED') {
      requiredQuestions = [...requiredQuestions, ...GAD7_QUESTIONS];
    }

    // Create the schedule
    const schedule = await prisma.clinicalAssessmentSchedule.create({
      data: {
        userId,
        profileId: profile.id,
        therapistId,
        assessmentType,
        frequencyDays,
        cycleStartDate: now,
        cycleEndDate,
        nextCycleDate,
        requiredQuestions: requiredQuestions.map(q => ({ id: q.id, category: q.category })),
        validityPeriodDays,
        currentProgress: {},
        distributionStrategy,
        targetQuestionsPerWeek,
      }
    });

    // Create scheduled questions based on distribution strategy
    await this.generateScheduledQuestions(schedule.id, requiredQuestions, distributionStrategy, frequencyDays);

    console.log(`✅ Created clinical schedule ${schedule.id} with ${requiredQuestions.length} questions`);
    return schedule;
  }

  /**
   * Generate scheduled questions for a clinical assessment cycle
   */
  private async generateScheduledQuestions(
    scheduleId: string,
    questions: (PAQ9Question | GAD7Question)[],
    distributionStrategy: string,
    cycleDays: number
  ) {
    const schedule = await prisma.clinicalAssessmentSchedule.findUnique({
      where: { id: scheduleId }
    });

    if (!schedule) throw new Error('Schedule not found');

    const now = new Date();
    const cycleEndDate = new Date(schedule.cycleEndDate);
    const validityDays = schedule.validityPeriodDays;

    const scheduledQuestions = questions.map((question, index) => {
      let idealAskDate: Date;
      let priority = 5;

      if (distributionStrategy === 'even') {
        // Distribute questions evenly across the cycle
        const interval = cycleDays / questions.length;
        const dayOffset = Math.floor(interval * index);
        idealAskDate = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
      } else if (distributionStrategy === 'front_loaded') {
        // Ask more questions earlier in the cycle
        const frontPortion = 0.6; // First 60% of cycle gets 80% of questions
        const frontDays = cycleDays * frontPortion;
        const frontQuestions = Math.floor(questions.length * 0.8);
        
        if (index < frontQuestions) {
          const interval = frontDays / frontQuestions;
          const dayOffset = Math.floor(interval * index);
          idealAskDate = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
          priority = 3; // Higher priority for front-loaded questions
        } else {
          const remainingDays = cycleDays - frontDays;
          const remainingQuestions = questions.length - frontQuestions;
          const interval = remainingDays / remainingQuestions;
          const dayOffset = frontDays + Math.floor(interval * (index - frontQuestions));
          idealAskDate = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
        }
      } else {
        // Default: spread evenly
        const interval = cycleDays / questions.length;
        const dayOffset = Math.floor(interval * index);
        idealAskDate = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
      }

      // Set validity period
      const validUntil = new Date(idealAskDate.getTime() + validityDays * 24 * 60 * 60 * 1000);

      // Adjust priority for critical questions
      if (question.id === 'paq9_9') priority = 1; // Suicidal ideation is highest priority
      if (question.category === 'mood' || question.category === 'energy') priority = Math.min(priority, 3);

      return {
        scheduleId,
        questionCategory: question.category,
        questionType: question.id,
        questionText: question.text,
        responseScale: CLINICAL_RESPONSE_OPTIONS,
        idealAskDate,
        validUntil,
        priority,
      };
    });

    // Create all scheduled questions
    await prisma.scheduledAssessmentQuestion.createMany({
      data: scheduledQuestions
    });

    console.log(`📅 Generated ${scheduledQuestions.length} scheduled questions for ${distributionStrategy} distribution`);
  }

  /**
   * Get questions that should be asked now for a user
   */
  async getPendingClinicalQuestions(userId: string) {
    const now = new Date();

    // Find active schedules for this user
    const activeSchedules = await prisma.clinicalAssessmentSchedule.findMany({
      where: {
        userId,
        isActive: true,
        cycleStartDate: { lte: now },
        cycleEndDate: { gte: now },
        completionStatus: { in: ['in_progress'] }
      },
      include: {
        scheduledQuestions: {
          where: {
            status: 'pending',
            idealAskDate: { lte: now },
            validUntil: { gte: now }
          },
          orderBy: [
            { priority: 'asc' },
            { idealAskDate: 'asc' }
          ]
        }
      }
    });

    const pendingQuestions = activeSchedules.flatMap(schedule => 
      schedule.scheduledQuestions.map(question => ({
        ...question,
        scheduleInfo: {
          id: schedule.id,
          assessmentType: schedule.assessmentType,
          cycleEndDate: schedule.cycleEndDate
        }
      }))
    );

    console.log(`📝 Found ${pendingQuestions.length} pending clinical questions for user ${userId}`);
    return pendingQuestions;
  }

  /**
   * Record a response to a clinical assessment question
   */
  async recordClinicalResponse(
    questionId: string,
    userId: string,
    responseValue: number,
    responseLabel: string
  ) {
    const question = await prisma.scheduledAssessmentQuestion.findUnique({
      where: { id: questionId },
      include: { schedule: true }
    });

    if (!question) throw new Error('Question not found');
    if (question.schedule.userId !== userId) throw new Error('Unauthorized');

    const now = new Date();

    // Update the question with response
    await prisma.scheduledAssessmentQuestion.update({
      where: { id: questionId },
      data: {
        status: 'responded',
        respondedAt: now,
        responseValue,
        responseLabel,
        triggerMethod: 'micro_assessment'
      }
    });

    // Update schedule progress
    const schedule = question.schedule;
    const currentProgress = schedule.currentProgress as any || {};
    currentProgress[question.questionType] = {
      responseValue,
      responseLabel,
      respondedAt: now.toISOString(),
      validUntil: question.validUntil.toISOString()
    };

    await prisma.clinicalAssessmentSchedule.update({
      where: { id: schedule.id },
      data: { currentProgress }
    });

    // Check if cycle is complete
    await this.checkCycleCompletion(schedule.id);

    console.log(`✅ Recorded clinical response for question ${question.questionType}: ${responseValue}`);
    return { success: true };
  }

  /**
   * Check if a clinical assessment cycle is complete and calculate results
   */
  private async checkCycleCompletion(scheduleId: string) {
    const schedule = await prisma.clinicalAssessmentSchedule.findUnique({
      where: { id: scheduleId },
      include: {
        scheduledQuestions: {
          where: { status: 'responded' }
        }
      }
    });

    if (!schedule) return;

    const requiredQuestions = schedule.requiredQuestions as any[];
    const respondedQuestions = schedule.scheduledQuestions;

    // Check if all required questions have been answered
    const allQuestionsAnswered = requiredQuestions.every(req => 
      respondedQuestions.some(resp => resp.questionType === req.id)
    );

    if (allQuestionsAnswered) {
      console.log(`🎯 Clinical assessment cycle complete for schedule ${scheduleId}`);
      
      // Calculate scores
      const { totalScore, severity } = this.calculateAssessmentScore(
        schedule.assessmentType,
        respondedQuestions
      );

      // Count fresh vs stale responses
      const now = new Date();
      const questionsFresh = respondedQuestions.filter(q => 
        new Date(q.validUntil) >= now
      ).length;
      const questionsStale = respondedQuestions.length - questionsFresh;

      // Create completion record
      await prisma.clinicalAssessmentCompletion.create({
        data: {
          scheduleId: schedule.id,
          userId: schedule.userId,
          assessmentType: schedule.assessmentType,
          totalScore,
          severity,
          completedAt: new Date(),
          questionsFresh,
          questionsStale,
          responses: respondedQuestions.map(q => ({
            questionType: q.questionType,
            responseValue: q.responseValue,
            responseLabel: q.responseLabel,
            respondedAt: q.respondedAt,
            validUntil: q.validUntil
          })),
          cycleNumber: 1 // TODO: Track actual cycle number
        }
      });

      // Update schedule status
      await prisma.clinicalAssessmentSchedule.update({
        where: { id: scheduleId },
        data: {
          completionStatus: 'completed',
          lastCompletedAt: new Date()
        }
      });

      console.log(`✅ Created clinical assessment completion: ${severity} (${totalScore})`);
    }
  }

  /**
   * Calculate assessment score and severity
   */
  private calculateAssessmentScore(
    assessmentType: string,
    responses: any[]
  ): { totalScore: number; severity: string } {
    const totalScore = responses.reduce((sum, response) => sum + (response.responseValue || 0), 0);

    let severity: string;
    
    if (assessmentType === 'PAQ9') {
      if (totalScore <= 4) severity = 'minimal';
      else if (totalScore <= 9) severity = 'mild';
      else if (totalScore <= 14) severity = 'moderate';
      else if (totalScore <= 19) severity = 'moderately_severe';
      else severity = 'severe';
    } else if (assessmentType === 'GAD7') {
      if (totalScore <= 4) severity = 'minimal';
      else if (totalScore <= 9) severity = 'mild';
      else if (totalScore <= 14) severity = 'moderate';
      else severity = 'severe';
    } else {
      // Combined - use PAQ9 scale as default
      if (totalScore <= 8) severity = 'minimal';
      else if (totalScore <= 18) severity = 'mild';
      else if (totalScore <= 28) severity = 'moderate';
      else severity = 'severe';
    }

    return { totalScore, severity };
  }

  /**
   * Get user's clinical assessment history
   */
  async getAssessmentHistory(userId: string, assessmentType?: string) {
    const where: any = { userId };
    if (assessmentType) where.assessmentType = assessmentType;

    const completions = await prisma.clinicalAssessmentCompletion.findMany({
      where,
      include: {
        schedule: {
          select: {
            assessmentType: true,
            frequencyDays: true,
            therapistId: true
          }
        }
      },
      orderBy: { completedAt: 'desc' }
    });

    return completions;
  }

  /**
   * Check for stale questions and update priorities
   */
  async checkQuestionStaleness(userId: string) {
    const now = new Date();
    const stalenessThreshold = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 7 days ago

    // Find questions that are getting stale
    const staleQuestions = await prisma.scheduledAssessmentQuestion.findMany({
      where: {
        schedule: { userId },
        status: 'pending',
        idealAskDate: { lte: stalenessThreshold },
        validUntil: { gte: now }
      }
    });

    // Increase priority for stale questions
    for (const question of staleQuestions) {
      const newPriority = Math.max(1, question.priority - 1);
      await prisma.scheduledAssessmentQuestion.update({
        where: { id: question.id },
        data: { priority: newPriority }
      });
    }

    console.log(`⏰ Updated priority for ${staleQuestions.length} stale questions`);
    return staleQuestions.length;
  }
}

export const clinicalSchedulingService = new ClinicalSchedulingService();