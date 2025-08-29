import { PrismaClient } from '@prisma/client';
import { 
  PAQ9Assessment, 
  GAD7Assessment, 
  ClinicalAssessmentSummary,
  calculatePAQ9Score,
  calculateGAD7Score 
} from '../types/assessments';

export class AssessmentService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async submitPAQ9Assessment(
    userId: string, 
    responses: PAQ9Assessment['responses']
  ): Promise<any> {
    const { total, severity } = calculatePAQ9Score(responses);
    
    const assessment = await this.prisma.pAQ9Assessment.create({
      data: {
        userId,
        responses,
        totalScore: total,
        severity,
        timestamp: new Date(),
      }
    });

    // Update user risk level based on assessment
    await this.updateUserRiskLevel(userId);
    
    return assessment;
  }

  async submitGAD7Assessment(
    userId: string, 
    responses: GAD7Assessment['responses']
  ): Promise<any> {
    const { total, severity } = calculateGAD7Score(responses);
    
    const assessment = await this.prisma.gAD7Assessment.create({
      data: {
        userId,
        responses,
        totalScore: total,
        severity,
        timestamp: new Date(),
      }
    });

    // Update user risk level based on assessment
    await this.updateUserRiskLevel(userId);
    
    return assessment;
  }

  async getAssessmentSummary(userId: string): Promise<any> {
    const [latestPAQ9, latestGAD7, paq9History, gad7History] = await Promise.all([
      this.prisma.pAQ9Assessment.findFirst({
        where: { userId },
        orderBy: { timestamp: 'desc' }
      }),
      this.prisma.gAD7Assessment.findFirst({
        where: { userId },
        orderBy: { timestamp: 'desc' }
      }),
      this.prisma.pAQ9Assessment.findMany({
        where: { userId },
        orderBy: { timestamp: 'desc' },
        take: 10
      }),
      this.prisma.gAD7Assessment.findMany({
        where: { userId },
        orderBy: { timestamp: 'desc' },
        take: 10
      })
    ]);

    const riskLevel = this.calculateRiskLevel(latestPAQ9 as any, latestGAD7 as any);
    const recommendations = this.generateRecommendations(riskLevel, latestPAQ9 as any, latestGAD7 as any);

    return {
      userId,
      latestPAQ9,
      latestGAD7,
      assessmentHistory: {
        paq9: paq9History,
        gad7: gad7History
      },
      riskLevel,
      recommendations
    };
  }

  private calculateRiskLevel(
    latestPAQ9?: any | null, 
    latestGAD7?: any | null
  ): 'low' | 'moderate' | 'high' {
    const paq9Risk = latestPAQ9 ? this.getPAQ9RiskLevel(latestPAQ9.severity) : 0;
    const gad7Risk = latestGAD7 ? this.getGAD7RiskLevel(latestGAD7.severity) : 0;
    
    const maxRisk = Math.max(paq9Risk, gad7Risk);
    
    if (maxRisk >= 3) return 'high';
    if (maxRisk >= 2) return 'moderate';
    return 'low';
  }

  private getPAQ9RiskLevel(severity: PAQ9Assessment['severity']): number {
    switch (severity) {
      case 'none': return 0;
      case 'mild': return 1;
      case 'moderate': return 2;
      case 'moderately-severe': return 3;
      case 'severe': return 4;
    }
  }

  private getGAD7RiskLevel(severity: GAD7Assessment['severity']): number {
    switch (severity) {
      case 'none': return 0;
      case 'mild': return 1;
      case 'moderate': return 2;
      case 'severe': return 3;
    }
  }

  private generateRecommendations(
    riskLevel: 'low' | 'moderate' | 'high',
    latestPAQ9?: any | null,
    latestGAD7?: any | null
  ): string[] {
    const recommendations: string[] = [];

    // High-risk recommendations
    if (riskLevel === 'high') {
      recommendations.push('Consider speaking with a mental health professional');
      recommendations.push('Contact crisis support if you\'re having thoughts of self-harm');
      
      if (latestPAQ9?.severity === 'severe') {
        recommendations.push('Monitor mood changes and sleep patterns closely');
        recommendations.push('Maintain regular daily routines and social connections');
      }
      
      if (latestGAD7?.severity === 'severe') {
        recommendations.push('Practice anxiety management techniques (deep breathing, progressive muscle relaxation)');
        recommendations.push('Limit caffeine and establish consistent sleep schedule');
      }
    }

    // Moderate-risk recommendations
    else if (riskLevel === 'moderate') {
      recommendations.push('Consider therapy or counseling support');
      recommendations.push('Practice regular self-care and stress management');
      
      if (latestPAQ9 && latestPAQ9.severity !== 'none') {
        recommendations.push('Engage in regular physical activity and social activities');
        recommendations.push('Monitor mood patterns and identify triggers');
      }
      
      if (latestGAD7 && latestGAD7.severity !== 'none') {
        recommendations.push('Practice mindfulness and relaxation techniques');
        recommendations.push('Consider anxiety management strategies');
      }
    }

    // Low-risk recommendations
    else {
      recommendations.push('Continue maintaining healthy lifestyle habits');
      recommendations.push('Regular check-ins with your wellness tracking');
      recommendations.push('Stay connected with support network');
    }

    return recommendations;
  }

  private async updateUserRiskLevel(userId: string): Promise<void> {
    const summary = await this.getAssessmentSummary(userId);
    
    // Update user profile with current risk level
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        riskLevel: summary.riskLevel,
        lastAssessment: new Date(),
      }
    });
  }

  async shouldPromptAssessment(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { lastAssessment: true }
    });

    if (!user?.lastAssessment) return true;

    // Prompt assessment every 2 weeks for moderate/high risk, monthly for low risk
    const daysSinceAssessment = Math.floor(
      (Date.now() - user.lastAssessment.getTime()) / (1000 * 60 * 60 * 24)
    );

    // For now, prompt every 14 days (can be made dynamic based on risk level)
    return daysSinceAssessment >= 14;
  }
}