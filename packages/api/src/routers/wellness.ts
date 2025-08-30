import { z } from "zod";
import { router, protectedProcedure } from "../trpc";
import { AssessmentService } from "../services/assessment";
import { WellnessService } from "../services/wellness";

export const wellnessRouter = router({
  submitAssessment: protectedProcedure
    .input(
      z.object({
        eventId: z.string().optional(),
        responses: z.array(
          z.object({
            questionId: z.string(),
            response: z.number().min(1).max(5),
          })
        ),
        triggerType: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const assessmentService = new AssessmentService(ctx.prisma);
      return assessmentService.createWellnessAssessment(
        ctx.user.id,
        input.eventId || null,
        input.responses,
        input.triggerType
      );
    }),

  getAssessments: protectedProcedure
    .input(
      z.object({
        eventId: z.string().optional(),
        category: z.string().optional(),
        limit: z.number().min(1).max(100).default(20),
        days: z.number().min(1).max(365).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const assessmentService = new AssessmentService(ctx.prisma);
      return assessmentService.getWellnessAssessments(ctx.user.id, input);
    }),

  getInsights: protectedProcedure
    .input(z.object({ days: z.number().min(1).max(365).default(7) }))
    .query(async ({ ctx, input }) => {
      const assessmentService = new AssessmentService(ctx.prisma);
      return assessmentService.getWellnessInsights(ctx.user.id, input.days);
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

  getCombinedWellnessHistory: protectedProcedure
    .input(z.object({ days: z.number().min(1).max(365).default(30) }))
    .query(async ({ ctx, input }) => {
      const wellnessService = new WellnessService(ctx.prisma);
      return wellnessService.getCombinedWellnessHistory(ctx.user.id, input.days);
    }),

  getMicroAssessments: protectedProcedure
    .input(z.object({ 
      category: z.string().optional(),
      limit: z.number().min(1).max(100).default(50),
      days: z.number().min(1).max(365).default(30),
    }))
    .query(async ({ ctx, input }) => {
      console.log('getMicroAssessments called for user:', ctx.user?.id || 'NO USER');
      
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const where: any = { 
        userId: ctx.user.id,
        createdAt: { gte: startDate }
      };

      if (input.category) {
        where.question = {
          category: input.category
        };
      }

      const microResponses = await ctx.prisma.microAssessmentResponse.findMany({
        where,
        include: {
          question: true
        },
        orderBy: { createdAt: 'desc' },
        take: input.limit,
      });
      
      console.log('Found micro responses:', microResponses.length);
      if (microResponses.length > 0) {
        console.log('First response has wellnessStateSnapshot:', !!microResponses[0].wellnessStateSnapshot);
      }

      // Transform micro assessment responses to match wellness assessment format
      const transformed = microResponses.map(response => {
        console.log('Transforming response:', response.id);
        console.log('Has wellnessStateSnapshot:', !!response.wellnessStateSnapshot);
        
        return {
          id: response.id,
          userId: response.userId,
          question: response.question?.questionText || 'Unknown question',
          response: response.numericResponse,
          category: response.question?.category || 'unknown',
          triggerType: 'micro_assessment',
          createdAt: response.createdAt,
          wellnessSnapshot: response.wellnessStateSnapshot, // Include the snapshot for accurate impact calculation
        };
      });
      
      console.log('Returning transformed responses:', transformed.length);
      return transformed;
    }),

  resetWellnessValues: protectedProcedure
    .mutation(async ({ ctx }) => {
      console.log('🔄 Resetting wellness values to 50 for user:', ctx.user.id);
      
      // Reset the user's wellness state to baseline (50 for all values)
      const resetValues = {
        mood: 50,
        energy: 50, 
        focus: 50,
        connection: 50,
        balance: 50
      };

      const wellnessState = await ctx.prisma.userWellnessState.upsert({
        where: { userId: ctx.user.id },
        create: {
          userId: ctx.user.id,
          ...resetValues,
        },
        update: {
          ...resetValues,
        },
      });

      console.log('✅ Wellness values reset successfully:', resetValues);
      return { success: true, wellnessState };
    }),
});