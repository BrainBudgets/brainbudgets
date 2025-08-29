import { z } from "zod";
import { Prisma } from "@mental-health/database";
import { router, protectedProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";
import { WellnessService } from "../services/wellness";
import { AssessmentService } from "../services/assessment";
import { microAssessmentService } from "../services/microAssessment";
import { clinicalSchedulingService } from "../services/clinicalScheduling";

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
});