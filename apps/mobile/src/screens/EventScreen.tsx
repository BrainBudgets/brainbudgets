import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
} from 'react-native';
import { trpc } from '../lib/trpc';
import { getWellnessEmojiStatus } from '../utils/emojiWellness';

export default function EventScreen() {
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [checkInModalVisible, setCheckInModalVisible] = useState(false);
  const [immediateAssessment, setImmediateAssessment] = useState<any>(null);
  const [checkInResponse, setCheckInResponse] = useState<number | null>(null);
  const [checkInConfidence, setCheckInConfidence] = useState<string>('');

  const createEventMutation = trpc.event.create.useMutation({
    onSuccess: async (data) => {
      console.log('Event created successfully:', data);
      console.log('🎯 Starting success handler flow...');
      setDescription('');
      setIsLoading(false);
      
      // Force immediate refresh of the events list
      await refetch();
      
      // Check for immediate assessments after successful event creation
      checkForImmediateAssessment();
      
      // Reset the mutation state after showing success message
      setTimeout(() => {
        createEventMutation.reset();
      }, 3000);
    },
    onError: (error) => {
      console.error('Event creation failed:', error);
      setIsLoading(false);
    },
  });

  const { data: recentEvents, refetch, isLoading: eventsLoading } = trpc.event.getMyEvents.useQuery({
    limit: 5,
  }, {
    refetchOnWindowFocus: true,
    refetchInterval: 5000, // Auto-refresh every 5 seconds to pick up AI analysis updates
  });

  const { data: pendingAssessments, refetch: refetchAssessments } = trpc.event.getPendingMicroAssessments.useQuery();

  // Activity stats query - use activity signature for more granular tracking
  const activitySignature = selectedEvent?.aiAnalysis?.activitySignature;
  const activityType = selectedEvent?.aiAnalysis?.activityType;
  const { data: activityStats, isLoading: activityStatsLoading } = trpc.event.getActivityStats.useQuery(
    { 
      activitySignature: activitySignature || undefined,
      activityType: activityType || '', 
      timeframe: 'all' 
    },
    { enabled: !!(activitySignature || activityType) }
  );

  const respondToAssessmentMutation = trpc.event.respondToMicroAssessment.useMutation({
    onSuccess: () => {
      setCheckInModalVisible(false);
      setImmediateAssessment(null);
      setCheckInResponse(null);
      setCheckInConfidence('');
      refetchAssessments();
    },
    onError: (error) => {
      console.error('Failed to submit check-in response:', error);
      Alert.alert('Error', 'Failed to submit your response. Please try again.');
    },
  });

  const handleSubmit = () => {
    console.log('handleSubmit called', { description });
    
    if (!description.trim()) {
      Alert.alert('Error', 'Please enter an event description');
      return;
    }

    console.log('Starting event creation...');
    setIsLoading(true);
    createEventMutation.mutate({
      description: description.trim(),
      timestamp: new Date(),
    });
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDateTime = (date: Date) => {
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatActivitySignature = (signature: string) => {
    if (!signature) return '';
    
    const parts = signature.split('_');
    
    if (parts[0] === 'exercise') {
      // Format: exercise_environment_intensity_duration
      const [, environment, intensity, duration] = parts;
      return `${capitalize(intensity)} intensity ${environment} ${duration === 'brief' ? 'session' : 'workout'}`;
    } else if (parts[0] === 'work') {
      // Format: work_environment_groupSize
      const [, environment, groupSize] = parts;
      return `${capitalize(environment)} ${formatGroupSize(groupSize)} work`;
    } else if (parts[0] === 'social') {
      // Format: social_relationshipType_groupSize
      const [, relationshipType, groupSize] = parts;
      return `${capitalize(relationshipType)} ${formatGroupSize(groupSize)} social activity`;
    } else {
      // General format: activityType_environment_groupSize
      return parts.map(part => capitalize(part.replace('_', ' '))).join(' ');
    }
  };

  const capitalize = (str: string) => {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  const formatGroupSize = (groupSize: string) => {
    const sizeMap: { [key: string]: string } = {
      'solo': 'solo',
      'pair': 'paired',
      'small_group': 'small group',
      'large_group': 'group'
    };
    return sizeMap[groupSize] || groupSize;
  };

  const openEventDetails = (event: any) => {
    setSelectedEvent(event);
    setModalVisible(true);
  };

  const closeEventDetails = () => {
    setModalVisible(false);
    setSelectedEvent(null);
  };

  const checkForImmediateAssessment = () => {
    // Small delay to allow server to process and create assessment triggers
    setTimeout(async () => {
      console.log('Checking for immediate assessments...');
      
      try {
        // Fetch fresh assessments instead of relying on stale cache
        const freshAssessments = await refetchAssessments();
        const assessments = freshAssessments.data;
        
        console.log('Fresh assessments fetched:', assessments);
        
        if (assessments && assessments.length > 0) {
          // Look for immediate assessments (priority 1-3: crisis, new activity, high impact)
          const immediateAssessment = assessments.find(
            (assessment: any) => assessment.priority <= 3
          );
          
          console.log('Found immediate assessment:', immediateAssessment);
          
          if (immediateAssessment) {
            console.log('🔍 Assessment question details:', immediateAssessment.question);
            console.log('🔍 Response options:', immediateAssessment.question?.responseOptions);
            setImmediateAssessment(immediateAssessment);
            setCheckInModalVisible(true);
          }
        } else {
          console.log('No pending assessments found');
        }
      } catch (error) {
        console.error('Error fetching assessments:', error);
      }
    }, 2000); // Increased to 2 second delay for AI analysis to complete
  };

  const submitCheckInResponse = () => {
    if (checkInResponse === null || !immediateAssessment) {
      Alert.alert('Please select a response');
      return;
    }

    // Use the actual response options from the question
    const responseOptions = immediateAssessment.question?.responseOptions || [];
    const selectedOption = responseOptions.find((opt: any) => opt.value === checkInResponse);
    const responseLabel = selectedOption?.label || `Response ${checkInResponse}`;

    respondToAssessmentMutation.mutate({
      triggerId: immediateAssessment.id,
      numericResponse: checkInResponse,
      responseLabel: responseLabel,
      actualImpact: checkInResponse,
      confidence: checkInConfidence,
    });
  };

  return (
    <>
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.title}>Log Wellness Event</Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>What happened?</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="e.g., 'Went for a 30-minute walk', 'Had a stressful meeting'"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>


        <TouchableOpacity
          style={[styles.button, (isLoading || createEventMutation.isPending) && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={isLoading || createEventMutation.isPending}
        >
          <Text style={styles.buttonText}>
            {(isLoading || createEventMutation.isPending) ? 'Logging Event...' : 'Log Event'}
          </Text>
        </TouchableOpacity>
        

        {createEventMutation.isSuccess && (
          <Text style={styles.successText}>Event logged successfully!</Text>
        )}
        
        {createEventMutation.isError && (
          <Text style={styles.errorText}>
            Error: {createEventMutation.error?.message}
          </Text>
        )}
      </View>

      <View style={styles.recentSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Events</Text>
          <TouchableOpacity 
            onPress={() => refetch()} 
            disabled={eventsLoading}
            style={styles.refreshButton}
          >
            <Text style={styles.refreshButtonText}>
              {eventsLoading ? '🔄' : '↻'}
            </Text>
          </TouchableOpacity>
        </View>
        
        {eventsLoading && (
          <Text style={styles.loadingText}>Loading events...</Text>
        )}
        
        {recentEvents?.map((event) => {
          console.log('Event data:', { 
            id: event.id, 
            description: event.description,
            aiAnalyzedAt: event.aiAnalyzedAt,
            evaluated: event.evaluated,
            category: event.category 
          });
          
          return (
            <TouchableOpacity 
              key={event.id} 
              style={styles.eventCard}
              onPress={() => openEventDetails(event)}
            >
              <Text style={styles.eventDescription}>{event.description}</Text>
              <View style={styles.eventMeta}>
                <Text style={styles.eventTime}>
                  {formatTime(event.timestamp)}
                </Text>
                {event.category && (
                  <Text style={styles.eventCategory}>{event.category}</Text>
                )}
                <Text style={[
                  styles.eventStatus,
                  (event.aiAnalyzedAt || event.evaluated) ? styles.eventAnalyzed : styles.eventPending
                ]}>
                  {(event.aiAnalyzedAt || event.evaluated) ? '✓ Analyzed' : '⏳ Analyzing...'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
        {!recentEvents?.length && (
          <Text style={styles.emptyText}>No events logged yet</Text>
        )}
      </View>
    </ScrollView>

    {/* Event Details Modal */}
    <Modal
      visible={modalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={closeEventDetails}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Event Details</Text>
          <TouchableOpacity onPress={closeEventDetails} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {selectedEvent && (
            <>
              {/* Event Info */}
              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Description</Text>
                <Text style={styles.detailValue}>{selectedEvent.description}</Text>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Logged At</Text>
                <Text style={styles.detailValue}>{formatDateTime(selectedEvent.timestamp)}</Text>
              </View>

              {selectedEvent.category && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Category</Text>
                  <Text style={[styles.detailValue, styles.categoryText]}>{selectedEvent.category}</Text>
                </View>
              )}

              {selectedEvent.tags && selectedEvent.tags.length > 0 && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Tags</Text>
                  <View style={styles.tagsContainer}>
                    {selectedEvent.tags.map((tag: string, index: number) => (
                      <Text key={index} style={styles.tagChip}>{tag}</Text>
                    ))}
                  </View>
                </View>
              )}

              {/* Activity Statistics */}
              {(activityType || activitySignature) && (
                <>
                  <View style={styles.sectionDivider} />
                  <Text style={styles.sectionTitle}>📊 Activity Statistics</Text>
                  
                  {activityStatsLoading ? (
                    <View style={styles.detailSection}>
                      <Text style={styles.detailValue}>Loading activity stats...</Text>
                    </View>
                  ) : activityStats ? (
                    <>
                      <View style={styles.detailSection}>
                        <Text style={styles.detailLabel}>Activity Type</Text>
                        <Text style={[styles.detailValue, styles.activityTypeText]}>{activityType}</Text>
                      </View>
                      
                      {activitySignature && activitySignature !== activityType && (
                        <View style={styles.detailSection}>
                          <Text style={styles.detailLabel}>Activity Pattern</Text>
                          <Text style={[styles.detailValue, styles.activitySignatureText]}>
                            {formatActivitySignature(activitySignature)}
                          </Text>
                          <Text style={styles.activitySignatureHelp}>
                            This specific pattern is tracked separately for micro-assessment triggers
                          </Text>
                        </View>
                      )}
                      
                      <View style={styles.detailSection}>
                        <Text style={styles.detailLabel}>Times Logged</Text>
                        <Text style={styles.detailValue}>
                          {activityStats.totalCount} time{activityStats.totalCount !== 1 ? 's' : ''}
                          {activityStats.totalCount <= 3 && (
                            <Text style={styles.newActivityBadge}> • New Activity!</Text>
                          )}
                        </Text>
                      </View>

                      {/* Simple Calendar View - Last 30 days */}
                      {Object.keys(activityStats.eventsByDate).length > 1 && (
                        <View style={styles.detailSection}>
                          <Text style={styles.detailLabel}>Recent Activity Pattern</Text>
                          <View style={styles.calendarGrid}>
                            {(() => {
                              const today = new Date();
                              const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
                              const days = [];
                              
                              for (let d = new Date(thirtyDaysAgo); d <= today; d.setDate(d.getDate() + 1)) {
                                const dateKey = d.toISOString().split('T')[0];
                                const count = activityStats.eventsByDate[dateKey] || 0;
                                days.push(
                                  <View 
                                    key={dateKey} 
                                    style={[
                                      styles.calendarDay,
                                      count > 0 ? styles.calendarDayActive : styles.calendarDayInactive
                                    ]}
                                  >
                                    {count > 1 && <Text style={styles.calendarDayCount}>{count}</Text>}
                                  </View>
                                );
                              }
                              
                              return days;
                            })()}
                          </View>
                          <Text style={styles.calendarLegend}>
                            Past 30 days • Darker = activity logged
                          </Text>
                        </View>
                      )}

                      {/* Recent Events Summary */}
                      {activityStats.recentEvents && activityStats.recentEvents.length > 1 && (
                        <View style={styles.detailSection}>
                          <Text style={styles.detailLabel}>Recent Sessions</Text>
                          {activityStats.recentEvents.slice(0, 3).map((event, index) => (
                            <Text key={event.id} style={styles.recentEventText}>
                              {index + 1}. {new Date(event.timestamp).toLocaleDateString()} - {event.description.substring(0, 40)}{event.description.length > 40 ? '...' : ''}
                            </Text>
                          ))}
                          {activityStats.recentEvents.length > 3 && (
                            <Text style={styles.moreEventsText}>
                              + {activityStats.recentEvents.length - 3} more sessions
                            </Text>
                          )}
                        </View>
                      )}
                    </>
                  ) : null}
                </>
              )}

              {/* AI Analysis Results */}
              {(selectedEvent.aiAnalyzedAt || selectedEvent.evaluated) && (
                <>
                  <View style={styles.sectionDivider} />
                  <Text style={styles.sectionTitle}>AI Analysis Results</Text>
                  
                  {selectedEvent.aiAnalyzedAt && (
                    <View style={styles.detailSection}>
                      <Text style={styles.detailLabel}>Analyzed At</Text>
                      <Text style={styles.detailValue}>{formatDateTime(selectedEvent.aiAnalyzedAt)}</Text>
                    </View>
                  )}

                  {selectedEvent.aiConfidence && (
                    <View style={styles.detailSection}>
                      <Text style={styles.detailLabel}>AI Confidence</Text>
                      <Text style={styles.detailValue}>{Math.round(selectedEvent.aiConfidence * 100)}%</Text>
                    </View>
                  )}


                  {/* Cohesive Analysis Story */}
                  {selectedEvent.aiAnalysis?.detailedAnalysis && (
                    <>
                      {/* Analysis Summary Card */}
                      <View style={[styles.detailSection, styles.summaryCard]}>
                        <Text style={styles.summaryTitle}>🎯 Analysis Summary</Text>
                        <Text style={styles.summaryText}>
                          This <Text style={styles.highlightText}>{selectedEvent.aiAnalysis.detailedAnalysis.primaryType}</Text> activity
                          with <Text style={styles.highlightText}>{selectedEvent.aiAnalysis.detailedAnalysis.energyPattern.replace('_', ' ')}</Text> pattern
                          was performed in a <Text style={styles.highlightText}>{selectedEvent.aiAnalysis.detailedAnalysis.environment}</Text> environment
                          with <Text style={styles.highlightText}>{selectedEvent.aiAnalysis.detailedAnalysis.groupSize.replace('_', ' ')}</Text> setting.
                        </Text>
                        
                        {/* Key Drivers */}
                        <View style={styles.driversContainer}>
                          <Text style={styles.driversTitle}>Key Impact Drivers:</Text>
                          {selectedEvent.aiAnalysis.detailedAnalysis.intensityComponents && 
                            (() => {
                              const components = selectedEvent.aiAnalysis.detailedAnalysis.intensityComponents;
                              const topDrivers = Object.entries(components)
                                .sort(([,a], [,b]) => (b as number) - (a as number))
                                .slice(0, 3);
                              
                              return topDrivers.map(([key, value], index) => (
                                <View key={key} style={styles.driverItem}>
                                  <Text style={styles.driverRank}>#{index + 1}</Text>
                                  <Text style={styles.driverName}>{key.charAt(0).toUpperCase() + key.slice(1)}</Text>
                                  <View style={styles.driverBar}>
                                    <View style={[styles.driverBarFill, { width: `${(value as number) * 10}%` }]} />
                                    <Text style={styles.driverValue}>{value}/10</Text>
                                  </View>
                                </View>
                              ));
                            })()
                          }
                        </View>
                      </View>

                      {/* Impact Flow Explanation */}
                      <View style={styles.detailSection}>
                        <Text style={styles.detailLabel}>🔄 How This Creates Your Wellness Impact</Text>
                        <View style={styles.flowContainer}>
                          
                          {/* Step 1: Core Demands */}
                          <View style={styles.flowStep}>
                            <View style={styles.stepNumber}>
                              <Text style={styles.stepNumberText}>1</Text>
                            </View>
                            <View style={styles.stepContent}>
                              <Text style={styles.stepTitle}>Activity Demands</Text>
                              <Text style={styles.stepDescription}>
                                {(() => {
                                  const components = selectedEvent.aiAnalysis.detailedAnalysis.intensityComponents;
                                  const highest = Object.entries(components).reduce((a, b) => (a[1] as number) > (b[1] as number) ? a : b);
                                  const level = (highest[1] as number) > 7 ? 'high' : (highest[1] as number) > 4 ? 'moderate' : 'low';
                                  return `Primary ${highest[0]} demand (${highest[1]}/10) creates ${level} intensity`;
                                })()}
                              </Text>
                              <View style={styles.miniMetrics}>
                                {Object.entries(selectedEvent.aiAnalysis.detailedAnalysis.intensityComponents).map(([key, value]) => (
                                  <View key={key} style={styles.miniMetric}>
                                    <Text style={styles.miniMetricLabel}>{key.charAt(0).toUpperCase()}</Text>
                                    <View style={[styles.miniBar, { width: Math.max(8, (value as number) * 3) }]} />
                                  </View>
                                ))}
                              </View>
                            </View>
                          </View>

                          <View style={styles.flowArrow}>
                            <Text style={styles.flowArrowText}>↓</Text>
                          </View>

                          {/* Step 2: Context Modulation */}
                          <View style={styles.flowStep}>
                            <View style={styles.stepNumber}>
                              <Text style={styles.stepNumberText}>2</Text>
                            </View>
                            <View style={styles.stepContent}>
                              <Text style={styles.stepTitle}>Context Influence</Text>
                              <Text style={styles.stepDescription}>
                                {(() => {
                                  const novelty = selectedEvent.aiAnalysis.detailedAnalysis.novelty;
                                  const autonomy = selectedEvent.aiAnalysis.detailedAnalysis.autonomy;
                                  if (autonomy > 7) return `High autonomy (${autonomy}/10) amplifies positive effects`;
                                  if (novelty > 7) return `High novelty (${novelty}/10) adds excitement but potential stress`;
                                  if (novelty < 3) return `Familiar routine (${novelty}/10) provides comfort and predictability`;
                                  return `Moderate novelty (${novelty}/10) and autonomy (${autonomy}/10) balance challenge and control`;
                                })()}
                              </Text>
                              <View style={styles.contextChips}>
                                <View style={[styles.contextChip, styles.environmentChip]}>
                                  <Text style={styles.contextChipText}>{selectedEvent.aiAnalysis.detailedAnalysis.environment}</Text>
                                </View>
                                <View style={[styles.contextChip, styles.socialChip]}>
                                  <Text style={styles.contextChipText}>{selectedEvent.aiAnalysis.detailedAnalysis.groupSize.replace('_', ' ')}</Text>
                                </View>
                              </View>
                            </View>
                          </View>

                          <View style={styles.flowArrow}>
                            <Text style={styles.flowArrowText}>↓</Text>
                          </View>

                          {/* Step 3: Personal Alignment */}
                          <View style={styles.flowStep}>
                            <View style={styles.stepNumber}>
                              <Text style={styles.stepNumberText}>3</Text>
                            </View>
                            <View style={styles.stepContent}>
                              <Text style={styles.stepTitle}>Personal Fit</Text>
                              <Text style={styles.stepDescription}>
                                {(() => {
                                  const skill = selectedEvent.aiAnalysis.detailedAnalysis.skillAlignment;
                                  const growth = selectedEvent.aiAnalysis.detailedAnalysis.growthPotential;
                                  if (skill > 7 && growth > 7) return `Perfect challenge level promotes flow and development`;
                                  if (skill < 4) return `Skill mismatch may cause frustration or boredom`;
                                  if (growth > 7) return `High growth potential creates learning opportunities`;
                                  return `Moderate skill alignment provides steady engagement`;
                                })()}
                              </Text>
                              <View style={styles.alignmentMetrics}>
                                <View style={styles.alignmentItem}>
                                  <Text style={styles.alignmentLabel}>Skill Match</Text>
                                  <Text style={styles.alignmentValue}>{selectedEvent.aiAnalysis.detailedAnalysis.skillAlignment}/10</Text>
                                </View>
                                <View style={styles.alignmentItem}>
                                  <Text style={styles.alignmentLabel}>Growth</Text>
                                  <Text style={styles.alignmentValue}>{selectedEvent.aiAnalysis.detailedAnalysis.growthPotential}/10</Text>
                                </View>
                              </View>
                            </View>
                          </View>

                          <View style={styles.flowArrow}>
                            <Text style={styles.flowArrowText}>↓</Text>
                          </View>

                          {/* Step 4: Final Impact */}
                          <View style={[styles.flowStep, styles.finalStep]}>
                            <View style={[styles.stepNumber, styles.finalStepNumber]}>
                              <Text style={styles.stepNumberText}>✓</Text>
                            </View>
                            <View style={styles.stepContent}>
                              <Text style={styles.stepTitle}>Wellness Impact</Text>
                              <Text style={styles.stepDescription}>
                                All factors combine to create your personalized wellness effects
                              </Text>
                              <View style={styles.finalImpactContainer}>
                                {Object.entries(selectedEvent.wellnessImpact).map(([dimension, score]) => {
                                  // Convert score to 0-100 scale for emoji calculation
                                  const currentValue = 50; // Assume neutral baseline
                                  const projectedValue = Math.max(0, Math.min(100, currentValue + (score as number) * 5));
                                  const emojiStatus = getWellnessEmojiStatus(projectedValue, dimension as any);
                                  
                                  return (
                                    <View key={dimension} style={styles.finalImpactItem}>
                                      <View style={styles.impactEmojiContainer}>
                                        <Text style={styles.impactEmoji}>{emojiStatus.emoji}</Text>
                                        <View style={styles.impactLabelContainer}>
                                          <Text style={styles.finalImpactLabel}>{dimension.charAt(0).toUpperCase() + dimension.slice(1)}</Text>
                                          <Text style={styles.impactEmojiLabel}>{emojiStatus.label}</Text>
                                        </View>
                                      </View>
                                      <View style={styles.impactScoreContainer}>
                                        <Text style={[
                                          styles.finalImpactScore,
                                          { color: (score as number) >= 0 ? '#4CAF50' : '#F44336' }
                                        ]}>
                                          {(score as number) >= 0 ? '+' : ''}{score}
                                        </Text>
                                        <Text style={styles.impactDirection}>
                                          {(score as number) > 3 ? '⬆️' : (score as number) < -3 ? '⬇️' : '➡️'}
                                        </Text>
                                      </View>
                                    </View>
                                  );
                                })}
                              </View>
                            </View>
                          </View>
                        </View>
                      </View>
                    </>
                  )}

                  {/* AI Insights */}
                  {selectedEvent.aiAnalysis?.insights && (
                    <View style={styles.detailSection}>
                      <Text style={styles.detailLabel}>💡 AI Insights</Text>
                      {selectedEvent.aiAnalysis.insights.map((insight: string, index: number) => (
                        <Text key={index} style={styles.insightText}>• {insight}</Text>
                      ))}
                    </View>
                  )}
                </>
              )}

              {(!selectedEvent.aiAnalyzedAt && !selectedEvent.evaluated) && (
                <View style={styles.analysisPlaceholder}>
                  <Text style={styles.analysisPlaceholderText}>⏳ AI analysis in progress...</Text>
                  <Text style={styles.analysisPlaceholderSubtext}>Results will appear here once complete</Text>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>

    {/* Immediate Check-in Modal */}
    <Modal
      visible={checkInModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Quick Check-in</Text>
          <TouchableOpacity 
            style={styles.closeButton}
            onPress={() => setCheckInModalVisible(false)}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {immediateAssessment && (
            <>
              <View style={styles.checkInCard}>
                <View style={styles.checkInHeader}>
                  <Text style={styles.checkInTitle}>
                    {immediateAssessment.triggerType === 'crisis_screen' && '🚨 Wellness Check'}
                    {immediateAssessment.triggerType === 'new_activity' && '🆕 New Activity Feedback'}
                    {immediateAssessment.triggerType === 'high_impact' && '⚡ Impact Validation'}
                  </Text>
                </View>

                <Text style={styles.checkInDescription}>
                  {immediateAssessment.question?.questionText || 'How did this activity affect you?'}
                </Text>

                <View style={styles.responseOptions}>
                  {(() => {
                    const responseOptions = immediateAssessment.question?.responseOptions;
                    
                    // If no response options, provide appropriate fallback based on question type
                    const fallbackOptions = immediateAssessment.triggerType === 'crisis_screen' ? [
                      { value: 1, label: 'Much worse' },
                      { value: 2, label: 'Worse' },
                      { value: 3, label: 'Same' },
                      { value: 4, label: 'Better' },
                      { value: 5, label: 'Much better' }
                    ] : [
                      { value: 1, label: 'Not at all' },
                      { value: 2, label: 'A little bit' },
                      { value: 3, label: 'Moderately' },
                      { value: 4, label: 'Quite a bit' },
                      { value: 5, label: 'Extremely' }
                    ];
                    
                    const options = responseOptions && responseOptions.length > 0 ? responseOptions : fallbackOptions;
                    console.log('🎯 Using response options:', options);
                    
                    return options.map((option: any) => (
                      <TouchableOpacity
                        key={option.value}
                        style={[
                          styles.responseOption,
                          checkInResponse === option.value && styles.responseOptionSelected
                        ]}
                        onPress={() => setCheckInResponse(option.value)}
                      >
                        <Text style={[
                          styles.responseOptionText,
                          checkInResponse === option.value && styles.responseOptionTextSelected
                        ]}>
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    ));
                  })()}
                </View>

                <View style={styles.confidenceSection}>
                  <Text style={styles.confidenceLabel}>How confident are you in this response?</Text>
                  <View style={styles.confidenceOptions}>
                    {['unsure', 'confident', 'very_confident'].map((level) => (
                      <TouchableOpacity
                        key={level}
                        style={[
                          styles.confidenceOption,
                          checkInConfidence === level && styles.confidenceOptionSelected
                        ]}
                        onPress={() => setCheckInConfidence(level)}
                      >
                        <Text style={[
                          styles.confidenceOptionText,
                          checkInConfidence === level && styles.confidenceOptionTextSelected
                        ]}>
                          {level === 'unsure' && 'Unsure'}
                          {level === 'confident' && 'Confident'}
                          {level === 'very_confident' && 'Very Confident'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    (!checkInResponse || respondToAssessmentMutation.isLoading) && styles.submitButtonDisabled
                  ]}
                  onPress={submitCheckInResponse}
                  disabled={!checkInResponse || respondToAssessmentMutation.isLoading}
                >
                  <Text style={styles.submitButtonText}>
                    {respondToAssessmentMutation.isLoading ? 'Submitting...' : 'Submit Response'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  form: {
    backgroundColor: 'white',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 24,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  recentSection: {
    margin: 16,
    marginTop: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  refreshButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  refreshButtonText: {
    fontSize: 18,
    color: '#007AFF',
  },
  loadingText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  eventCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  eventDescription: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
  },
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  eventTime: {
    fontSize: 14,
    color: '#666',
    marginRight: 12,
  },
  eventCategory: {
    fontSize: 14,
    color: '#007AFF',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 12,
  },
  eventStatus: {
    fontSize: 12,
    fontWeight: '500',
  },
  eventAnalyzed: {
    color: '#4CAF50',
  },
  eventPending: {
    color: '#FF9800',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 20,
  },
  successText: {
    fontSize: 14,
    color: '#4CAF50',
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    color: '#F44336',
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '600',
  },
  
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  detailSection: {
    marginBottom: 20,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  categoryText: {
    color: '#007AFF',
    fontWeight: '600',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    textAlign: 'center',
    alignSelf: 'flex-start',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    backgroundColor: '#f0f0f0',
    color: '#333',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    fontSize: 14,
    fontWeight: '500',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  insightText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
    marginBottom: 8,
  },
  analysisPlaceholder: {
    backgroundColor: 'white',
    padding: 32,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  analysisPlaceholderText: {
    fontSize: 18,
    color: '#FF9800',
    fontWeight: '600',
    marginBottom: 8,
  },
  analysisPlaceholderSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  
  // Cohesive Analysis Styles
  summaryCard: {
    backgroundColor: '#F8F9FA',
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 16,
  },
  highlightText: {
    fontWeight: 'bold',
    color: '#007AFF',
  },
  driversContainer: {
    marginTop: 8,
  },
  driversTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
    marginBottom: 12,
  },
  driverItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  driverRank: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#007AFF',
    width: 24,
  },
  driverName: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    width: 80,
  },
  driverBar: {
    flex: 1,
    height: 16,
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  driverBarFill: {
    height: '100%',
    backgroundColor: '#2196F3',
    borderRadius: 8,
  },
  driverValue: {
    position: 'absolute',
    width: '100%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: '#333',
    lineHeight: 16,
  },
  
  // Flow Container Styles
  flowContainer: {
    gap: 0,
  },
  flowStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  finalStep: {
    backgroundColor: '#F8FFF8',
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 4,
  },
  finalStepNumber: {
    backgroundColor: '#4CAF50',
  },
  stepNumberText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  stepDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  flowArrow: {
    alignItems: 'center',
    marginVertical: 4,
  },
  flowArrowText: {
    fontSize: 24,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  
  // Mini Metrics in Step 1
  miniMetrics: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  miniMetric: {
    alignItems: 'center',
    gap: 4,
  },
  miniMetricLabel: {
    fontSize: 10,
    color: '#666',
    fontWeight: '600',
  },
  miniBar: {
    height: 4,
    backgroundColor: '#2196F3',
    borderRadius: 2,
    minWidth: 8,
  },
  
  // Context Chips in Step 2
  contextChips: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  contextChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  environmentChip: {
    backgroundColor: '#E8F5E8',
  },
  socialChip: {
    backgroundColor: '#FFF3E0',
  },
  contextChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    textTransform: 'capitalize',
  },
  
  // Alignment Metrics in Step 3
  alignmentMetrics: {
    flexDirection: 'row',
    gap: 16,
  },
  alignmentItem: {
    alignItems: 'center',
    flex: 1,
  },
  alignmentLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    marginBottom: 4,
  },
  alignmentValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  
  // Final Impact in Step 4
  finalImpactContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  finalImpactItem: {
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 8,
    borderRadius: 8,
    minWidth: 60,
  },
  finalImpactLabel: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
    marginBottom: 2,
    textAlign: 'center',
  },
  finalImpactScore: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  
  // Emoji-enhanced impact display styles
  impactEmojiContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  impactEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  impactLabelContainer: {
    flex: 1,
  },
  impactEmojiLabel: {
    fontSize: 10,
    color: '#888',
    fontWeight: '500',
  },
  impactScoreContainer: {
    alignItems: 'center',
    gap: 2,
  },
  impactDirection: {
    fontSize: 12,
  },

  // Check-in Modal Styles
  checkInCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  checkInHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  checkInTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  checkInDescription: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 24,
    textAlign: 'center',
  },
  responseOptions: {
    marginBottom: 24,
  },
  responseOption: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
    backgroundColor: '#fafafa',
  },
  responseOptionSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#E3F2FD',
  },
  responseOptionText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
  responseOptionTextSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
  confidenceSection: {
    marginBottom: 24,
  },
  confidenceLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  confidenceOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  confidenceOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fafafa',
  },
  confidenceOptionSelected: {
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E8',
  },
  confidenceOptionText: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
  },
  confidenceOptionTextSelected: {
    color: '#4CAF50',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  
  // Activity Statistics Styles
  activityTypeText: {
    fontWeight: '600',
    color: '#007AFF',
  },
  activitySignatureText: {
    fontWeight: '500',
    color: '#34C759',
  },
  activitySignatureHelp: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
  newActivityBadge: {
    color: '#4CAF50',
    fontWeight: '600',
    fontSize: 12,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    marginBottom: 8,
  },
  calendarDay: {
    width: 12,
    height: 12,
    margin: 1,
    borderRadius: 2,
  },
  calendarDayActive: {
    backgroundColor: '#007AFF',
  },
  calendarDayInactive: {
    backgroundColor: '#e0e0e0',
  },
  calendarDayCount: {
    fontSize: 8,
    color: 'white',
    textAlign: 'center',
    lineHeight: 12,
    fontWeight: 'bold',
  },
  calendarLegend: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  recentEventText: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
    lineHeight: 16,
  },
  moreEventsText: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 4,
  },
});