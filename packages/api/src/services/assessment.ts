import { PrismaClient } from '@mental-health/database';
import { WellnessService } from './wellness';

export interface WellnessAssessmentQuestion {
  id: string;
  question: string;
  category: 'energy' | 'mood' | 'focus' | 'connection' | 'balance';
}

export const WELLNESS_QUESTIONS: WellnessAssessmentQuestion[] = [
  {
    id: 'energy_1',
    question: 'How energetic do you feel right now?',
    category: 'energy'
  },
  {
    id: 'mood_1', 
    question: 'How would you rate your overall mood today?',
    category: 'mood'
  },
  {
    id: 'focus_1',
    question: 'How focused and mentally clear do you feel?',
    category: 'focus'
  },
  {
    id: 'connection_1',
    question: 'How connected do you feel to others today?',
    category: 'connection'
  },
  {
    id: 'balance_1',
    question: 'How balanced does your life feel right now?',
    category: 'balance'
  }
];

export class AssessmentService {
  constructor(private prisma: PrismaClient) {}

  async createWellnessAssessment(
    userId: string,
    eventId: string | null,
    responses: Array<{
      questionId: string;
      response: number; // 1-5 scale
    }>,
    triggerType?: string
  ) {
    const assessments = await Promise.all(
      responses.map(async (response) => {
        const question = WELLNESS_QUESTIONS.find(q => q.id === response.questionId);
        if (!question) {
          throw new Error(`Invalid question ID: ${response.questionId}`);
        }

        return this.prisma.wellnessAssessment.create({
          data: {
            userId,
            eventId,
            question: question.question,
            response: response.response,
            category: question.category,
            triggerType,
          }
        });
      })
    );

    // CALIBRATION: Use assessment responses to calibrate wellness scores
    const wellnessService = new WellnessService(this.prisma);
    const calibrationResponses = responses.map(response => {
      const question = WELLNESS_QUESTIONS.find(q => q.id === response.questionId);
      return {
        questionId: response.questionId,
        response: response.response,
        category: question!.category
      };
    });

    await wellnessService.calibrateWithAssessment(userId, calibrationResponses);
    console.log('✅ Wellness scores calibrated based on micro assessment responses');

    return assessments;
  }

  async getWellnessAssessments(
    userId: string,
    options: {
      eventId?: string;
      category?: string;
      limit?: number;
      days?: number;
    } = {}
  ) {
    const where: any = { userId };

    if (options.eventId) {
      where.eventId = options.eventId;
    }

    if (options.category) {
      where.category = options.category;
    }

    if (options.days) {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - options.days);
      where.createdAt = { gte: startDate };
    }

    return this.prisma.wellnessAssessment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: options.limit || 50,
    });
  }

  async getWellnessInsights(userId: string, days: number = 7) {
    const assessments = await this.getWellnessAssessments(userId, { days });

    const insights = {
      averages: {} as Record<string, number>,
      trends: {} as Record<string, 'improving' | 'declining' | 'stable'>,
      totalResponses: assessments.length,
    };

    // Group by category
    const categorizedResponses = assessments.reduce((acc, assessment) => {
      if (!acc[assessment.category]) {
        acc[assessment.category] = [];
      }
      acc[assessment.category].push({
        response: assessment.response,
        createdAt: assessment.createdAt,
      });
      return acc;
    }, {} as Record<string, Array<{ response: number; createdAt: Date }>>);

    // Calculate averages and trends
    Object.entries(categorizedResponses).forEach(([category, responses]) => {
      // Average
      const average = responses.reduce((sum, r) => sum + r.response, 0) / responses.length;
      insights.averages[category] = Math.round(average * 10) / 10;

      // Trend (compare first half to second half of period)
      if (responses.length >= 4) {
        const sorted = responses.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
        const firstHalf = sorted.slice(0, Math.floor(sorted.length / 2));
        const secondHalf = sorted.slice(Math.floor(sorted.length / 2));
        
        const firstAvg = firstHalf.reduce((sum, r) => sum + r.response, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, r) => sum + r.response, 0) / secondHalf.length;
        
        const difference = secondAvg - firstAvg;
        if (difference > 0.3) {
          insights.trends[category] = 'improving';
        } else if (difference < -0.3) {
          insights.trends[category] = 'declining';
        } else {
          insights.trends[category] = 'stable';
        }
      }
    });

    return insights;
  }

  async triggerPostEventAssessment(userId: string, eventId: string) {
    // For MVP, we'll trigger a simple assessment
    // In the future, this could be more sophisticated based on event analysis
    
    const randomQuestions = WELLNESS_QUESTIONS
      .sort(() => Math.random() - 0.5)
      .slice(0, 2); // Just ask 2 random questions

    return {
      assessmentId: `post_event_${eventId}`,
      questions: randomQuestions,
      triggerType: 'post_event',
      eventId,
    };
  }
}