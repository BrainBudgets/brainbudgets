import { PrismaClient } from '@mental-health/database';
import { EventAnalysis } from './openai';
import { AIAnalysisCacheService } from './aiAnalysisCache';

export interface WellnessUpdate {
  energy: number;
  mood: number;
  focus: number;
  connection: number;
  balance: number;
}

export class WellnessService {
  private cacheService: AIAnalysisCacheService;

  constructor(private prisma: PrismaClient) {
    this.cacheService = new AIAnalysisCacheService(prisma);
  }

  async updateWellnessState(userId: string, impact: WellnessUpdate): Promise<void> {
    const currentState = await this.prisma.userWellnessState.findUnique({
      where: { userId }
    });

    if (!currentState) {
      // Create initial wellness state
      await this.prisma.userWellnessState.create({
        data: {
          userId,
          energy: Math.max(0, Math.min(100, 50 + impact.energy)),
          mood: Math.max(0, Math.min(100, 50 + impact.mood)),
          focus: Math.max(0, Math.min(100, 50 + impact.focus)),
          connection: Math.max(0, Math.min(100, 50 + impact.connection)),
          balance: Math.max(0, Math.min(100, 50 + impact.balance)),
          lastUpdated: new Date(),
          version: 1,
        }
      });
    } else {
      // Calculate time-based decay toward baseline (50)
      const hoursSinceLastUpdate = (Date.now() - new Date(currentState.lastUpdated).getTime()) / (1000 * 60 * 60);
      const decayRate = Math.pow(0.995, hoursSinceLastUpdate); // 0.5% per hour toward baseline
      const impactFactor = 0.5;  // Stronger impact to make activities more meaningful
      
      // Helper function to decay toward baseline (50)
      const decayTowardBaseline = (currentValue: number) => {
        const baseline = 50;
        return baseline + (currentValue - baseline) * decayRate;
      };
      
      // Apply baseline decay first, then add impact
      await this.prisma.userWellnessState.update({
        where: { userId },
        data: {
          energy: Math.max(0, Math.min(100, 
            decayTowardBaseline(currentState.energy) + impact.energy * impactFactor
          )),
          mood: Math.max(0, Math.min(100,
            decayTowardBaseline(currentState.mood) + impact.mood * impactFactor
          )),
          focus: Math.max(0, Math.min(100,
            decayTowardBaseline(currentState.focus) + impact.focus * impactFactor
          )),
          connection: Math.max(0, Math.min(100,
            decayTowardBaseline(currentState.connection) + impact.connection * impactFactor
          )),
          balance: Math.max(0, Math.min(100,
            decayTowardBaseline(currentState.balance) + impact.balance * impactFactor
          )),
          lastUpdated: new Date(),
          version: currentState.version + 1,
        }
      });
    }
  }

  async processEventAnalysis(eventId: string): Promise<EventAnalysis> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: { user: true }
    });

    if (!event) {
      throw new Error('Event not found');
    }

    // Get current user context
    const userWellnessState = await this.prisma.userWellnessState.findUnique({
      where: { userId: event.userId }
    });

    // Analyze the event (with caching)
    const analysis = await this.cacheService.getOrCreateAnalysis(event.description, {
      currentWellness: userWellnessState
    });

    // Add activity signature to the analysis for granular activity tracking
    const enhancedAnalysis = {
      ...analysis,
      activitySignature: this.createActivitySignature(analysis)
    };

    // Update the event with analysis results
    await this.prisma.event.update({
      where: { id: eventId },
      data: {
        aiAnalysis: enhancedAnalysis as any,
        aiAnalysisVersion: 1,
        aiConfidence: analysis.confidence,
        aiAnalyzedAt: new Date(),
        wellnessImpact: analysis.wellnessImpact,
        impactVersion: 1,
        contextSnapshot: userWellnessState as any,
        category: analysis.category,
        tags: analysis.suggestedTags,
        // Legacy fields for compatibility
        evaluated: true,
        evaluation: analysis as any,
        evaluatedAt: new Date(),
      }
    });

    // Update user's wellness state
    await this.updateWellnessState(event.userId, analysis.wellnessImpact);
    
    // Return the analysis for the micro-assessment trigger check
    return enhancedAnalysis;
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

  async getUserWellnessState(userId: string) {
    const state = await this.prisma.userWellnessState.findUnique({
      where: { userId }
    });

    if (!state) {
      // Return default state if none exists
      return {
        energy: 50,
        mood: 50,
        focus: 50,
        connection: 50,
        balance: 50,
        lastUpdated: new Date(),
        version: 0,
      };
    }

    return state;
  }

  async getWellnessHistory(userId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const events = await this.prisma.event.findMany({
      where: {
        userId,
        aiAnalyzedAt: { 
          gte: startDate,
          not: null 
        }
      },
      orderBy: { timestamp: 'asc' },
      select: {
        id: true,
        description: true,
        timestamp: true,
        category: true,
        wellnessImpact: true,
        aiConfidence: true,
      }
    });

    return events;
  }

  async getCombinedWellnessHistory(userId: string, days: number = 30) {
    try {
      console.log('🔍 getCombinedWellnessHistory called for user:', userId, 'days:', days);
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      console.log('📅 Looking for data since:', startDate);

      // First, get the original wellness history (we know this works)
      const events = await this.getWellnessHistory(userId, days);
      console.log('📊 Found', events.length, 'events from getWellnessHistory');

      // Get micro assessment calibrations with basic query
      console.log('🎯 Querying assessments...');
      const assessments = await this.prisma.wellnessAssessment.findMany({
        where: {
          userId,
          createdAt: { gte: startDate }
        }
      });
      console.log('📊 Found', assessments.length, 'assessments');

      // Combine and format both types of history  
      const combinedHistory: any[] = [];

      // Add activity events (convert from original format)
      events.forEach(event => {
        if (event.wellnessImpact && typeof event.wellnessImpact === 'object') {
          Object.keys(event.wellnessImpact).forEach(category => {
            const impact = (event.wellnessImpact as any)[category];
            if (impact !== undefined && impact !== 0) {
              combinedHistory.push({
                id: `event-${event.id}-${category}`,
                type: 'activity',
                description: event.description,
                timestamp: event.timestamp,
                category,
                impact,
                confidence: event.aiConfidence,
                eventCategory: event.category,
              });
            }
          });
        }
      });

      // Add assessment calibrations
      assessments.forEach(assessment => {
        const targetValue = (assessment.response - 1) * 25;
        
        combinedHistory.push({
          id: `assessment-${assessment.id}`,
          type: 'calibration', 
          description: `Self-assessment: ${assessment.question}`,
          timestamp: assessment.createdAt,
          category: assessment.category,
          impact: `calibration-${targetValue}`,
          confidence: 1.0,
          response: assessment.response,
          triggerType: assessment.triggerType,
        });
      });

      // Sort by timestamp, most recent first
      combinedHistory.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      console.log('✅ Returning', combinedHistory.length, 'combined history items');
      return combinedHistory;
    } catch (error) {
      console.error('❌ Error in getCombinedWellnessHistory:', error);
      // Fallback to just the wellness history if combined fails
      return await this.getWellnessHistory(userId, days);
    }
  }

  async calibrateWithAssessment(
    userId: string,
    responses: Array<{
      questionId: string;
      response: number; // 1-5 scale
      category: 'energy' | 'mood' | 'focus' | 'connection' | 'balance';
    }>
  ): Promise<void> {
    const currentState = await this.prisma.userWellnessState.findUnique({
      where: { userId }
    });

    if (!currentState) {
      // Create initial state if none exists
      const initialImpact: WellnessUpdate = {
        energy: 0,
        mood: 0,
        focus: 0,
        connection: 0,
        balance: 0
      };

      // Set initial values based on assessment responses
      responses.forEach(response => {
        // Convert 1-5 scale to 0-100 scale: (response - 1) * 25 = 0, 25, 50, 75, 100
        const wellnessValue = (response.response - 1) * 25;
        initialImpact[response.category] = wellnessValue;
      });

      await this.prisma.userWellnessState.create({
        data: {
          userId,
          energy: Math.max(0, Math.min(100, 50 + initialImpact.energy)),
          mood: Math.max(0, Math.min(100, 50 + initialImpact.mood)),
          focus: Math.max(0, Math.min(100, 50 + initialImpact.focus)),
          connection: Math.max(0, Math.min(100, 50 + initialImpact.connection)),
          balance: Math.max(0, Math.min(100, 50 + initialImpact.balance)),
          lastUpdated: new Date(),
          version: 1,
        }
      });
    } else {
      // Calibrate existing state
      const calibrationFactor = 0.3; // How much to adjust toward the self-reported value
      const updates: any = {};

      responses.forEach(response => {
        // Convert 1-5 scale to 0-100 scale
        const selfReportedValue = (response.response - 1) * 25;
        const currentValue = currentState[response.category] as number;
        
        // Blend current calculated value with self-reported value
        // This acts as a calibration that pulls the calculated score toward reality
        const calibratedValue = currentValue + (selfReportedValue - currentValue) * calibrationFactor;
        
        updates[response.category] = Math.max(0, Math.min(100, calibratedValue));
      });

      await this.prisma.userWellnessState.update({
        where: { userId },
        data: {
          ...updates,
          lastUpdated: new Date(),
          version: currentState.version + 1,
        }
      });
    }
  }
}