import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { trpc } from '../lib/trpc';

interface MicroAssessmentTrigger {
  id: string;
  priority: number;
  triggerType: string;
  triggerReason: any;
  scheduledFor?: Date;
  question: {
    id: string;
    questionText: string;
    category: string;
    responseOptions: any[];
  };
  event?: {
    id: string;
    description: string;
    timestamp: Date;
  };
}

export function MicroAssessmentScreen() {
  const [pendingAssessments, setPendingAssessments] = useState<MicroAssessmentTrigger[]>([]);
  const [currentAssessment, setCurrentAssessment] = useState<MicroAssessmentTrigger | null>(null);
  const [selectedResponse, setSelectedResponse] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<string>('confident');
  const [notes, setNotes] = useState<string>('');
  const [showModal, setShowModal] = useState(false);

  const { data: assessments, refetch } = trpc.event.getPendingMicroAssessments.useQuery();
  const { data: clinicalEvaluation } = trpc.clinicalEvaluation.getEvaluationSummary.useQuery({
    userId: 'current_user_id' // Would be dynamic in real app
  });
  const respondMutation = trpc.event.respondToMicroAssessment.useMutation({
    onSuccess: () => {
      // Close modal and reset state
      setShowModal(false);
      setCurrentAssessment(null);
      setSelectedResponse(null);
      setNotes('');
      setConfidence('confident');
      // Refetch to update the list
      refetch();
      // Show success feedback
      Alert.alert('Success', 'Thank you for your response!');
    },
    onError: (error) => {
      Alert.alert('Error', 'Failed to submit response. Please try again.');
    }
  });

  useEffect(() => {
    if (assessments) {
      setPendingAssessments(assessments as any);
      // Auto-show highest priority assessment only on initial load
      // Don't auto-show if user has manually closed the modal
      if (assessments.length > 0 && !showModal && !currentAssessment) {
        const highestPriority = assessments.reduce((prev, current) => 
          prev.priority < current.priority ? prev : current
        );
        // Only auto-show if it's a high priority (1-2) assessment
        if (highestPriority.priority <= 2) {
          setCurrentAssessment(highestPriority as any);
          setShowModal(true);
        }
      }
    }
  }, [assessments]);

  const handleResponseSelect = (value: number) => {
    setSelectedResponse(value);
  };

  const handleSubmitResponse = () => {
    if (!currentAssessment || selectedResponse === null) return;

    const responseOption = currentAssessment.question.responseOptions.find(
      opt => opt.value === selectedResponse
    );

    if (!responseOption) return;

    // Calculate actual impact based on response (-5 to +5 scale)
    const actualImpact = (selectedResponse - 3) * 1.67; // Maps 1-5 to roughly -3.34 to +3.34

    respondMutation.mutate({
      triggerId: currentAssessment.id,
      numericResponse: selectedResponse,
      responseLabel: responseOption.label,
      actualImpact,
      confidence,
      notes: notes.trim() || undefined,
    });
  };

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 1: return '#ef4444'; // Crisis - Red
      case 2: return '#f97316'; // New activity - Orange  
      case 3: return '#eab308'; // High impact - Yellow
      case 4: return '#3b82f6'; // Random sample - Blue
      case 5: return '#8b5cf6'; // Drift detection - Purple
      default: return '#6b7280';
    }
  };

  const getPriorityLabel = (triggerType: string) => {
    switch (triggerType) {
      case 'crisis_screen': return '🚨 Wellness Check';
      case 'new_activity': return '🆕 New Activity';
      case 'high_impact': return '⚡ Impact Validation';
      case 'random_sample': return '🎲 Quick Check';
      case 'drift_detection': return '📈 Pattern Update';
      default: return '💭 Assessment';
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Micro-Assessments</Text>
        <Text style={styles.subtitle}>
          Quick questions to help us learn and improve your wellness insights
        </Text>
      </View>

      <ScrollView style={styles.content}>
        {pendingAssessments.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>🎉 All caught up!</Text>
            <Text style={styles.emptySubtitle}>
              We'll notify you when there are new questions to help improve your wellness insights.
            </Text>
          </View>
        ) : (
          pendingAssessments.map((assessment, index) => (
            <TouchableOpacity
              key={assessment.id}
              style={[styles.assessmentCard, { borderLeftColor: getPriorityColor(assessment.priority) }]}
              onPress={() => {
                setCurrentAssessment(assessment);
                setShowModal(true);
              }}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.priorityLabel}>
                  {getPriorityLabel(assessment.triggerType)}
                </Text>
                {assessment.event && (
                  <Text style={styles.timeLabel}>
                    {formatTimeAgo(assessment.event.timestamp)}
                  </Text>
                )}
              </View>
              
              <Text style={styles.questionText}>
                {assessment.question.questionText}
              </Text>
              
              {assessment.event && (
                <Text style={styles.activityText}>
                  Related to: {assessment.event.description}
                </Text>
              )}
            </TouchableOpacity>
          ))
        )}
        
        {/* Clinical Evaluation Section */}
        {clinicalEvaluation && (
          <View style={styles.clinicalSection}>
            <Text style={styles.clinicalTitle}>📊 Clinical Evaluation</Text>
            <Text style={styles.clinicalSubtitle}>
              Generated from your {clinicalEvaluation.responseCount} micro-assessments
            </Text>
            
            <View style={styles.evaluationGrid}>
              {/* PAQ-9 Equivalent */}
              <View style={styles.evaluationCard}>
                <Text style={styles.evaluationLabel}>Depression (PAQ-9)</Text>
                <Text style={styles.evaluationScore}>
                  {clinicalEvaluation.paq9Score || 'N/A'}
                </Text>
                <Text style={styles.evaluationSeverity}>
                  {clinicalEvaluation.paq9Severity || 'Insufficient data'}
                </Text>
              </View>
              
              {/* GAD-7 Equivalent */}
              <View style={styles.evaluationCard}>
                <Text style={styles.evaluationLabel}>Anxiety (GAD-7)</Text>
                <Text style={styles.evaluationScore}>
                  {clinicalEvaluation.gad7Score || 'N/A'}
                </Text>
                <Text style={styles.evaluationSeverity}>
                  {clinicalEvaluation.gad7Severity || 'Insufficient data'}
                </Text>
              </View>
              
              {/* Suicide Risk */}
              <View style={[styles.evaluationCard, {
                backgroundColor: clinicalEvaluation.suicideRisk === 'high' || clinicalEvaluation.suicideRisk === 'imminent' ? '#fee2e2' : '#f9fafb'
              }]}>
                <Text style={styles.evaluationLabel}>Risk Assessment</Text>
                <Text style={[styles.evaluationScore, {
                  color: clinicalEvaluation.suicideRisk === 'high' || clinicalEvaluation.suicideRisk === 'imminent' ? '#dc2626' : '#16a34a'
                }]}>
                  {clinicalEvaluation.suicideRisk?.toUpperCase() || 'NONE'}
                </Text>
                {clinicalEvaluation.requiresImmediateAttention && (
                  <Text style={styles.urgentNotice}>⚠️ Requires attention</Text>
                )}
              </View>
            </View>
            
            {/* Data Quality */}
            <View style={styles.dataQualitySection}>
              <Text style={styles.dataQualityTitle}>Data Quality: {clinicalEvaluation.dataQuality}</Text>
              <Text style={styles.dataQualityDescription}>
                Confidence: {Math.round((clinicalEvaluation.confidenceScore || 0) * 100)}% • 
                Based on {clinicalEvaluation.responseCount} responses over {clinicalEvaluation.dateRange ? 
                Math.ceil((new Date(clinicalEvaluation.dateRange.end).getTime() - new Date(clinicalEvaluation.dateRange.start).getTime()) / (1000 * 60 * 60 * 24)) : 0} days
              </Text>
              
              {/* Coverage bars */}
              <View style={styles.coverageBars}>
                <View style={styles.coverageItem}>
                  <Text style={styles.coverageLabel}>Depression coverage</Text>
                  <View style={styles.coverageBar}>
                    <View style={[styles.coverageBarFill, { 
                      width: `${((clinicalEvaluation.assessmentCoverage?.paq9 || 0) * 100)}%`,
                      backgroundColor: (clinicalEvaluation.assessmentCoverage?.paq9 || 0) > 0.8 ? '#16a34a' : 
                                      (clinicalEvaluation.assessmentCoverage?.paq9 || 0) > 0.5 ? '#eab308' : '#dc2626'
                    }]} />
                  </View>
                </View>
                
                <View style={styles.coverageItem}>
                  <Text style={styles.coverageLabel}>Anxiety coverage</Text>
                  <View style={styles.coverageBar}>
                    <View style={[styles.coverageBarFill, { 
                      width: `${((clinicalEvaluation.assessmentCoverage?.gad7 || 0) * 100)}%`,
                      backgroundColor: (clinicalEvaluation.assessmentCoverage?.gad7 || 0) > 0.8 ? '#16a34a' : 
                                      (clinicalEvaluation.assessmentCoverage?.gad7 || 0) > 0.5 ? '#eab308' : '#dc2626'
                    }]} />
                  </View>
                </View>
              </View>
            </View>
            
            <Text style={styles.clinicalNote}>
              💡 This clinical evaluation is generated from your natural interactions, 
              providing therapists with traditional assessment data without requiring formal surveys.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Assessment Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {currentAssessment && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>
                    {getPriorityLabel(currentAssessment.triggerType)}
                  </Text>
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={() => setShowModal(false)}
                  >
                    <Text style={styles.closeButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>

                {currentAssessment.event && (
                  <View style={styles.contextCard}>
                    <Text style={styles.contextLabel}>Related Activity:</Text>
                    <Text style={styles.contextText}>
                      {currentAssessment.event.description}
                    </Text>
                  </View>
                )}

                <Text style={styles.questionTitle}>
                  {currentAssessment.question.questionText}
                </Text>

                <View style={styles.responseOptions}>
                  {currentAssessment.question.responseOptions.map((option: any) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.responseOption,
                        selectedResponse === option.value && styles.selectedOption
                      ]}
                      onPress={() => handleResponseSelect(option.value)}
                    >
                      <Text style={[
                        styles.responseText,
                        selectedResponse === option.value && styles.selectedResponseText
                      ]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.confidenceSection}>
                  <Text style={styles.sectionLabel}>How confident are you in this response?</Text>
                  <View style={styles.confidenceOptions}>
                    {['unsure', 'confident', 'very confident'].map((level) => (
                      <TouchableOpacity
                        key={level}
                        style={[
                          styles.confidenceOption,
                          confidence === level && styles.selectedConfidence
                        ]}
                        onPress={() => setConfidence(level)}
                      >
                        <Text style={[
                          styles.confidenceText,
                          confidence === level && styles.selectedConfidenceText
                        ]}>
                          {level}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.notesSection}>
                  <Text style={styles.sectionLabel}>Any additional notes? (optional)</Text>
                  <TextInput
                    style={styles.notesInput}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Any additional context or thoughts..."
                    multiline
                    maxLength={200}
                  />
                </View>

                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    selectedResponse === null && styles.submitButtonDisabled
                  ]}
                  onPress={handleSubmitResponse}
                  disabled={selectedResponse === null || respondMutation.isPending}
                >
                  <Text style={styles.submitButtonText}>
                    {respondMutation.isPending ? 'Submitting...' : 'Submit Response'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  assessmentCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priorityLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  timeLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  questionText: {
    fontSize: 16,
    color: '#334155',
    marginBottom: 8,
    lineHeight: 22,
  },
  activityText: {
    fontSize: 14,
    color: '#64748b',
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#64748b',
  },
  contextCard: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  contextLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginBottom: 4,
  },
  contextText: {
    fontSize: 14,
    color: '#334155',
  },
  questionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 20,
    lineHeight: 24,
  },
  responseOptions: {
    marginBottom: 20,
  },
  responseOption: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
  },
  selectedOption: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  responseText: {
    fontSize: 16,
    color: '#334155',
    textAlign: 'center',
  },
  selectedResponseText: {
    color: 'white',
    fontWeight: '600',
  },
  confidenceSection: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  confidenceOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  confidenceOption: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 6,
    padding: 12,
    marginHorizontal: 4,
  },
  selectedConfidence: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  confidenceText: {
    fontSize: 14,
    color: '#334155',
    textAlign: 'center',
  },
  selectedConfidenceText: {
    color: 'white',
    fontWeight: '600',
  },
  notesSection: {
    marginBottom: 24,
  },
  notesInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 16,
  },
  submitButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#94a3b8',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  
  // Clinical Evaluation Styles
  clinicalSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginTop: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  clinicalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  clinicalSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 16,
  },
  evaluationGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  evaluationCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  evaluationLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4,
    textAlign: 'center',
  },
  evaluationScore: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 2,
  },
  evaluationSeverity: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  urgentNotice: {
    fontSize: 10,
    color: '#dc2626',
    fontWeight: '600',
    marginTop: 4,
  },
  dataQualitySection: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 16,
    marginBottom: 16,
  },
  dataQualityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
    textTransform: 'capitalize',
  },
  dataQualityDescription: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 12,
  },
  coverageBars: {
    gap: 8,
  },
  coverageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  coverageLabel: {
    fontSize: 12,
    color: '#64748b',
    flex: 1,
  },
  coverageBar: {
    width: 100,
    height: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  coverageBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  clinicalNote: {
    fontSize: 12,
    color: '#64748b',
    fontStyle: 'italic',
    lineHeight: 16,
    textAlign: 'center',
  },
});