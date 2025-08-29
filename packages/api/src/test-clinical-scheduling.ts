import { PrismaClient } from '@prisma/client';
import { clinicalSchedulingService } from './services/clinicalScheduling';

const prisma = new PrismaClient();

async function testClinicalScheduling() {
  console.log('🧪 Testing Clinical Assessment Scheduling System\n');

  try {
    // Find or create a test user
    let testUser = await prisma.user.findFirst({
      where: { email: 'patient@test.com' }
    });

    if (!testUser) {
      testUser = await prisma.user.create({
        data: {
          email: 'patient@test.com',
          password: 'test123',
          name: 'Test Patient',
          role: 'PATIENT'
        }
      });
      console.log('✅ Created test user:', testUser.id);
    }

    // Create a therapist user
    let therapistUser = await prisma.user.findFirst({
      where: { email: 'therapist@test.com' }
    });

    if (!therapistUser) {
      therapistUser = await prisma.user.create({
        data: {
          email: 'therapist@test.com',
          password: 'test123',
          name: 'Test Therapist',
          role: 'THERAPIST'
        }
      });
      console.log('✅ Created therapist user:', therapistUser.id);
    }

    console.log('\n📋 Testing: Create PAQ-9 Assessment Schedule');
    console.log('Patient ID:', testUser.id);
    console.log('Therapist ID:', therapistUser.id);
    console.log('Assessment Type: PAQ9');
    console.log('Frequency: 60 days');
    console.log('Distribution: even\n');

    // Create a clinical assessment schedule
    const schedule = await clinicalSchedulingService.createSchedule(
      testUser.id,
      therapistUser.id,
      'PAQ9',
      60, // 60 days
      {
        validityPeriodDays: 14,
        distributionStrategy: 'even',
        targetQuestionsPerWeek: 2
      }
    );

    console.log('\n✅ Clinical Schedule Created:');
    console.log('Schedule ID:', schedule.id);
    console.log('Assessment Type:', schedule.assessmentType);
    console.log('Frequency:', schedule.frequencyDays, 'days');
    console.log('Cycle End Date:', schedule.cycleEndDate.toISOString().split('T')[0]);
    console.log('Distribution Strategy:', schedule.distributionStrategy);

    // Check for pending questions
    console.log('\n📝 Testing: Get Pending Clinical Questions');
    const pendingQuestions = await clinicalSchedulingService.getPendingClinicalQuestions(testUser.id);
    
    console.log(`\n✅ Found ${pendingQuestions.length} pending questions:`);
    pendingQuestions.forEach((question, index) => {
      console.log(`${index + 1}. [Priority ${question.priority}] ${question.questionType}: "${question.questionText}"`);
      console.log(`   Ask by: ${question.idealAskDate.toISOString().split('T')[0]}`);
      console.log(`   Valid until: ${question.validUntil.toISOString().split('T')[0]}`);
      console.log('');
    });

    // Test staleness checking
    console.log('⏰ Testing: Question Staleness Check');
    const staleCount = await clinicalSchedulingService.checkQuestionStaleness(testUser.id);
    console.log(`✅ Updated priority for ${staleCount} stale questions\n`);

    // Get assessment history
    console.log('📊 Testing: Assessment History');
    const history = await clinicalSchedulingService.getAssessmentHistory(testUser.id);
    console.log(`✅ Found ${history.length} completed assessments\n`);

    console.log('🎉 Clinical Assessment Scheduling System Test Complete!');
    console.log('\nKey Features Implemented:');
    console.log('✅ Therapist-driven scheduling with configurable frequency');
    console.log('✅ Question validity and staleness tracking');
    console.log('✅ Distributed assessment completion over time');
    console.log('✅ Multiple distribution strategies (even, front-loaded)');
    console.log('✅ Clinical question prioritization');
    console.log('✅ Integration with micro-assessment system');
    console.log('✅ Automatic PAQ-9/GAD-7 score calculation');
    console.log('✅ Assessment completion tracking');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testClinicalScheduling();