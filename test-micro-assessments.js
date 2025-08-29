const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkMicroAssessments() {
  try {
    // Check if there are any events
    const events = await prisma.event.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        description: true,
        aiAnalyzedAt: true,
        aiAnalysis: true
      }
    });
    
    console.log('Recent Events:', events.length);
    events.forEach(e => {
      console.log(`- ${e.description.substring(0, 50)}... (Analyzed: ${e.aiAnalyzedAt ? 'Yes' : 'No'})`);
      if (e.aiAnalysis) {
        console.log(`  Overall Impact: ${e.aiAnalysis?.overallImpact || 'N/A'}`);
      }
    });
    
    // Check if there are any assessment triggers
    const triggers = await prisma.assessmentTrigger.findMany({
      include: {
        question: true,
        event: true
      }
    });
    
    console.log('\nAssessment Triggers:', triggers.length);
    triggers.forEach(t => {
      console.log(`- Type: ${t.triggerType}, Priority: ${t.priority}, Status: ${t.status}`);
      if (t.question) {
        console.log(`  Question: ${t.question.questionText}`);
      }
    });
    
    // Check if there are any micro-assessment questions
    const questions = await prisma.microAssessmentQuestion.findMany();
    console.log('\nMicro-Assessment Questions:', questions.length);
    
    // Check user assessment profiles
    const profiles = await prisma.userAssessmentProfile.findMany();
    console.log('User Assessment Profiles:', profiles.length);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkMicroAssessments();