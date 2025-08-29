import { z } from "zod";
import { router, protectedProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";
import { AssessmentType } from "@mental-health/database";

export const patientRouter = router({
  createMoodEntry: protectedProcedure
    .input(
      z.object({
        mood: z.number().min(1).max(10),
        notes: z.string().optional(),
        activities: z.array(z.string()).optional(),
        symptoms: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const patient = await ctx.prisma.patient.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!patient) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Patient profile not found",
        });
      }

      return await ctx.prisma.moodEntry.create({
        data: {
          patientId: patient.id,
          mood: input.mood,
          notes: input.notes,
          activities: input.activities || [],
          symptoms: input.symptoms || [],
        },
      });
    }),

  getMoodEntries: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(30),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const patient = await ctx.prisma.patient.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!patient) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Patient profile not found",
        });
      }

      return await ctx.prisma.moodEntry.findMany({
        where: { patientId: patient.id },
        orderBy: { createdAt: "desc" },
        take: input.limit,
        skip: input.offset,
      });
    }),

  submitAssessment: protectedProcedure
    .input(
      z.object({
        type: z.nativeEnum(AssessmentType),
        questions: z.array(z.any()),
        responses: z.array(z.any()),
        score: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const patient = await ctx.prisma.patient.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!patient) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Patient profile not found",
        });
      }

      return await ctx.prisma.assessment.create({
        data: {
          patientId: patient.id,
          type: input.type,
          questions: input.questions,
          responses: input.responses,
          score: input.score,
          completedAt: new Date(),
        },
      });
    }),

  getAssessments: protectedProcedure.query(async ({ ctx }) => {
    const patient = await ctx.prisma.patient.findUnique({
      where: { userId: ctx.user.id },
    });

    if (!patient) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Patient profile not found",
      });
    }

    return await ctx.prisma.assessment.findMany({
      where: { patientId: patient.id },
      orderBy: { createdAt: "desc" },
    });
  }),

  getAppointments: protectedProcedure.query(async ({ ctx }) => {
    const patient = await ctx.prisma.patient.findUnique({
      where: { userId: ctx.user.id },
    });

    if (!patient) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Patient profile not found",
      });
    }

    return await ctx.prisma.appointment.findMany({
      where: { patientId: patient.id },
      include: {
        therapist: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: { scheduledAt: "asc" },
    });
  }),
});