import { PrismaClient } from '@prisma/client';
import { clinicalSchedulingService } from './clinicalScheduling';

const prisma = new PrismaClient();

export interface MicroAssessmentTriggerResult {
  shouldTrigger: boolean;
  questionId?: string;
  triggerType?: string;
  priority?: number;
  reason?: string;
  scheduledFor?: Date;
}

export class MicroAssessmentService {

  async checkForAssessmentTrigger(
    userId: string,
    eventId: string,
    aiAnalysis?: any
  ): Promise<MicroAssessmentTriggerResult> {
    console.log('🔍 Checking assessment trigger for user:', userId, 'event:', eventId);
    console.log('📊 AI Analysis received:', JSON.stringify(aiAnalysis, null, 2));
    
    // Get user's assessment profile and current state
    const profile = await this.getUserAssessmentProfile(userId);
    const userState = await this.getUserWellnessState(userId);
    
    console.log('👤 User profile:', profile);
    
    // 1. Crisis Detection (bypasses all frequency caps)
    const crisisCheck = await this.checkCrisisPatterns(userId, aiAnalysis);
    console.log('🚨 Crisis check result:', crisisCheck);
    if (crisisCheck.shouldTrigger) {
      return crisisCheck;
    }

    // 2. Clinical Assessment Schedule Check (HIGH PRIORITY)
    const clinicalCheck = await this.checkClinicalAssessmentNeeds(userId);
    console.log('🏥 Clinical check result:', clinicalCheck);
    if (clinicalCheck.shouldTrigger) {
      return clinicalCheck;
    }

    // 3. Check frequency caps for non-crisis triggers
    // TEMPORARILY DISABLED - Remove caps during development
    const canAsk = true; // await this.canAskQuestion(profile);
    console.log('⏰ Can ask question (caps disabled for development):', canAsk);
    if (!canAsk) {
      return { shouldTrigger: false, reason: 'frequency_cap_exceeded' };
    }

    // 4. New Activity Detection (first 2-3 times user does activity)
    const newActivityCheck = await this.checkNewActivityPattern(userId, eventId, aiAnalysis);
    console.log('🆕 New activity check result:', newActivityCheck);
    if (newActivityCheck.shouldTrigger) {
      return newActivityCheck;
    }

    // 5. High-Impact Prediction Validation
    const highImpactCheck = await this.checkHighImpactPrediction(userId, aiAnalysis);
    console.log('⚡ High impact check result:', highImpactCheck);
    if (highImpactCheck.shouldTrigger) {
      return highImpactCheck;
    }

    // 6. Random Sampling (15% baseline for population learning)
    const randomCheck = await this.checkRandomSampling(userId);
    console.log('🎲 Random check result:', randomCheck);
    if (randomCheck.shouldTrigger) {
      return randomCheck;
    }

    // 7. Drift Detection (user patterns changing)
    const driftCheck = await this.checkDriftDetection(userId, userState);
    console.log('📈 Drift check result:', driftCheck);
    if (driftCheck.shouldTrigger) {
      return driftCheck;
    }

    console.log('❌ No trigger conditions met');
    return { shouldTrigger: false, reason: 'no_trigger_conditions_met' };
  }

  private async checkClinicalAssessmentNeeds(userId: string): Promise<MicroAssessmentTriggerResult> {
    console.log('🏥 Checking clinical assessment needs...');
    
    try {
      // Get pending clinical questions that need to be asked
      const pendingQuestions = await clinicalSchedulingService.getPendingClinicalQuestions(userId);
      
      if (pendingQuestions.length > 0) {
        // Get the highest priority question
        const priorityQuestion = pendingQuestions[0];
        console.log('🎯 Found pending clinical question:', priorityQuestion.questionType);
        
        // Create a micro-assessment question based on the clinical question
        const clinicalQuestion = await this.createClinicalMicroAssessmentQuestion(priorityQuestion);
        
        return {
          shouldTrigger: true,
          questionId: clinicalQuestion.id,
          triggerType: 'clinical_schedule',
          priority: priorityQuestion.priority,
          reason: `clinical_assessment_${priorityQuestion.questionType}`,
          scheduledFor: new Date() // Immediate for clinical questions
        };
      }
    } catch (error) {
      console.error('❌ Error checking clinical assessment needs:', error);
    }
    
    return { shouldTrigger: false };
  }

  private async createClinicalMicroAssessmentQuestion(clinicalQuestion: any) {
    // Map clinical response options to micro-assessment format
    const responseOptions = [
      { value: 1, label: 'Not at all' },
      { value: 2, label: 'Several days' },
      { value: 3, label: 'More than half the days' },
      { value: 4, label: 'Nearly every day' }
    ];

    // Create or find existing micro-assessment question for this clinical question
    let microQuestion = await prisma.microAssessmentQuestion.findFirst({
      where: {
        questionType: 'clinical_assessment',
        category: clinicalQuestion.questionCategory,
        questionText: clinicalQuestion.questionText,
        isActive: true
      }
    });

    if (!microQuestion) {
      microQuestion = await prisma.microAssessmentQuestion.create({
        data: {
          questionText: `Over the last 2 weeks, how often have you been bothered by: ${clinicalQuestion.questionText}`,
          category: clinicalQuestion.questionCategory,
          questionType: 'clinical_assessment',
          responseScale: 'clinical_paq9_gad7',
          responseOptions,
          validityWindow: 60 * 24 * 14, // 14 days in minutes
          isActive: true
        }
      });
      
      console.log('✨ Created new clinical micro-assessment question:', microQuestion.id);
    }

    return microQuestion;
  }

  private async checkCrisisPatterns(userId: string, aiAnalysis?: any): Promise<MicroAssessmentTriggerResult> {
    if (!aiAnalysis) return { shouldTrigger: false };

    // Check for crisis indicators in AI analysis
    const riskFactors = aiAnalysis.riskFactors || {};
    const highRisk = Object.values(riskFactors).some((risk: any) => risk > 7);
    const negativeImpact = aiAnalysis.overallImpact < -3;

    if (highRisk || negativeImpact) {
      const question = await this.selectCrisisScreeningQuestion();
      return {
        shouldTrigger: true,
        questionId: question?.id,
        triggerType: 'crisis_screen',
        priority: 1,
        reason: 'crisis_indicators_detected',
        scheduledFor: new Date() // Immediate
      };
    }

    return { shouldTrigger: false };
  }

  private async checkNewActivityPattern(
    userId: string, 
    eventId: string, 
    aiAnalysis?: any
  ): Promise<MicroAssessmentTriggerResult> {
    console.log('🆕 Checking new activity pattern...');
    console.log('   - activityType from analysis:', aiAnalysis?.activityType);
    
    if (!aiAnalysis?.activityType) {
      console.log('   ❌ No activityType found in analysis');
      return { shouldTrigger: false };
    }

    // Create a more granular activity signature for better differentiation
    const activitySignature = this.createActivitySignature(aiAnalysis);
    console.log('   - Activity signature:', activitySignature);

    // Count how many times user has done this specific activity signature
    const activityCount = await prisma.event.count({
      where: {
        userId,
        // Use raw SQL to query the JSONB signature we'll store
        aiAnalysis: {
          path: ['activitySignature'],
          equals: activitySignature
        }
      }
    });

    console.log(`   📊 Activity count for signature "${activitySignature}": ${activityCount}`);

    // Ask question for first 2-3 occurrences of new activities
    if (activityCount <= 3) {
      console.log('   ✅ Activity count <= 3, should trigger');
      const question = await this.selectActivityImpactQuestion(aiAnalysis.activityType);
      console.log('   🔍 Selected question:', question);
      return {
        shouldTrigger: true,
        questionId: question?.id,
        triggerType: 'new_activity',
        priority: 2,
        reason: `new_activity_occurrence_${activityCount}_signature_${activitySignature}`,
        scheduledFor: new Date() // IMMEDIATE - show right after event submission
      };
    }

    console.log('   ❌ Activity count > 3, not triggering');
    return { shouldTrigger: false };
  }

  /**
   * Creates a more granular activity signature by combining multiple AI analysis fields
   * This prevents generic classifications like "exercise" from masking specific activities
   */
  private createActivitySignature(aiAnalysis: any): string {
    const activityType = aiAnalysis.activityType || 'unknown';
    const detailedAnalysis = aiAnalysis.detailedAnalysis || {};
    
    // Extract key differentiating factors
    const environment = detailedAnalysis.environment || 'unknown';
    const duration = detailedAnalysis.duration || 'unknown';
    const groupSize = detailedAnalysis.groupSize || 'unknown';
    
    // For physical activities, include physical intensity to differentiate
    const physicalIntensity = detailedAnalysis.intensityComponents?.physical || 0;
    const physicalLevel = physicalIntensity >= 7 ? 'high' : physicalIntensity >= 4 ? 'moderate' : 'low';
    
    // Create signature based on activity type
    if (activityType === 'exercise') {
      // For exercise, differentiate by environment, intensity, and duration
      return `exercise_${environment}_${physicalLevel}_${duration}`;
    } else if (activityType === 'work') {
      // For work, differentiate by environment and group dynamics
      return `work_${environment}_${groupSize}`;
    } else if (activityType === 'social') {
      // For social, differentiate by relationship type and group size
      const relationshipType = detailedAnalysis.relationshipType || 'unknown';
      return `social_${relationshipType}_${groupSize}`;
    } else {
      // For other activities, use basic differentiation
      return `${activityType}_${environment}_${groupSize}`;
    }
  }

  private async checkHighImpactPrediction(userId: string, aiAnalysis?: any): Promise<MicroAssessmentTriggerResult> {
    console.log('⚡ Checking high impact prediction...');
    
    if (!aiAnalysis) {
      console.log('   ❌ No AI analysis provided');
      return { shouldTrigger: false };
    }

    const predictedImpact = Math.abs(aiAnalysis.overallImpact);
    console.log('   📈 Predicted impact (absolute):', predictedImpact);
    
    // Ask about activities predicted to have high impact (>6 on 1-10 scale)
    if (predictedImpact > 6) {
      console.log('   ✅ High impact detected (>6), should trigger');
      const question = await this.selectImpactValidationQuestion(aiAnalysis.activityType || aiAnalysis.category);
      console.log('   🔍 Selected question:', question);
      return {
        shouldTrigger: true,
        questionId: question?.id,
        triggerType: 'high_impact',
        priority: 3,
        reason: `high_predicted_impact_${predictedImpact}`,
        scheduledFor: new Date() // IMMEDIATE - show right after event submission for high impact
      };
    }

    console.log('   ❌ Impact not high enough (<=6), not triggering');
    return { shouldTrigger: false };
  }

  private async checkRandomSampling(userId: string): Promise<MicroAssessmentTriggerResult> {
    // 15% random sampling rate for population learning
    const shouldSample = Math.random() < 0.15;
    
    if (shouldSample) {
      const question = await this.selectGeneralStateQuestion();
      return {
        shouldTrigger: true,
        questionId: question?.id,
        triggerType: 'random_sample',
        priority: 4,
        reason: 'population_baseline_sampling',
        scheduledFor: new Date() // Immediate - random sampling should happen right after activity
      };
    }

    return { shouldTrigger: false };
  }

  private async checkDriftDetection(userId: string, userState: any): Promise<MicroAssessmentTriggerResult> {
    // Get user's recent responses to detect pattern changes
    const recentResponses = await prisma.microAssessmentResponse.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { question: true }
    });

    if (recentResponses.length < 5) return { shouldTrigger: false };

    // Simple drift detection: compare recent vs historical response patterns
    const recentAvg = recentResponses.slice(0, 3).reduce((sum, r) => sum + r.numericResponse, 0) / 3;
    const historicalAvg = recentResponses.slice(3).reduce((sum, r) => sum + r.numericResponse, 0) / (recentResponses.length - 3);
    
    const drift = Math.abs(recentAvg - historicalAvg);
    
    if (drift > 1.5) { // Significant change in response patterns
      const question = await this.selectTrendCheckQuestion();
      return {
        shouldTrigger: true,
        questionId: question?.id,
        triggerType: 'drift_detection',
        priority: 5,
        reason: `response_pattern_drift_${drift.toFixed(2)}`,
        scheduledFor: new Date() // Immediate - drift detection should happen right after activity
      };
    }

    return { shouldTrigger: false };
  }

  private async canAskQuestion(profile: any): Promise<boolean> {
    if (!profile) return true; // Default allow if no profile

    // Check if current week's question count is under cap
    const weekStart = new Date(profile.weekStartDate);
    const now = new Date();
    const weeksSinceStart = Math.floor((now.getTime() - weekStart.getTime()) / (7 * 24 * 60 * 60 * 1000));
    
    if (weeksSinceStart > 0) {
      // Reset weekly count if new week
      await prisma.userAssessmentProfile.update({
        where: { userId: profile.userId },
        data: {
          currentWeeklyCount: 0,
          weekStartDate: new Date()
        }
      });
      return true;
    }

    // Check against current caps (premium users get higher limits)
    const cap = profile.isPremium ? profile.weeklyCapPremium : profile.weeklyCapFree;
    return profile.currentWeeklyCount < cap;
  }

  private async getUserAssessmentProfile(userId: string) {
    let profile = await prisma.userAssessmentProfile.findUnique({
      where: { userId }
    });

    if (!profile) {
      // Create default profile for new users
      profile = await prisma.userAssessmentProfile.create({
        data: { 
          userId,
          preferredTimes: [9, 12, 15, 18] // Default preferred hours
        }
      });
    }

    return profile;
  }

  private async getUserWellnessState(userId: string) {
    return await prisma.userWellnessState.findUnique({
      where: { userId }
    });
  }

  // Question selection methods
  private async selectCrisisScreeningQuestion() {
    return await prisma.microAssessmentQuestion.findFirst({
      where: {
        questionType: 'crisis_screen',
        isActive: true
      }
    });
  }

  private async selectActivityImpactQuestion(activityType: string) {
    return await prisma.microAssessmentQuestion.findFirst({
      where: {
        questionType: 'activity_impact',
        activityTypes: { path: [], array_contains: [activityType] },
        isActive: true
      }
    });
  }

  private async selectImpactValidationQuestion(category: string | undefined) {
    // Map activity categories to wellness categories
    const categoryMap: Record<string, string> = {
      'exercise': 'energy',
      'work': 'focus',
      'social': 'connection',
      'relaxation': 'mood',
      'self-care': 'balance'
    };
    
    const wellnessCategory = category ? categoryMap[category] || 'mood' : 'mood';
    
    return await prisma.microAssessmentQuestion.findFirst({
      where: {
        questionType: 'activity_impact',
        category: wellnessCategory,
        isActive: true
      }
    });
  }

  private async selectGeneralStateQuestion() {
    return await prisma.microAssessmentQuestion.findFirst({
      where: {
        questionType: 'general_state',
        isActive: true
      }
    });
  }

  private async selectTrendCheckQuestion() {
    return await prisma.microAssessmentQuestion.findFirst({
      where: {
        questionType: 'trend_check',
        isActive: true
      }
    });
  }

  async createAssessmentTrigger(
    userId: string,
    trigger: MicroAssessmentTriggerResult,
    eventId?: string
  ) {
    if (!trigger.shouldTrigger || !trigger.questionId) return null;

    return await prisma.assessmentTrigger.create({
      data: {
        userId,
        questionId: trigger.questionId,
        triggerType: trigger.triggerType!,
        priority: trigger.priority || 5,
        eventId,
        triggerReason: { reason: trigger.reason },
        scheduledFor: trigger.scheduledFor,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        validUntil: new Date(Date.now() + 72 * 60 * 60 * 1000)  // 72 hours
      }
    });
  }

  async getPendingAssessments(userId: string) {
    const assessments = await prisma.assessmentTrigger.findMany({
      where: {
        userId,
        status: 'pending',
        validFrom: { lte: new Date() },
        validUntil: { gte: new Date() }
      },
      include: {
        question: true,
        event: true
      },
      orderBy: [
        { priority: 'asc' },
        { createdAt: 'asc' }
      ]
    });
    
    console.log('📋 Pending assessments found:', assessments.length);
    assessments.forEach((assessment, index) => {
      console.log(`📋 Assessment ${index + 1}:`, {
        id: assessment.id,
        triggerType: assessment.triggerType,
        questionId: assessment.questionId,
        questionText: assessment.question?.questionText,
        responseOptions: assessment.question?.responseOptions,
        responseOptionsType: typeof assessment.question?.responseOptions
      });
    });
    
    return assessments;
  }

  async recordResponse(
    userId: string,
    triggerId: string,
    response: {
      numericResponse: number;
      responseLabel: string;
      actualImpact: number;
      confidence?: string;
      notes?: string;
    }
  ) {
    const trigger = await prisma.assessmentTrigger.findUnique({
      where: { id: triggerId },
      include: { question: true, event: true }
    });

    if (!trigger) throw new Error('Assessment trigger not found');

    // Check if this is a clinical assessment response
    const isClinicalAssessment = trigger.triggerType === 'clinical_schedule';

    // Get user's wellness state snapshot
    const wellnessState = await this.getUserWellnessState(userId);
    
    // Create response record
    const microResponse = await prisma.microAssessmentResponse.create({
      data: {
        userId,
        questionId: trigger.questionId,
        eventId: trigger.eventId,
        numericResponse: response.numericResponse,
        responseLabel: response.responseLabel,
        actualImpact: response.actualImpact,
        predictedImpact: trigger.event?.aiAnalysis ? (trigger.event.aiAnalysis as any).overallImpact : null,
        wellnessStateSnapshot: wellnessState || {},
        timingData: {
          triggerType: trigger.triggerType,
          timeSinceActivity: trigger.eventId ? 
            Date.now() - new Date(trigger.createdAt).getTime() : null
        },
        confidence: response.confidence,
        notes: response.notes
      }
    });

    // Mark trigger as responded
    await prisma.assessmentTrigger.update({
      where: { id: triggerId },
      data: {
        status: 'responded',
        respondedAt: new Date()
      }
    });

    // If this is a clinical assessment, record the clinical response too
    if (isClinicalAssessment) {
      await this.handleClinicalAssessmentResponse(trigger, response);
    }

    // Update user's assessment profile
    await this.updateUserProfile(userId, response.numericResponse);

    return microResponse;
  }

  private async handleClinicalAssessmentResponse(trigger: any, response: any) {
    console.log('🏥 Recording clinical assessment response for trigger:', trigger.triggerReason);
    
    try {
      // Extract clinical question information from trigger reason
      const reasonData = trigger.triggerReason as any;
      const questionType = reasonData.reason?.replace('clinical_assessment_', '');
      
      if (questionType) {
        // Find the scheduled clinical question
        const scheduledQuestion = await prisma.scheduledAssessmentQuestion.findFirst({
          where: {
            questionType: questionType,
            status: 'pending',
            schedule: {
              userId: trigger.userId,
              isActive: true
            }
          },
          include: { schedule: true }
        });

        if (scheduledQuestion) {
          // Record the clinical response
          await clinicalSchedulingService.recordClinicalResponse(
            scheduledQuestion.id,
            trigger.userId,
            response.numericResponse,
            response.responseLabel
          );
          
          console.log('✅ Clinical assessment response recorded successfully');
        } else {
          console.log('⚠️ No matching scheduled clinical question found for:', questionType);
        }
      }
    } catch (error) {
      console.error('❌ Error recording clinical assessment response:', error);
    }
  }

  private async updateUserProfile(userId: string, responseValue: number) {
    const profile = await this.getUserAssessmentProfile(userId);
    
    await prisma.userAssessmentProfile.update({
      where: { userId },
      data: {
        currentWeeklyCount: profile.currentWeeklyCount + 1,
        totalResponses: profile.totalResponses + 1,
        responseRate: (profile.totalResponses + 1) / 
          (await this.getTotalTriggersShown(userId))
      }
    });
  }

  private async getTotalTriggersShown(userId: string): Promise<number> {
    return await prisma.assessmentTrigger.count({
      where: {
        userId,
        status: { in: ['responded', 'expired'] }
      }
    });
  }
}

export const microAssessmentService = new MicroAssessmentService();