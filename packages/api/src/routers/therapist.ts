import { z } from "zod";
import { router, therapistProcedure } from "../trpc";
import { AppointmentStatus } from "@mental-health/database";

export const therapistRouter = router({
  getPatients: therapistProcedure.query(async ({ ctx }) => {
    const therapist = await ctx.prisma.therapist.findUnique({
      where: { userId: ctx.user.id },
      include: {
        patients: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
              },
            },
            assessments: {
              orderBy: { createdAt: "desc" },
              take: 1,
            },
            moodEntries: {
              orderBy: { createdAt: "desc" },
              take: 7,
            },
          },
        },
      },
    });

    return therapist?.patients || [];
  }),

  getPatient: therapistProcedure
    .input(z.object({ patientId: z.string() }))
    .query(async ({ ctx, input }) => {
      const patient = await ctx.prisma.patient.findUnique({
        where: { id: input.patientId },
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
          assessments: {
            orderBy: { createdAt: "desc" },
          },
          moodEntries: {
            orderBy: { createdAt: "desc" },
            take: 30,
          },
          appointments: {
            where: {
              therapist: {
                userId: ctx.user.id,
              },
            },
            orderBy: { scheduledAt: "desc" },
          },
        },
      });

      return patient;
    }),

  createAppointment: therapistProcedure
    .input(
      z.object({
        patientId: z.string(),
        scheduledAt: z.date(),
        duration: z.number().min(15).max(180),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const therapist = await ctx.prisma.therapist.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!therapist) {
        throw new Error("Therapist profile not found");
      }

      return await ctx.prisma.appointment.create({
        data: {
          patientId: input.patientId,
          therapistId: therapist.id,
          scheduledAt: input.scheduledAt,
          duration: input.duration,
          status: AppointmentStatus.SCHEDULED,
          notes: input.notes,
        },
      });
    }),

  updateAppointment: therapistProcedure
    .input(
      z.object({
        appointmentId: z.string(),
        status: z.nativeEnum(AppointmentStatus).optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.prisma.appointment.update({
        where: { id: input.appointmentId },
        data: {
          status: input.status,
          notes: input.notes,
        },
      });
    }),

  getAppointments: therapistProcedure.query(async ({ ctx }) => {
    const therapist = await ctx.prisma.therapist.findUnique({
      where: { userId: ctx.user.id },
    });

    if (!therapist) {
      throw new Error("Therapist profile not found");
    }

    return await ctx.prisma.appointment.findMany({
      where: { therapistId: therapist.id },
      include: {
        patient: {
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

  updateProfile: therapistProcedure
    .input(
      z.object({
        license: z.string().optional(),
        specialties: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.prisma.therapist.update({
        where: { userId: ctx.user.id },
        data: {
          license: input.license,
          specialties: input.specialties,
        },
      });
    }),
});