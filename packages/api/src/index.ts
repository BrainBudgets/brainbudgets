import { router } from "./trpc";
import { authRouter } from "./routers/auth";
import { patientRouter } from "./routers/patient";
import { therapistRouter } from "./routers/therapist";
import { eventRouter } from "./routers/event";
import { wellnessRouter } from "./routers/wellness";
import { assessmentRouter } from "./routers/assessment";
import { clinicalEvaluationRouter } from "./routers/clinicalEvaluation";

export const appRouter = router({
  auth: authRouter,
  patient: patientRouter,
  therapist: therapistRouter,
  event: eventRouter,
  wellness: wellnessRouter,
  assessments: assessmentRouter,
  clinicalEvaluation: clinicalEvaluationRouter,
});

export type AppRouter = typeof appRouter;

export { createContext } from "./context";
export type { Context } from "./context";