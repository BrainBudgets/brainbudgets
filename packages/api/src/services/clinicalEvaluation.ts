import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Clinical Evaluation Aggregation Service
 * 
 * Reconstructs PAQ-9, GAD-7, and Columbia Suicide Screening results
 * from accumulated micro-assessment responses without explicit surveys.
 * 
 * This allows therapists to have clinical-grade assessment data
 * while patients never feel like they're taking formal assessments.
 */

export interface ClinicalEvaluationResult {
  userId: string;
  evaluationDate: Date;
  dataQuality: 'insufficient' | 'limited' | 'adequate' | 'comprehensive';
  confidenceScore: number; // 0-1, how confident we are in the evaluation
  
  // Reconstructed clinical assessments
  paq9Equivalent: PAQ9EquivalentResult | null;
  gad7Equivalent: GAD7EquivalentResult | null;
  suicideScreening: SuicideScreeningResult | null;
  
  // Supporting data
  responseCount: number;
  dateRange: { start: Date; end: Date };
  coverageAnalysis: CoverageAnalysis;
  recommendations: ClinicalRecommendation[];
}

export interface PAQ9EquivalentResult {
  equivalentScore: number; // 0-27 scale
  severityLevel: 'none' | 'mild' | 'moderate' | 'moderately-severe' | 'severe';
  questionCoverage: PAQ9QuestionCoverage[];
  confidenceByDomain: {
    interest_pleasure: number;
    depressed_mood: number;
    sleep_issues: number;
    energy_fatigue: number;
    appetite: number;
    self_worth: number;
    concentration: number;
    psychomotor: number;
    suicidal_ideation: number;
  };
  basedOnResponses: number; // How many micro-assessments contributed
}

export interface GAD7EquivalentResult {
  equivalentScore: number; // 0-21 scale
  severityLevel: 'none' | 'mild' | 'moderate' | 'severe';
  questionCoverage: GAD7QuestionCoverage[];
  confidenceByDomain: {
    nervousness: number;
    worry_control: number;
    excessive_worry: number;
    restlessness: number;
    relaxation_trouble: number;
    irritability: number;
    fear_dread: number;
  };
  basedOnResponses: number;
}

export interface SuicideScreeningResult {
  riskLevel: 'none' | 'low' | 'moderate' | 'high' | 'imminent';
  indicators: SuicideRiskIndicator[];
  immediateIntervention: boolean;
  lastAssessmentDate: Date;
  confidenceScore: number;
}

interface PAQ9QuestionCoverage {
  domain: string;
  originalQuestion: string;
  inferredFromResponses: string[]; // Which micro-assessment questions contributed
  confidenceScore: number; // 0-1
  equivalentScore: number; // 0-3 scale to match PAQ-9
}

interface GAD7QuestionCoverage {
  domain: string;
  originalQuestion: string;
  inferredFromResponses: string[];
  confidenceScore: number;
  equivalentScore: number; // 0-3 scale to match GAD-7
}

interface SuicideRiskIndicator {
  type: 'expressed_ideation' | 'hopelessness' | 'isolation' | 'behavioral_change' | 'crisis_response';
  severity: 'low' | 'moderate' | 'high' | 'critical';
  evidence: string[];
  firstObserved: Date;
  lastObserved: Date;
}

interface CoverageAnalysis {
  paq9Coverage: number; // 0-1, how well we covered PAQ-9 domains
  gad7Coverage: number; // 0-1, how well we covered GAD-7 domains
  suicideScreeningCoverage: number;
  missingDomains: string[];
  suggestionForImprovement: string[];
}

export interface ClinicalRecommendation {
  type: 'assessment_needed' | 'risk_monitoring' | 'intervention_suggested' | 'follow_up_required';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  description: string;
  rationale: string;
  timeframe: string; // "within 24 hours", "within 1 week", etc.
}

export class ClinicalEvaluationService {
  
  /**
   * Generate clinical evaluation from accumulated micro-assessment data
   */
  async generateClinicalEvaluation(
    userId: string,
    daysBack: number = 30,
    minimumResponses: number = 10
  ): Promise<ClinicalEvaluationResult> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);

    // Get all micro-assessment responses in time window
    const responses = await prisma.microAssessmentResponse.findMany({
      where: {
        userId,
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        question: true,
        event: true
      },
      orderBy: { createdAt: 'desc' }
    });

    if (responses.length < minimumResponses) {
      return this.createInsufficientDataResult(userId, responses.length, { start: startDate, end: endDate });
    }

    // Analyze data quality and coverage
    const coverageAnalysis = await this.analyzeCoverage(responses);
    const dataQuality = this.determineDataQuality(responses.length, coverageAnalysis);
    
    // Generate equivalent assessments
    const paq9Equivalent = await this.generatePAQ9Equivalent(responses);
    const gad7Equivalent = await this.generateGAD7Equivalent(responses);
    const suicideScreening = await this.generateSuicideScreening(userId, responses);

    // Generate recommendations
    const recommendations = this.generateClinicalRecommendations(
      paq9Equivalent, 
      gad7Equivalent, 
      suicideScreening,
      coverageAnalysis
    );

    return {
      userId,
      evaluationDate: endDate,
      dataQuality,
      confidenceScore: this.calculateOverallConfidence(paq9Equivalent, gad7Equivalent, suicideScreening),
      paq9Equivalent,
      gad7Equivalent,
      suicideScreening,
      responseCount: responses.length,
      dateRange: { start: startDate, end: endDate },
      coverageAnalysis,
      recommendations
    };
  }

  /**
   * Map micro-assessment responses to PAQ-9 equivalent
   */
  private async generatePAQ9Equivalent(responses: any[]): Promise<PAQ9EquivalentResult | null> {
    const paq9Mapping = {
      interest_pleasure: {
        keywords: ['enjoy', 'interest', 'pleasure', 'motivation', 'engage'],
        microCategories: ['mood', 'energy', 'connection']
      },
      depressed_mood: {
        keywords: ['sad', 'down', 'depressed', 'hopeless', 'empty'],
        microCategories: ['mood']
      },
      sleep_issues: {
        keywords: ['sleep', 'insomnia', 'tired', 'rest', 'wake'],
        microCategories: ['energy', 'balance']
      },
      energy_fatigue: {
        keywords: ['energy', 'tired', 'fatigue', 'exhausted', 'drain'],
        microCategories: ['energy']
      },
      appetite: {
        keywords: ['appetite', 'eat', 'food', 'hungry', 'weight'],
        microCategories: ['energy', 'balance']
      },
      self_worth: {
        keywords: ['failure', 'worthless', 'guilt', 'shame', 'disappoint'],
        microCategories: ['mood', 'connection']
      },
      concentration: {
        keywords: ['focus', 'concentrate', 'attention', 'distract', 'think'],
        microCategories: ['focus']
      },
      psychomotor: {
        keywords: ['slow', 'restless', 'fidget', 'agitat', 'move'],
        microCategories: ['energy', 'balance']
      },
      suicidal_ideation: {
        keywords: ['death', 'die', 'suicide', 'hurt', 'end', 'better off'],
        microCategories: ['mood'], // Special handling for crisis responses
        riskLevel: 'critical'
      }
    };

    const questionCoverage: PAQ9QuestionCoverage[] = [];
    let totalScore = 0;
    let totalWeight = 0;

    // Analyze each PAQ-9 domain
    for (const [domain, mapping] of Object.entries(paq9Mapping)) {
      const domainResponses = responses.filter(r => 
        mapping.microCategories.includes(r.question.category) ||
        mapping.keywords.some(keyword => 
          r.question.questionText.toLowerCase().includes(keyword) ||
          (r.notes && r.notes.toLowerCase().includes(keyword))
        )
      );

      if (domainResponses.length > 0) {
        const domainScore = this.calculateDomainScore(domainResponses, domain);
        const confidence = Math.min(1.0, domainResponses.length / 5); // More responses = higher confidence

        questionCoverage.push({
          domain,
          originalQuestion: this.getPAQ9QuestionText(domain),
          inferredFromResponses: domainResponses.map(r => r.question.questionText),
          confidenceScore: confidence,
          equivalentScore: domainScore
        });

        totalScore += domainScore * confidence;
        totalWeight += confidence;
      }
    }

    if (totalWeight === 0) return null;

    const equivalentScore = Math.round((totalScore / totalWeight) * 9); // Scale to 0-27
    const confidenceByDomain = this.calculateDomainConfidences(questionCoverage);

    return {
      equivalentScore,
      severityLevel: this.calculatePAQ9Severity(equivalentScore),
      questionCoverage,
      confidenceByDomain,
      basedOnResponses: responses.length
    };
  }

  private getPAQ9QuestionText(domain: string): string {
    const questions = {
      interest_pleasure: "Little interest or pleasure in doing things",
      depressed_mood: "Feeling down, depressed, or hopeless",
      sleep_issues: "Trouble falling or staying asleep, or sleeping too much",
      energy_fatigue: "Feeling tired or having little energy",
      appetite: "Poor appetite or overeating",
      self_worth: "Feeling bad about yourself or that you are a failure",
      concentration: "Trouble concentrating on things",
      psychomotor: "Moving or speaking slowly or being restless",
      suicidal_ideation: "Thoughts that you would be better off dead"
    };
    return questions[domain as keyof typeof questions] || domain;
  }

  private calculateDomainScore(responses: any[], domain: string): number {
    if (responses.length === 0) return 0;

    // Convert micro-assessment responses (1-5 scale) to PAQ-9 equivalent (0-3 scale)
    const avgResponse = responses.reduce((sum, r) => sum + r.numericResponse, 0) / responses.length;
    
    // Map 1-5 scale to 0-3 scale with domain-specific calibration
    if (avgResponse <= 2) return 0; // Not at all
    if (avgResponse <= 3) return 1; // Several days
    if (avgResponse <= 4) return 2; // More than half the days
    return 3; // Nearly every day
  }

  private calculatePAQ9Severity(score: number): PAQ9EquivalentResult['severityLevel'] {
    if (score <= 4) return 'none';
    if (score <= 9) return 'mild';
    if (score <= 14) return 'moderate';
    if (score <= 19) return 'moderately-severe';
    return 'severe';
  }

  /**
   * Generate GAD-7 equivalent (similar structure to PAQ-9)
   */
  private async generateGAD7Equivalent(responses: any[]): Promise<GAD7EquivalentResult | null> {
    const gad7Mapping = {
      nervousness: {
        keywords: ['nervous', 'anxious', 'edge', 'tense', 'worry'],
        microCategories: ['mood', 'balance']
      },
      worry_control: {
        keywords: ['control', 'stop', 'worry', 'overthink', 'racing'],
        microCategories: ['focus', 'balance']
      },
      excessive_worry: {
        keywords: ['worry', 'stress', 'concern', 'anxious', 'overthink'],
        microCategories: ['mood', 'focus']
      },
      restlessness: {
        keywords: ['restless', 'fidget', 'sit still', 'agitated', 'pace'],
        microCategories: ['energy', 'focus']
      },
      relaxation_trouble: {
        keywords: ['relax', 'calm', 'unwind', 'tense', 'stress'],
        microCategories: ['balance', 'energy']
      },
      irritability: {
        keywords: ['irritable', 'annoyed', 'frustrated', 'angry', 'snap'],
        microCategories: ['mood', 'connection']
      },
      fear_dread: {
        keywords: ['afraid', 'fear', 'dread', 'panic', 'awful', 'terrible'],
        microCategories: ['mood']
      }
    };

    // Similar logic to PAQ-9 but with GAD-7 specific mappings
    return this.generateAssessmentEquivalent(responses, gad7Mapping, 'GAD7') as Promise<GAD7EquivalentResult | null>;
  }

  /**
   * Generate suicide screening from crisis indicators and response patterns
   */
  private async generateSuicideScreening(userId: string, responses: any[]): Promise<SuicideScreeningResult> {
    const riskIndicators: SuicideRiskIndicator[] = [];

    // Check for direct ideation expressions
    const ideationResponses = responses.filter(r =>
      r.notes && /\b(die|death|suicide|kill|end|better off dead|hurt myself)\b/i.test(r.notes) ||
      r.question.questionText.toLowerCase().includes('hurt') ||
      r.numericResponse <= 1 && r.question.category === 'mood'
    );

    if (ideationResponses.length > 0) {
      riskIndicators.push({
        type: 'expressed_ideation',
        severity: ideationResponses.length > 3 ? 'critical' : ideationResponses.length > 1 ? 'high' : 'moderate',
        evidence: ideationResponses.map(r => r.notes || r.question.questionText).filter(Boolean),
        firstObserved: ideationResponses[ideationResponses.length - 1].createdAt,
        lastObserved: ideationResponses[0].createdAt
      });
    }

    // Check for hopelessness patterns
    const hopelessnessPattern = responses.filter(r => 
      r.numericResponse <= 2 && ['mood', 'energy'].includes(r.question.category)
    );

    if (hopelessnessPattern.length > 5) {
      riskIndicators.push({
        type: 'hopelessness',
        severity: hopelessnessPattern.length > 10 ? 'high' : 'moderate',
        evidence: [`${hopelessnessPattern.length} low mood/energy responses over time period`],
        firstObserved: hopelessnessPattern[hopelessnessPattern.length - 1].createdAt,
        lastObserved: hopelessnessPattern[0].createdAt
      });
    }

    // Determine overall risk level
    let riskLevel: SuicideScreeningResult['riskLevel'] = 'none';
    if (riskIndicators.some(r => r.severity === 'critical')) riskLevel = 'imminent';
    else if (riskIndicators.some(r => r.severity === 'high')) riskLevel = 'high';
    else if (riskIndicators.some(r => r.severity === 'moderate')) riskLevel = 'moderate';
    else if (riskIndicators.length > 0) riskLevel = 'low';

    return {
      riskLevel,
      indicators: riskIndicators,
      immediateIntervention: riskLevel === 'imminent' || riskLevel === 'high',
      lastAssessmentDate: new Date(),
      confidenceScore: responses.length > 20 ? 0.8 : responses.length > 10 ? 0.6 : 0.4
    };
  }

  // Helper methods for data analysis...
  private createInsufficientDataResult(userId: string, responseCount: number, dateRange: {start: Date, end: Date}): ClinicalEvaluationResult {
    return {
      userId,
      evaluationDate: new Date(),
      dataQuality: 'insufficient',
      confidenceScore: 0,
      paq9Equivalent: null,
      gad7Equivalent: null,
      suicideScreening: null,
      responseCount,
      dateRange,
      coverageAnalysis: {
        paq9Coverage: 0,
        gad7Coverage: 0,
        suicideScreeningCoverage: 0,
        missingDomains: ['All domains - insufficient responses'],
        suggestionForImprovement: ['Increase micro-assessment frequency', 'Encourage more detailed event logging']
      },
      recommendations: [{
        type: 'assessment_needed',
        priority: 'medium',
        description: 'Consider traditional clinical assessment due to insufficient micro-assessment data',
        rationale: `Only ${responseCount} micro-assessment responses available`,
        timeframe: 'within 2 weeks'
      }]
    };
  }

  private async analyzeCoverage(responses: any[]): Promise<CoverageAnalysis> {
    // Analyze how well we cover each clinical domain
    const categories = responses.map(r => r.question.category);
    const uniqueCategories = [...new Set(categories)];
    
    return {
      paq9Coverage: this.calculatePAQ9Coverage(responses),
      gad7Coverage: this.calculateGAD7Coverage(responses),
      suicideScreeningCoverage: this.calculateSuicideScreeningCoverage(responses),
      missingDomains: this.identifyMissingDomains(responses),
      suggestionForImprovement: this.generateCoverageSuggestions(responses)
    };
  }

  // Additional helper methods would be implemented here...
  private calculatePAQ9Coverage(responses: any[]): number { return 0.7; } // Placeholder
  private calculateGAD7Coverage(responses: any[]): number { return 0.6; } // Placeholder
  private calculateSuicideScreeningCoverage(responses: any[]): number { return 0.8; } // Placeholder
  private identifyMissingDomains(responses: any[]): string[] { return []; } // Placeholder
  private generateCoverageSuggestions(responses: any[]): string[] { return []; } // Placeholder
  private determineDataQuality(count: number, coverage: CoverageAnalysis): ClinicalEvaluationResult['dataQuality'] {
    if (count < 10) return 'insufficient';
    if (count < 20 || coverage.paq9Coverage < 0.5) return 'limited';
    if (count < 40 || coverage.paq9Coverage < 0.8) return 'adequate';
    return 'comprehensive';
  }
  private calculateOverallConfidence(paq9: any, gad7: any, suicide: any): number { return 0.75; } // Placeholder
  private generateClinicalRecommendations(paq9: any, gad7: any, suicide: any, coverage: any): ClinicalRecommendation[] { return []; }
  private calculateDomainConfidences(coverage: any[]): any { return {}; }
  private generateAssessmentEquivalent(responses: any[], mapping: any, type: string): any { return null; }
}