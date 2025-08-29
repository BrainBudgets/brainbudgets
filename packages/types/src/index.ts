export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  PATIENT = "PATIENT",
  THERAPIST = "THERAPIST",
  ADMIN = "ADMIN",
}

export interface Patient extends User {
  therapistId?: string;
  organizationId?: string;
  assessments: Assessment[];
}

export interface Therapist extends User {
  license: string;
  specialties: string[];
  patients: Patient[];
  organizationId?: string;
}

export interface Organization {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  therapists: Therapist[];
  patients: Patient[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Assessment {
  id: string;
  patientId: string;
  type: AssessmentType;
  questions: Question[];
  responses: Response[];
  score?: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export enum AssessmentType {
  PHQ9 = "PHQ9",
  GAD7 = "GAD7",
  CUSTOM = "CUSTOM",
}

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options?: string[];
  order: number;
}

export enum QuestionType {
  MULTIPLE_CHOICE = "MULTIPLE_CHOICE",
  TEXT = "TEXT",
  SCALE = "SCALE",
  BOOLEAN = "BOOLEAN",
}

export interface Response {
  questionId: string;
  value: string | number | boolean;
  timestamp: Date;
}

export interface MoodEntry {
  id: string;
  patientId: string;
  mood: number;
  notes?: string;
  activities?: string[];
  symptoms?: string[];
  createdAt: Date;
}

export interface Appointment {
  id: string;
  patientId: string;
  therapistId: string;
  scheduledAt: Date;
  duration: number;
  status: AppointmentStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum AppointmentStatus {
  SCHEDULED = "SCHEDULED",
  CONFIRMED = "CONFIRMED",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
  NO_SHOW = "NO_SHOW",
}

export interface Event {
  id: string;
  userId: string;
  description: string;
  timestamp: Date;
  category?: string;
  tags: string[];
  evaluated: boolean;
  evaluation?: EventEvaluation;
  evaluatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventEvaluation {
  // AI evaluation results - structure TBD based on your requirements
  sentiment?: "positive" | "neutral" | "negative";
  impact?: number; // 1-10 scale
  categories?: string[];
  insights?: string[];
  // Add more fields as needed for AI analysis
}

export interface CreateEventInput {
  description: string;
  timestamp?: Date;
  category?: string;
  tags?: string[];
}