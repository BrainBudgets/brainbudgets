import { z } from "zod";
import { Prisma } from "@mental-health/database";
import { router, protectedProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";
import { WellnessService } from "../services/wellness";
import { AssessmentService } from "../services/assessment";
import { microAssessmentService } from "../services/microAssessment";
import { clinicalSchedulingService } from "../services/clinicalScheduling";
import { aiAnalysisCacheService } from "../services/aiAnalysisCache";

// Helper functions for tag analytics
function calculateTagImpactScore(impactPattern: { positive: number; negative: number; neutral: number }): number {
  const total = impactPattern.positive + impactPattern.negative + impactPattern.neutral;
  if (total === 0) return 0;
  return (impactPattern.positive - impactPattern.negative) / total;
}

function average(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  return numbers.reduce((sum, num) => sum + num, 0) / numbers.length;
}

export const eventRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        description: z.string().min(1, "Event description is required"),
        timestamp: z.union([z.date(), z.string().transform((str) => new Date(str))]).optional(),
        category: z.string().optional(),
        tags: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      console.log('📝 Event creation endpoint called with:', input);
      
      const event = await ctx.prisma.event.create({
        data: {
          userId: ctx.user.id,
          description: input.description,
          timestamp: input.timestamp || new Date(),
          category: input.category,
          tags: input.tags || [],
          evaluated: false,
        },
      });

      // Trigger AI analysis in background (don't await to avoid blocking)
      const wellnessService = new WellnessService(ctx.prisma);
      console.log('🚀 Starting background event analysis for event:', event.id);
      
      wellnessService.processEventAnalysis(event.id).then(async (analysisResult) => {
        console.log('✅ AI analysis completed, result:', JSON.stringify(analysisResult, null, 2));
        
        // After AI analysis, check for micro-assessment triggers
        try {
          console.log('🎯 Checking for micro-assessment triggers...');
          const trigger = await microAssessmentService.checkForAssessmentTrigger(
            ctx.user.id,
            event.id,
            analysisResult
          );
          
          console.log('🎯 Trigger result:', trigger);
          
          if (trigger.shouldTrigger) {
            console.log('✅ Creating assessment trigger...');
            const createdTrigger = await microAssessmentService.createAssessmentTrigger(
              ctx.user.id,
              trigger,
              event.id
            );
            console.log('✅ Assessment trigger created:', createdTrigger);
          } else {
            console.log('❌ No trigger created, reason:', trigger.reason);
          }
        } catch (error) {
          console.error('❌ Micro-assessment trigger creation failed:', error);
        }
      }).catch(error => {
        console.error('❌ Event analysis failed:', error);
      });

      return event;
    }),

  getMyEvents: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
        includeEvaluated: z.boolean().default(true),
      })
    )
    .query(async ({ ctx, input }) => {
      const whereClause: any = {
        userId: ctx.user.id,
      };

      if (!input.includeEvaluated) {
        whereClause.evaluated = false;
      }

      const events = await ctx.prisma.event.findMany({
        where: whereClause,
        orderBy: { timestamp: "desc" },
        take: input.limit,
        skip: input.offset,
        select: {
          id: true,
          description: true,
          timestamp: true,
          category: true,
          tags: true,
          evaluated: true,
          evaluation: true,
          evaluatedAt: true,
          aiAnalysis: true,
          aiAnalysisVersion: true,
          aiConfidence: true,
          aiAnalyzedAt: true,
          wellnessImpact: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return events;
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const event = await ctx.prisma.event.findFirst({
        where: {
          id: input.id,
          userId: ctx.user.id, // Ensure user owns this event
        },
      });

      if (!event) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Event not found",
        });
      }

      return event;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        description: z.string().optional(),
        category: z.string().optional(),
        tags: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existingEvent = await ctx.prisma.event.findFirst({
        where: {
          id: input.id,
          userId: ctx.user.id,
        },
      });

      if (!existingEvent) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Event not found",
        });
      }

      const updatedEvent = await ctx.prisma.event.update({
        where: { id: input.id },
        data: {
          description: input.description,
          category: input.category,
          tags: input.tags,
          // Reset evaluation if content changed
          ...(input.description && {
            evaluated: false,
            evaluation: Prisma.JsonNull,
            evaluatedAt: null,
            aiAnalysis: Prisma.JsonNull,
            aiAnalysisVersion: null,
            aiConfidence: null,
            aiAnalyzedAt: null,
            wellnessImpact: Prisma.JsonNull,
          }),
        },
      });

      // Re-trigger AI evaluation if content changed
      if (input.description && input.description !== existingEvent.description) {
        const wellnessService = new WellnessService(ctx.prisma);
        wellnessService.processEventAnalysis(updatedEvent.id).catch(error => {
          console.error('Event re-analysis failed:', error);
        });
      }

      return updatedEvent;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const event = await ctx.prisma.event.findFirst({
        where: {
          id: input.id,
          userId: ctx.user.id,
        },
      });

      if (!event) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Event not found",
        });
      }

      await ctx.prisma.event.delete({
        where: { id: input.id },
      });

      return { success: true };
    }),

  getStats: protectedProcedure.query(async ({ ctx }) => {
    const [totalEvents, evaluatedEvents, recentEvents] = await Promise.all([
      ctx.prisma.event.count({
        where: { userId: ctx.user.id },
      }),
      ctx.prisma.event.count({
        where: { userId: ctx.user.id, evaluated: true },
      }),
      ctx.prisma.event.count({
        where: {
          userId: ctx.user.id,
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
          },
        },
      }),
    ]);

    return {
      totalEvents,
      evaluatedEvents,
      pendingEvaluation: totalEvents - evaluatedEvents,
      recentEvents,
    };
  }),

  getWellnessState: protectedProcedure.query(async ({ ctx }) => {
    const wellnessService = new WellnessService(ctx.prisma);
    return wellnessService.getUserWellnessState(ctx.user.id);
  }),

  getWellnessHistory: protectedProcedure
    .input(z.object({ days: z.number().min(1).max(365).default(30) }))
    .query(async ({ ctx, input }) => {
      const wellnessService = new WellnessService(ctx.prisma);
      return wellnessService.getWellnessHistory(ctx.user.id, input.days);
    }),

  triggerAssessment: protectedProcedure
    .input(z.object({ eventId: z.string() }))
    .query(async ({ ctx, input }) => {
      const assessmentService = new AssessmentService(ctx.prisma);
      return assessmentService.triggerPostEventAssessment(ctx.user.id, input.eventId);
    }),

  // Micro-Assessment endpoints
  getPendingMicroAssessments: protectedProcedure
    .query(async ({ ctx }) => {
      return microAssessmentService.getPendingAssessments(ctx.user.id);
    }),

  respondToMicroAssessment: protectedProcedure
    .input(z.object({
      triggerId: z.string(),
      numericResponse: z.number().min(1).max(5),
      responseLabel: z.string(),
      actualImpact: z.number().min(-5).max(5),
      confidence: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      return microAssessmentService.recordResponse(ctx.user.id, input.triggerId, {
        numericResponse: input.numericResponse,
        responseLabel: input.responseLabel,
        actualImpact: input.actualImpact,
        confidence: input.confidence,
        notes: input.notes,
      });
    }),

  // Clinical Assessment Scheduling endpoints
  createClinicalSchedule: protectedProcedure
    .input(z.object({
      patientUserId: z.string(),
      assessmentType: z.enum(['PAQ9', 'GAD7', 'COMBINED']),
      frequencyDays: z.number().min(7).max(365),
      validityPeriodDays: z.number().min(7).max(30).optional(),
      distributionStrategy: z.enum(['even', 'front_loaded', 'therapist_specified']).optional(),
      targetQuestionsPerWeek: z.number().min(1).max(10).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify user is a therapist (this would need role checking in real implementation)
      return clinicalSchedulingService.createSchedule(
        input.patientUserId,
        ctx.user.id, // therapist ID
        input.assessmentType,
        input.frequencyDays,
        {
          validityPeriodDays: input.validityPeriodDays,
          distributionStrategy: input.distributionStrategy,
          targetQuestionsPerWeek: input.targetQuestionsPerWeek,
        }
      );
    }),

  getClinicalAssessmentHistory: protectedProcedure
    .input(z.object({
      assessmentType: z.enum(['PAQ9', 'GAD7', 'COMBINED']).optional(),
    }))
    .query(async ({ ctx, input }) => {
      return clinicalSchedulingService.getAssessmentHistory(ctx.user.id, input.assessmentType);
    }),

  checkQuestionStaleness: protectedProcedure
    .mutation(async ({ ctx }) => {
      return clinicalSchedulingService.checkQuestionStaleness(ctx.user.id);
    }),

  getActivityStats: protectedProcedure
    .input(z.object({
      activitySignature: z.string().optional(),
      activityType: z.string().optional(), // Keep for backward compatibility
      timeframe: z.enum(['week', 'month', 'year', 'all']).default('all')
    }))
    .query(async ({ ctx, input }) => {
      const { activitySignature, activityType, timeframe } = input;
      
      // Use activitySignature if provided, otherwise fall back to activityType
      const searchKey = activitySignature || activityType;
      const searchPath = activitySignature ? ['activitySignature'] : ['activityType'];
      
      // Calculate date range
      let startDate: Date | undefined;
      const now = new Date();
      
      switch (timeframe) {
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        case 'year':
          startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          break;
        // 'all' uses undefined startDate
      }

      const whereClause: any = {
        userId: ctx.user.id,
        aiAnalysis: {
          path: searchPath,
          equals: searchKey
        }
      };

      if (startDate) {
        whereClause.timestamp = { gte: startDate };
      }

      const [totalCount, events] = await Promise.all([
        ctx.prisma.event.count({ where: whereClause }),
        ctx.prisma.event.findMany({
          where: whereClause,
          select: {
            id: true,
            description: true,
            timestamp: true,
            category: true,
            createdAt: true
          },
          orderBy: { timestamp: 'desc' }
        })
      ]);

      // Group events by date for calendar view
      const eventsByDate: Record<string, number> = {};
      events.forEach(event => {
        const dateKey = event.timestamp.toISOString().split('T')[0];
        eventsByDate[dateKey] = (eventsByDate[dateKey] || 0) + 1;
      });

      return {
        totalCount,
        timeframeCount: events.length,
        activityType: activityType || 'unknown', 
        activitySignature: activitySignature || 'unknown',
        searchKey,
        timeframe,
        eventsByDate,
        recentEvents: events.slice(0, 10) // Last 10 for quick reference
      };
    }),

  // AI Cache Management Endpoints
  getCacheStats: protectedProcedure
    .query(async ({ ctx }) => {
      // Only allow admin users to view cache stats (you might want to add role checking)
      return aiAnalysisCacheService.getCacheStats();
    }),

  cleanupCache: protectedProcedure
    .mutation(async ({ ctx }) => {
      // Only allow admin users to cleanup cache (you might want to add role checking)
      await aiAnalysisCacheService.cleanupCache();
      return { success: true, message: 'Cache cleanup completed' };
    }),

  // Tag Analytics Endpoints
  getTagInsights: protectedProcedure
    .input(z.object({ 
      days: z.number().min(1).max(365).default(30),
      limit: z.number().min(5).max(50).default(20) 
    }))
    .query(async ({ ctx, input }) => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      // Get events with tags from the time period
      const events = await ctx.prisma.event.findMany({
        where: {
          userId: ctx.user.id,
          createdAt: { gte: startDate },
          tags: {
            isEmpty: false
          }
        },
        select: {
          tags: true,
          category: true,
          wellnessImpact: true,
          aiConfidence: true,
          createdAt: true
        }
      });

      // Analyze tag patterns
      const tagFrequency: Record<string, number> = {};
      const tagImpacts: Record<string, { positive: number; negative: number; neutral: number }> = {};
      const tagsByCategory: Record<string, string[]> = {};
      
      events.forEach(event => {
        if (!event.tags) return;
        
        const tags = Array.isArray(event.tags) ? event.tags : [];
        const category = event.category || 'other';
        
        tags.forEach(tag => {
          // Track frequency
          tagFrequency[tag] = (tagFrequency[tag] || 0) + 1;
          
          // Track impact patterns
          if (!tagImpacts[tag]) {
            tagImpacts[tag] = { positive: 0, negative: 0, neutral: 0 };
          }
          
          if (event.wellnessImpact) {
            const impact = event.wellnessImpact as any;
            const totalImpact = Object.values(impact).reduce((sum: number, val: any) => sum + (val || 0), 0) / Object.keys(impact).length;
            
            if (totalImpact > 2) tagImpacts[tag].positive++;
            else if (totalImpact < -2) tagImpacts[tag].negative++;
            else tagImpacts[tag].neutral++;
          }
          
          // Track by category
          if (!tagsByCategory[category]) tagsByCategory[category] = [];
          tagsByCategory[category].push(tag);
        });
      });

      // Sort tags by frequency and get top ones
      const topTags = Object.entries(tagFrequency)
        .sort(([,a], [,b]) => b - a)
        .slice(0, input.limit)
        .map(([tag, count]) => ({
          tag,
          count,
          impactPattern: tagImpacts[tag] || { positive: 0, negative: 0, neutral: 0 },
          impactScore: calculateTagImpactScore(tagImpacts[tag] || { positive: 0, negative: 0, neutral: 0 })
        }));

      // Clean up category tags (remove duplicates)
      const categoryTags = Object.fromEntries(
        Object.entries(tagsByCategory).map(([category, tags]) => [
          category,
          [...new Set(tags)].slice(0, 10) // Top 10 unique tags per category
        ])
      );

      return {
        topTags,
        categoryTags,
        totalEvents: events.length,
        timeframe: input.days,
        totalUniqueTags: Object.keys(tagFrequency).length
      };
    }),

  getTagWellnessCorrelations: protectedProcedure
    .input(z.object({ 
      days: z.number().min(7).max(90).default(30) 
    }))
    .query(async ({ ctx, input }) => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const events = await ctx.prisma.event.findMany({
        where: {
          userId: ctx.user.id,
          createdAt: { gte: startDate },
          wellnessImpact: { not: Prisma.JsonNull },
          tags: {
            isEmpty: false
          }
        },
        select: {
          tags: true,
          wellnessImpact: true,
          aiConfidence: true
        }
      });

      // Calculate correlations between tags and wellness dimensions
      const tagWellnessData: Record<string, {
        energy: number[];
        mood: number[];
        focus: number[];
        connection: number[];
        balance: number[];
        count: number;
      }> = {};

      events.forEach(event => {
        if (!event.tags || !event.wellnessImpact) return;
        
        const tags = Array.isArray(event.tags) ? event.tags : [];
        const impact = event.wellnessImpact as any;
        
        tags.forEach(tag => {
          if (!tagWellnessData[tag]) {
            tagWellnessData[tag] = {
              energy: [], mood: [], focus: [], connection: [], balance: [], count: 0
            };
          }
          
          tagWellnessData[tag].energy.push(impact.energy || 0);
          tagWellnessData[tag].mood.push(impact.mood || 0);
          tagWellnessData[tag].focus.push(impact.focus || 0);
          tagWellnessData[tag].connection.push(impact.connection || 0);
          tagWellnessData[tag].balance.push(impact.balance || 0);
          tagWellnessData[tag].count++;
        });
      });

      // Calculate averages and filter for meaningful data
      const correlations = Object.entries(tagWellnessData)
        .filter(([, data]) => data.count >= 2) // At least 2 occurrences
        .map(([tag, data]) => ({
          tag,
          averageImpact: {
            energy: average(data.energy),
            mood: average(data.mood),
            focus: average(data.focus),
            connection: average(data.connection),
            balance: average(data.balance)
          },
          occurrences: data.count,
          confidence: Math.min(data.count / 5, 1) // Confidence increases with more data
        }))
        .sort((a, b) => b.occurrences - a.occurrences);

      return correlations;
    }),
});