import { initTRPC, TRPCError } from "@trpc/server";
// import superjson from "superjson";
import { type Context } from "./context";

const t = initTRPC.context<Context>().create({
  // transformer: superjson,
  errorFormatter({ shape }) {
    return shape;
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

const isAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.user || !ctx.user.id) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({
    ctx: {
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(isAuthed);

const isTherapist = t.middleware(({ ctx, next }) => {
  if (!ctx.user || ctx.user.role !== "THERAPIST") {
    throw new TRPCError({ 
      code: "FORBIDDEN",
      message: "Only therapists can access this resource"
    });
  }
  return next({
    ctx: {
      user: ctx.user,
    },
  });
});

export const therapistProcedure = t.procedure.use(isAuthed).use(isTherapist);

const isAdmin = t.middleware(({ ctx, next }) => {
  if (!ctx.user || ctx.user.role !== "ADMIN") {
    throw new TRPCError({ 
      code: "FORBIDDEN",
      message: "Only admins can access this resource"
    });
  }
  return next({
    ctx: {
      user: ctx.user,
    },
  });
});

export const adminProcedure = t.procedure.use(isAuthed).use(isAdmin);