import { z } from "zod";
import { router, protectedProcedure } from "../trpc";
import { AssessmentService } from "../services/assessments";

const PAQ9ResponseSchema = z.object({
  q1: z.number().min(0).max(3),
  q2: z.number().min(0).max(3),
  q3: z.number().min(0).max(3),
  q4: z.number().min(0).max(3),
  q5: z.number().min(0).max(3),
  q6: z.number().min(0).max(3),
  q7: z.number().min(0).max(3),
  q8: z.number().min(0).max(3),
  q9: z.number().min(0).max(3),
});

const GAD7ResponseSchema = z.object({
  q1: z.number().min(0).max(3),
  q2: z.number().min(0).max(3),
  q3: z.number().min(0).max(3),
  q4: z.number().min(0).max(3),
  q5: z.number().min(0).max(3),
  q6: z.number().min(0).max(3),
  q7: z.number().min(0).max(3),
});

export const assessmentRouter = router({
  submitPAQ9: protectedProcedure
    .input(PAQ9ResponseSchema)
    .mutation(async ({ ctx, input }) => {
      console.log('PAQ9 submission received for user:', ctx.user.id, 'input:', input);
      const assessmentService = new AssessmentService(ctx.prisma);
      const result = await assessmentService.submitPAQ9Assessment(ctx.user.id, input);
      console.log('PAQ9 submission result:', result);
      return result;
    }),

  submitGAD7: protectedProcedure
    .input(GAD7ResponseSchema)
    .mutation(async ({ ctx, input }) => {
      const assessmentService = new AssessmentService(ctx.prisma);
      return assessmentService.submitGAD7Assessment(ctx.user.id, input);
    }),

  getAssessmentSummary: protectedProcedure
    .query(async ({ ctx }) => {
      const assessmentService = new AssessmentService(ctx.prisma);
      return assessmentService.getAssessmentSummary(ctx.user.id);
    }),

  shouldPromptAssessment: protectedProcedure
    .query(async ({ ctx }) => {
      const assessmentService = new AssessmentService(ctx.prisma);
      return {
        shouldPrompt: await assessmentService.shouldPromptAssessment(ctx.user.id)
      };
    }),

  getAssessmentAnalytics: protectedProcedure
    .input(z.object({ days: z.number().optional().default(30) }))
    .query(async ({ ctx, input }) => {
      // This would be for assessment analytics - placeholder for now
      return {
        totalAssessments: 0,
        averageScores: {},
        trends: {}
      };
    }),
});