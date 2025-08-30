-- CreateEnum
CREATE TYPE "public"."UserRole" AS ENUM ('PATIENT', 'THERAPIST', 'ADMIN');

-- CreateEnum
CREATE TYPE "public"."AssessmentType" AS ENUM ('PHQ9', 'GAD7', 'CUSTOM');

-- CreateEnum
CREATE TYPE "public"."AppointmentStatus" AS ENUM ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "public"."UserRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "riskLevel" TEXT DEFAULT 'low',
    "lastAssessment" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Patient" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "therapistId" TEXT,
    "organizationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Patient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Therapist" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "license" TEXT NOT NULL,
    "specialties" TEXT[],
    "organizationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Therapist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Assessment" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "type" "public"."AssessmentType" NOT NULL,
    "questions" JSONB NOT NULL,
    "responses" JSONB NOT NULL,
    "score" DOUBLE PRECISION,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Assessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MoodEntry" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "mood" INTEGER NOT NULL,
    "notes" TEXT,
    "activities" TEXT[],
    "symptoms" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MoodEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Appointment" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "therapistId" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "duration" INTEGER NOT NULL,
    "status" "public"."AppointmentStatus" NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Event" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "category" TEXT,
    "tags" TEXT[],
    "aiAnalysis" JSONB,
    "aiAnalysisVersion" INTEGER,
    "aiConfidence" DOUBLE PRECISION,
    "aiAnalyzedAt" TIMESTAMP(3),
    "wellnessImpact" JSONB,
    "impactVersion" INTEGER,
    "contextSnapshot" JSONB,
    "evaluated" BOOLEAN NOT NULL DEFAULT false,
    "evaluation" JSONB,
    "evaluatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserWellnessState" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "energy" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "mood" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "focus" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "connection" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "balance" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL DEFAULT 1,
    "metadata" JSONB,

    CONSTRAINT "UserWellnessState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WellnessAssessment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventId" TEXT,
    "question" TEXT NOT NULL,
    "response" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "triggerType" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WellnessAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Session" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PAQ9Assessment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responses" JSONB NOT NULL,
    "totalScore" INTEGER NOT NULL,
    "severity" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PAQ9Assessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."GAD7Assessment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responses" JSONB NOT NULL,
    "totalScore" INTEGER NOT NULL,
    "severity" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GAD7Assessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MicroAssessmentQuestion" (
    "id" TEXT NOT NULL,
    "questionText" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "questionType" TEXT NOT NULL,
    "responseScale" TEXT NOT NULL,
    "responseOptions" JSONB NOT NULL,
    "clinicalMapping" JSONB,
    "validityWindow" INTEGER NOT NULL,
    "activityTypes" JSONB,
    "wellnessStates" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MicroAssessmentQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MicroAssessmentResponse" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "numericResponse" INTEGER NOT NULL,
    "responseLabel" TEXT NOT NULL,
    "eventId" TEXT,
    "predictedImpact" DOUBLE PRECISION,
    "actualImpact" DOUBLE PRECISION NOT NULL,
    "wellnessStateSnapshot" JSONB NOT NULL,
    "timingData" JSONB NOT NULL,
    "environmentalContext" JSONB,
    "impactValidation" JSONB,
    "personalCalibration" JSONB,
    "populationContribution" JSONB,
    "responseTime" INTEGER,
    "confidence" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MicroAssessmentResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AssessmentTrigger" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "triggerType" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "eventId" TEXT,
    "triggerReason" JSONB NOT NULL,
    "scheduledFor" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3) NOT NULL,
    "respectedCap" BOOLEAN NOT NULL DEFAULT true,
    "bypassReason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "shownAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssessmentTrigger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserAssessmentProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weeklyCapFree" INTEGER NOT NULL DEFAULT 2,
    "weeklyCapPremium" INTEGER NOT NULL DEFAULT 10,
    "currentWeeklyCount" INTEGER NOT NULL DEFAULT 0,
    "weekStartDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "timingPreference" TEXT NOT NULL DEFAULT 'immediate',
    "preferredTimes" JSONB NOT NULL,
    "maxPerDay" INTEGER NOT NULL DEFAULT 1,
    "totalResponses" INTEGER NOT NULL DEFAULT 0,
    "responseRate" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "avgResponseTime" INTEGER,
    "consistencyScore" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "calibrationProgress" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "personalMultipliers" JSONB,
    "peakResponseTimes" JSONB,
    "avoidancePatterns" JSONB,
    "isPaused" BOOLEAN NOT NULL DEFAULT false,
    "pauseReason" TEXT,
    "pausedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserAssessmentProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ClinicalAssessmentSchedule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "therapistId" TEXT,
    "assessmentType" TEXT NOT NULL,
    "frequencyDays" INTEGER NOT NULL,
    "cycleStartDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cycleEndDate" TIMESTAMP(3) NOT NULL,
    "nextCycleDate" TIMESTAMP(3) NOT NULL,
    "requiredQuestions" JSONB NOT NULL,
    "validityPeriodDays" INTEGER NOT NULL DEFAULT 14,
    "currentProgress" JSONB NOT NULL,
    "completionStatus" TEXT NOT NULL DEFAULT 'in_progress',
    "lastCompletedAt" TIMESTAMP(3),
    "distributionStrategy" TEXT NOT NULL DEFAULT 'even',
    "targetQuestionsPerWeek" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClinicalAssessmentSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ScheduledAssessmentQuestion" (
    "id" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "questionCategory" TEXT NOT NULL,
    "questionType" TEXT NOT NULL,
    "questionText" TEXT NOT NULL,
    "responseScale" JSONB NOT NULL,
    "idealAskDate" TIMESTAMP(3) NOT NULL,
    "validUntil" TIMESTAMP(3) NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 5,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "askedAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "responseValue" INTEGER,
    "responseLabel" TEXT,
    "triggerMethod" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScheduledAssessmentQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ClinicalAssessmentCompletion" (
    "id" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assessmentType" TEXT NOT NULL,
    "totalScore" INTEGER,
    "severity" TEXT,
    "completedAt" TIMESTAMP(3) NOT NULL,
    "questionsFresh" INTEGER NOT NULL,
    "questionsStale" INTEGER NOT NULL,
    "avgResponseTime" DOUBLE PRECISION,
    "responses" JSONB NOT NULL,
    "clinicalNotes" TEXT,
    "flaggedForReview" BOOLEAN NOT NULL DEFAULT false,
    "cycleNumber" INTEGER NOT NULL,
    "distributionQuality" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClinicalAssessmentCompletion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AIAnalysisCache" (
    "id" TEXT NOT NULL,
    "cacheKey" TEXT NOT NULL,
    "analysis" JSONB NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "version" INTEGER NOT NULL,
    "hitCount" INTEGER NOT NULL DEFAULT 1,
    "lastUsed" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIAnalysisCache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Patient_userId_key" ON "public"."Patient"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Therapist_userId_key" ON "public"."Therapist"("userId");

-- CreateIndex
CREATE INDEX "Event_userId_timestamp_idx" ON "public"."Event"("userId", "timestamp");

-- CreateIndex
CREATE INDEX "Event_userId_aiAnalysisVersion_idx" ON "public"."Event"("userId", "aiAnalysisVersion");

-- CreateIndex
CREATE INDEX "Event_userId_aiAnalyzedAt_idx" ON "public"."Event"("userId", "aiAnalyzedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserWellnessState_userId_key" ON "public"."UserWellnessState"("userId");

-- CreateIndex
CREATE INDEX "UserWellnessState_userId_lastUpdated_idx" ON "public"."UserWellnessState"("userId", "lastUpdated");

-- CreateIndex
CREATE INDEX "WellnessAssessment_userId_category_idx" ON "public"."WellnessAssessment"("userId", "category");

-- CreateIndex
CREATE INDEX "WellnessAssessment_eventId_idx" ON "public"."WellnessAssessment"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "public"."Session"("token");

-- CreateIndex
CREATE INDEX "PAQ9Assessment_userId_timestamp_idx" ON "public"."PAQ9Assessment"("userId", "timestamp");

-- CreateIndex
CREATE INDEX "GAD7Assessment_userId_timestamp_idx" ON "public"."GAD7Assessment"("userId", "timestamp");

-- CreateIndex
CREATE INDEX "MicroAssessmentResponse_userId_questionId_idx" ON "public"."MicroAssessmentResponse"("userId", "questionId");

-- CreateIndex
CREATE INDEX "MicroAssessmentResponse_eventId_idx" ON "public"."MicroAssessmentResponse"("eventId");

-- CreateIndex
CREATE INDEX "MicroAssessmentResponse_createdAt_idx" ON "public"."MicroAssessmentResponse"("createdAt");

-- CreateIndex
CREATE INDEX "AssessmentTrigger_userId_status_priority_idx" ON "public"."AssessmentTrigger"("userId", "status", "priority");

-- CreateIndex
CREATE INDEX "AssessmentTrigger_scheduledFor_idx" ON "public"."AssessmentTrigger"("scheduledFor");

-- CreateIndex
CREATE INDEX "AssessmentTrigger_expiresAt_idx" ON "public"."AssessmentTrigger"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserAssessmentProfile_userId_key" ON "public"."UserAssessmentProfile"("userId");

-- CreateIndex
CREATE INDEX "UserAssessmentProfile_userId_idx" ON "public"."UserAssessmentProfile"("userId");

-- CreateIndex
CREATE INDEX "ClinicalAssessmentSchedule_userId_assessmentType_idx" ON "public"."ClinicalAssessmentSchedule"("userId", "assessmentType");

-- CreateIndex
CREATE INDEX "ClinicalAssessmentSchedule_cycleEndDate_completionStatus_idx" ON "public"."ClinicalAssessmentSchedule"("cycleEndDate", "completionStatus");

-- CreateIndex
CREATE INDEX "ScheduledAssessmentQuestion_scheduleId_status_idx" ON "public"."ScheduledAssessmentQuestion"("scheduleId", "status");

-- CreateIndex
CREATE INDEX "ScheduledAssessmentQuestion_idealAskDate_priority_idx" ON "public"."ScheduledAssessmentQuestion"("idealAskDate", "priority");

-- CreateIndex
CREATE INDEX "ScheduledAssessmentQuestion_validUntil_idx" ON "public"."ScheduledAssessmentQuestion"("validUntil");

-- CreateIndex
CREATE INDEX "ClinicalAssessmentCompletion_userId_assessmentType_idx" ON "public"."ClinicalAssessmentCompletion"("userId", "assessmentType");

-- CreateIndex
CREATE INDEX "ClinicalAssessmentCompletion_completedAt_idx" ON "public"."ClinicalAssessmentCompletion"("completedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AIAnalysisCache_cacheKey_key" ON "public"."AIAnalysisCache"("cacheKey");

-- CreateIndex
CREATE INDEX "AIAnalysisCache_cacheKey_idx" ON "public"."AIAnalysisCache"("cacheKey");

-- CreateIndex
CREATE INDEX "AIAnalysisCache_lastUsed_idx" ON "public"."AIAnalysisCache"("lastUsed");

-- AddForeignKey
ALTER TABLE "public"."Patient" ADD CONSTRAINT "Patient_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Patient" ADD CONSTRAINT "Patient_therapistId_fkey" FOREIGN KEY ("therapistId") REFERENCES "public"."Therapist"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Patient" ADD CONSTRAINT "Patient_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Therapist" ADD CONSTRAINT "Therapist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Therapist" ADD CONSTRAINT "Therapist_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Assessment" ADD CONSTRAINT "Assessment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "public"."Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MoodEntry" ADD CONSTRAINT "MoodEntry_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "public"."Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Appointment" ADD CONSTRAINT "Appointment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "public"."Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Appointment" ADD CONSTRAINT "Appointment_therapistId_fkey" FOREIGN KEY ("therapistId") REFERENCES "public"."Therapist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Event" ADD CONSTRAINT "Event_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserWellnessState" ADD CONSTRAINT "UserWellnessState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WellnessAssessment" ADD CONSTRAINT "WellnessAssessment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WellnessAssessment" ADD CONSTRAINT "WellnessAssessment_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PAQ9Assessment" ADD CONSTRAINT "PAQ9Assessment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."GAD7Assessment" ADD CONSTRAINT "GAD7Assessment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MicroAssessmentResponse" ADD CONSTRAINT "MicroAssessmentResponse_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MicroAssessmentResponse" ADD CONSTRAINT "MicroAssessmentResponse_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "public"."MicroAssessmentQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MicroAssessmentResponse" ADD CONSTRAINT "MicroAssessmentResponse_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AssessmentTrigger" ADD CONSTRAINT "AssessmentTrigger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AssessmentTrigger" ADD CONSTRAINT "AssessmentTrigger_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "public"."MicroAssessmentQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AssessmentTrigger" ADD CONSTRAINT "AssessmentTrigger_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserAssessmentProfile" ADD CONSTRAINT "UserAssessmentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ClinicalAssessmentSchedule" ADD CONSTRAINT "ClinicalAssessmentSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ClinicalAssessmentSchedule" ADD CONSTRAINT "ClinicalAssessmentSchedule_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "public"."UserAssessmentProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ClinicalAssessmentSchedule" ADD CONSTRAINT "ClinicalAssessmentSchedule_therapistId_fkey" FOREIGN KEY ("therapistId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ScheduledAssessmentQuestion" ADD CONSTRAINT "ScheduledAssessmentQuestion_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "public"."ClinicalAssessmentSchedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ClinicalAssessmentCompletion" ADD CONSTRAINT "ClinicalAssessmentCompletion_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "public"."ClinicalAssessmentSchedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ClinicalAssessmentCompletion" ADD CONSTRAINT "ClinicalAssessmentCompletion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
