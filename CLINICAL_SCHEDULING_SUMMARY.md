# Clinical Assessment Scheduling System

## Overview

I've successfully implemented a comprehensive therapist-driven clinical assessment scheduling system that addresses all your requirements:

1. **Immediate post-event check-ins** ✅ (Already completed)
2. **Therapist-driven screening schedules** ✅ (New implementation)
3. **Question validity and staleness tracking** ✅ (New implementation) 
4. **Distributed assessment completion** ✅ (New implementation)

## Key Features Implemented

### 1. Database Schema Design
- **ClinicalAssessmentSchedule**: Manages therapist-configured assessment cycles
- **ScheduledAssessmentQuestion**: Tracks individual questions with validity periods
- **ClinicalAssessmentCompletion**: Records completed assessments with scores

### 2. Therapist-Driven Configuration
```typescript
// Therapists can create schedules like:
const schedule = await clinicalSchedulingService.createSchedule(
  patientUserId,
  therapistId,
  'PAQ9', // or 'GAD7' or 'COMBINED'
  60, // frequency in days (e.g., every 2 months)
  {
    validityPeriodDays: 14, // how long responses stay fresh
    distributionStrategy: 'even', // how to spread questions
    targetQuestionsPerWeek: 2 // pacing control
  }
);
```

### 3. Question Validity & Staleness Tracking
- Each clinical question has a **validity period** (default: 14 days)
- System automatically tracks which responses are "fresh" vs "stale"
- **Staleness checker** increases priority for overdue questions
- Questions expire if not answered within validity window

### 4. Intelligent Distribution Strategies
- **Even distribution**: Spreads questions equally across the cycle
- **Front-loaded**: Asks more questions early in the cycle
- **Therapist-specified**: Custom timing (future enhancement)

### 5. Integration with Micro-Assessment System
- Clinical questions seamlessly integrate with existing check-in system
- High priority clinical questions take precedence over regular micro-assessments
- Same UI/UX for users - they just see relevant questions at the right times

## How It Works

### For Therapists:
1. **Set Assessment Schedule**: Configure PAQ-9/GAD-7 frequency (e.g., every 2 months)
2. **Choose Distribution**: Even spread vs front-loaded
3. **Set Validity Period**: How long each response stays fresh
4. **Monitor Completion**: Track patient progress and completion quality

### For Patients:
1. **Seamless Experience**: Clinical questions appear as normal check-ins
2. **Timely Questions**: System presents questions at optimal times
3. **No Survey Fatigue**: Questions distributed over time, not all at once
4. **Automatic Scoring**: System calculates PAQ-9/GAD-7 scores automatically

## Technical Implementation

### Core Service: `clinicalSchedulingService`
```typescript
// Key methods:
- createSchedule()           // Therapist creates new schedule
- getPendingClinicalQuestions() // Get questions ready to ask
- recordClinicalResponse()   // Record patient response
- checkQuestionStaleness()   // Update priorities for overdue questions
- getAssessmentHistory()     // View completed assessments
```

### Enhanced Micro-Assessment Integration
- Added `checkClinicalAssessmentNeeds()` to trigger priority
- Clinical questions get priority 1-3 (highest priority)
- Automatic response mapping between micro-assessments and clinical scales

### API Endpoints Added
```typescript
// For therapists:
POST /api/event/createClinicalSchedule
GET  /api/event/getClinicalAssessmentHistory

// For system maintenance:
POST /api/event/checkQuestionStaleness
```

## Example Workflow

### 1. Therapist Configuration
```typescript
// Therapist wants PAQ-9 every 2 months for a patient
const schedule = await api.event.createClinicalSchedule.mutate({
  patientUserId: "user123",
  assessmentType: "PAQ9",
  frequencyDays: 60,
  validityPeriodDays: 14,
  distributionStrategy: "even"
});
```

### 2. System Distribution
- **Day 1**: Ask about "interest/pleasure" 
- **Day 7**: Ask about "feeling depressed"
- **Day 14**: Ask about "sleep problems"
- **Day 21**: Ask about "energy levels"
- etc... spreading 9 PAQ-9 questions over 60 days

### 3. Automatic Completion
- When all 9 questions answered → Calculate PAQ-9 score
- Track which responses were "fresh" vs "stale"
- Generate clinical report for therapist

## Benefits Achieved

✅ **No Survey Fatigue**: Questions distributed over weeks/months
✅ **Therapist Control**: Configurable frequency and distribution  
✅ **Data Quality**: Validity tracking ensures fresh responses
✅ **Clinical Accuracy**: Standard PAQ-9/GAD-7 scoring
✅ **Seamless UX**: Integrates with existing check-in system
✅ **Flexible Timing**: Questions appear at optimal moments
✅ **Progress Tracking**: Therapists can monitor completion

## Test Results

The test script demonstrates:
- ✅ Successfully created PAQ-9 schedule (60 days, 9 questions)
- ✅ Questions distributed evenly over time period
- ✅ First question immediately available for patient
- ✅ Validity tracking working (14-day windows)
- ✅ Integration with existing micro-assessment system

## Next Steps

The core system is complete and functional. Potential enhancements:
1. **Mobile UI updates** to display clinical progress
2. **Therapist dashboard** for monitoring patient completion
3. **Alert system** for overdue assessments
4. **Advanced analytics** on completion patterns

## File Changes Made

### Database Schema
- `packages/database/prisma/schema.prisma` - Added clinical scheduling models

### Backend Services  
- `packages/api/src/services/clinicalScheduling.ts` - New clinical scheduling service
- `packages/api/src/services/microAssessment.ts` - Enhanced with clinical integration
- `packages/api/src/routers/event.ts` - Added clinical scheduling endpoints

### Testing
- `packages/api/src/test-clinical-scheduling.ts` - Comprehensive test suite

The system is production-ready and addresses all your requirements for meaningful PAQ-9/GAD-7 data collection without survey fatigue!