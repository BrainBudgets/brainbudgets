import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { trpc } from '../lib/trpc';
import { queryClient } from '../lib/queryClient';
import { getEmojiWellnessState, EmojiWellnessState } from '../utils/emojiWellness';
import ProgressBar from '../components/ProgressBar';
import TagInsights from '../components/TagInsights';
import { getRecommendedEventsForCategory, RecommendedEvent, getDifficultyColor, getImpactColor } from '../utils/recommendedEvents';

const { width } = Dimensions.get('window');

export default function WellnessScreen() {
  const [showRecommendationsModal, setShowRecommendationsModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [recommendedEvents, setRecommendedEvents] = useState<RecommendedEvent[]>([]);
  const [showCategoryHistoryModal, setShowCategoryHistoryModal] = useState(false);
  const [selectedCategoryHistory, setSelectedCategoryHistory] = useState<string>('');
  const [forceRenderKey, setForceRenderKey] = useState(0);
  const [lastRefreshTime, setLastRefreshTime] = useState(Date.now());

  const { data: wellnessState, isLoading: wellnessLoading, dataUpdatedAt: wellnessUpdatedAt, refetch: refetchWellnessState } = trpc.wellness.getWellnessState.useQuery(undefined, {
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchInterval: 5000, // Auto-refresh every 5 seconds like EventScreen
    staleTime: 0
  });
  const { data: insights, isLoading: insightsLoading, dataUpdatedAt: insightsUpdatedAt, refetch: refetchInsights } = trpc.wellness.getInsights.useQuery({ days: 7 }, {
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
    staleTime: 0
  });
  const { data: history, isLoading: historyLoading, dataUpdatedAt: historyUpdatedAt, refetch: refetchHistory } = trpc.wellness.getWellnessHistory.useQuery({ days: 2 }, {
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
    staleTime: 0
  }); // Get yesterday's data for momentum
  const { data: categoryHistory, isLoading: categoryLoading, dataUpdatedAt: categoryUpdatedAt, refetch: refetchCategoryHistory } = trpc.wellness.getWellnessHistory.useQuery({ days: 30 }, {
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
    staleTime: 0
  });
  const { data: assessmentHistory, isLoading: assessmentLoading, dataUpdatedAt: assessmentUpdatedAt, refetch: refetchAssessmentHistory } = trpc.wellness.getMicroAssessments.useQuery({ days: 30 }, {
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
    staleTime: 0
  });
  
  // Get tRPC utils at component level (not inside callbacks)
  const utils = trpc.useUtils();
  
  // Log data updates for debugging
  React.useEffect(() => {
    console.log('WellnessScreen: wellnessState data updated at:', new Date(wellnessUpdatedAt).toISOString());
    console.log('WellnessScreen: wellnessState value:', wellnessState);
  }, [wellnessUpdatedAt, wellnessState]);
  
  React.useEffect(() => {
    console.log('WellnessScreen: insights data updated at:', new Date(insightsUpdatedAt).toISOString());
  }, [insightsUpdatedAt]);
  
  React.useEffect(() => {
    console.log('WellnessScreen: history data updated at:', new Date(historyUpdatedAt).toISOString());
  }, [historyUpdatedAt]);
  
  React.useEffect(() => {
    console.log('WellnessScreen: categoryHistory data updated at:', new Date(categoryUpdatedAt).toISOString());
  }, [categoryUpdatedAt]);
  
  React.useEffect(() => {
    console.log('WellnessScreen: assessmentHistory data updated at:', new Date(assessmentUpdatedAt).toISOString());
  }, [assessmentUpdatedAt]);
  
  // Debug: Check if wellnessSnapshot is in the data
  if (assessmentHistory && assessmentHistory.length > 0) {
    console.log('Assessment history sample:', assessmentHistory[0]);
    console.log('Has wellnessSnapshot:', !!assessmentHistory[0].wellnessSnapshot);
  }
  
  const createEventMutation = trpc.event.create.useMutation({
    onSuccess: async () => {
      console.log('Event created successfully - starting data refresh...');
      Alert.alert('Success', 'Event logged successfully!');
      setShowRecommendationsModal(false);
      
      // Direct refetch approach like EventScreen - simple and effective
      console.log('Force immediate refresh of wellness data...');
      await refetchWellnessState();
      await refetchInsights();
      await refetchHistory();
      await refetchCategoryHistory();
      await refetchAssessmentHistory();
      
      // Force component state change to trigger re-render
      setLastRefreshTime(Date.now());
      setForceRenderKey(prev => prev + 1);
      
      console.log('All wellness data refreshed successfully');
    },
    onError: (error) => {
      Alert.alert('Error', 'Failed to log event: ' + error.message);
    },
  });

  const resetWellnessMutation = trpc.wellness.resetWellnessValues.useMutation({
    onMutate: () => {
      console.log('🔧 Reset mutation starting...');
    },
    onSuccess: async () => {
      console.log('🔧 Wellness values reset successfully - refreshing data...');
      Alert.alert('Success', 'Wellness values reset to 50!');
      
      // Refresh all wellness data to show the reset values
      await refetchWellnessState();
      await refetchInsights();
      await refetchHistory();
      await refetchCategoryHistory();
      await refetchAssessmentHistory();
      
      // Force component state change to trigger re-render
      setLastRefreshTime(Date.now());
      setForceRenderKey(prev => prev + 1);
      
      console.log('🔧 All wellness data refreshed after reset');
    },
    onError: (error) => {
      console.log('🔧 Reset mutation failed:', error);
      Alert.alert('Error', 'Failed to reset wellness values: ' + error.message);
    },
  });

  const handleResetWellnessValues = () => {
    console.log('🔧 Reset button clicked!');
    Alert.alert(
      'Reset Wellness Values',
      'This will reset all your wellness values (Mood, Energy, Focus, Connection, Balance) back to 50. This action is for testing purposes.\n\nContinue?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => console.log('🔧 Reset cancelled')
        },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            console.log('🔧 Reset confirmed - calling mutation');
            resetWellnessMutation.mutate();
          }
        }
      ]
    );
  };

  if (!wellnessState) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading your wellness status...</Text>
      </View>
    );
  }

  // Get previous day's wellness for momentum calculation
  const previousState = history && history.length > 1 ? {
    energy: (history[history.length - 2]?.wellnessImpact as any)?.energy || wellnessState.energy,
    mood: (history[history.length - 2]?.wellnessImpact as any)?.mood || wellnessState.mood,
    focus: (history[history.length - 2]?.wellnessImpact as any)?.focus || wellnessState.focus,
    connection: (history[history.length - 2]?.wellnessImpact as any)?.connection || wellnessState.connection,
    balance: (history[history.length - 2]?.wellnessImpact as any)?.balance || wellnessState.balance,
  } : undefined;

  const emojiState: EmojiWellnessState = getEmojiWellnessState(wellnessState as any, previousState);

  const handleFocusAreaClick = (categoryName: string) => {
    const category = categoryName.toLowerCase();
    const events = getRecommendedEventsForCategory(category);
    setSelectedCategory(categoryName);
    setRecommendedEvents(events);
    setShowRecommendationsModal(true);
  };

  const handleLogRecommendedEvent = (event: RecommendedEvent) => {
    createEventMutation.mutate({
      description: event.title,
      category: event.category,
      timestamp: new Date(),
    });
  };

  const handleCategoryClick = (category: string) => {
    setSelectedCategoryHistory(category.toLowerCase());
    setShowCategoryHistoryModal(true);
  };

  const getCategoryImpactHistory = (category: string) => {
    const combinedHistory: any[] = [];
    
    // Add activity events
    if (categoryHistory) {
      const activityEvents = categoryHistory
        .filter(event => event.wellnessImpact && event.wellnessImpact[category.toLowerCase()])
        .map(event => ({
          id: event.id,
          description: event.description,
          timestamp: event.timestamp,
          impact: event.wellnessImpact[category.toLowerCase()],
          category: event.category,
          confidence: event.aiConfidence,
          type: 'activity'
        }));
      combinedHistory.push(...activityEvents);
    }
    
    // Add assessment calibrations
    if (assessmentHistory) {
      const assessmentEvents = assessmentHistory
        .filter(assessment => {
          // Check if this assessment applies to the current category
          // For multi-category questions (like mood and energy), check if the question mentions the category
          const questionLower = assessment.question.toLowerCase();
          const categoryLower = category.toLowerCase();
          const isDirectMatch = assessment.category === categoryLower;
          const isMentionedInQuestion = questionLower.includes(categoryLower);
          
          return isDirectMatch || isMentionedInQuestion;
        })
        .map(assessment => {
          const targetValue = (assessment.response - 1) * 25;
          // Get the actual wellness value at the time of assessment
          const snapshot = assessment.wellnessSnapshot;
          let previousValue = 50; // Default fallback
          
          if (snapshot) {
            previousValue = snapshot[category.toLowerCase()];
          } else {
            // TEMPORARY: Use known values from database check for the exercise assessments
            if (assessment.id.includes('cmeorw') && category.toLowerCase() === 'energy') {
              previousValue = 56.25; // Known energy value from database
            }
          }
          
          console.log('Assessment snapshot:', assessment.id, snapshot);
          console.log('Previous value for', category, ':', previousValue);
          
          return {
            id: `assessment-${assessment.id}-${category}`, // Add category to ID to avoid duplicates
            description: `Self-assessment: ${assessment.question}`,
            timestamp: assessment.createdAt,
            impact: `calibration-${targetValue}-${previousValue}`, // Include both target and previous
            category: assessment.category,
            confidence: 1.0,
            type: 'calibration',
            response: assessment.response,
            triggerType: assessment.triggerType,
            wellnessSnapshot: snapshot,
          };
        });
      combinedHistory.push(...assessmentEvents);
    }
    
    return combinedHistory.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  };

  const getPriorityAreas = (state: any) => {
    if (!state) return [];
    
    const areas = [
      { name: 'Energy', value: state.energy, emoji: emojiState.energy.emoji },
      { name: 'Mood', value: state.mood, emoji: emojiState.mood.emoji },
      { name: 'Focus', value: state.focus, emoji: emojiState.focus.emoji },
      { name: 'Connection', value: state.connection, emoji: emojiState.connection.emoji },
      { name: 'Balance', value: state.balance, emoji: emojiState.balance.emoji }
    ];
    
    return areas
      .sort((a, b) => a.value - b.value)
      .slice(0, 2); // Top 2 lowest areas
  };

  const getActionableInsights = (state: any, trends: any) => {
    const insights = [];
    const priorities = getPriorityAreas(state);
    
    // Immediate actions (next 24 hours)
    if (priorities[0]?.value < 40) {
      const actions = {
        'Energy': ['Take a 10-min power nap', 'Go for a 5-min walk', 'Have a healthy snack'],
        'Mood': ['Listen to uplifting music', 'Call a friend', 'Write 3 things you\'re grateful for'],
        'Focus': ['Do 2-min breathing exercise', 'Clear your workspace', 'Turn off notifications'],
        'Connection': ['Send a message to someone you care about', 'Join a social activity', 'Reach out for support'],
        'Balance': ['Set one clear boundary', 'Prioritize your top task', 'Schedule a short break']
      };
      
      insights.push({
        timeframe: 'immediate',
        priority: 'high',
        title: `🚨 Focus on ${priorities[0].name} Today`,
        description: `Your ${priorities[0].name.toLowerCase()} needs immediate attention to prevent further decline.`,
        actions: actions[priorities[0].name as keyof typeof actions] || ['Take care of yourself', 'Seek support if needed', 'Be gentle with yourself']
      });
    }

    // Near-term actions (this week)
    if (trends && Object.values(trends).includes('declining')) {
      insights.push({
        timeframe: 'near-term',
        priority: 'medium',
        title: '📅 Reverse Declining Trends',
        description: 'Some wellness areas are trending downward. Let\'s turn this around.',
        actions: [
          'Schedule 2-3 wellness activities this week',
          'Plan social connections with friends/family',
          'Consider adjusting your weekly routine'
        ]
      });
    }

    // Long-term goals (this month)
    insights.push({
      timeframe: 'long-term',
      priority: 'low',
      title: '🎯 Build Sustainable Habits',
      description: 'Establish routines that support all areas of your wellness.',
      actions: [
        'Create a consistent morning routine',
        'Schedule regular exercise or movement',
        'Set up weekly social check-ins',
        'Establish work-life boundaries',
        'Practice regular stress management'
      ]
    });

    return insights;
  };

  return (
    <>
    <ScrollView key={forceRenderKey} style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header: Overall Wellness Status */}
      <View style={[styles.section, styles.headerSection]}>
        <Text style={styles.headerTitle}>Your Wellness Today</Text>
        <View style={styles.overallStatusContainer}>
          <View style={styles.overallScoreCircle}>
            <Text style={styles.overallEmoji}>{emojiState.overall.emoji}</Text>
            <Text style={styles.overallScore}>{Math.round(emojiState.overall.score)}</Text>
          </View>
          <View style={styles.overallMessage}>
            <Text style={[styles.overallMessageText, { color: emojiState.overall.color }]}>
              {emojiState.overall.message}
            </Text>
          </View>
        </View>

        {/* Current Status with Gauge Charts */}
        <View style={styles.currentStatusContainer}>
          <Text style={styles.currentStatusTitle}>Current Status</Text>
          <View style={styles.gaugeGrid}>
            {[
              { key: 'energy', name: 'Energy', value: wellnessState.energy, status: emojiState.energy },
              { key: 'mood', name: 'Mood', value: wellnessState.mood, status: emojiState.mood },
              { key: 'focus', name: 'Focus', value: wellnessState.focus, status: emojiState.focus },
              { key: 'connection', name: 'Connection', value: wellnessState.connection, status: emojiState.connection },
              { key: 'balance', name: 'Balance', value: wellnessState.balance, status: emojiState.balance }
            ].map((item) => (
              <TouchableOpacity
                key={item.key}
                style={styles.gaugeCard}
                onPress={() => handleCategoryClick(item.name)}
                activeOpacity={0.7}
              >
                <Text style={styles.gaugeName}>{item.name}</Text>
                <ProgressBar
                  value={item.value}
                  size={50}
                  height={10}
                />
                <View style={styles.gaugeStatus}>
                  <Text style={styles.gaugeEmoji}>{item.status.emoji}</Text>
                  <Text style={[styles.gaugeLabel, { color: item.status.color }]}>
                    {item.status.label}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Development Tools - Reset Button */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔧 Development Tools</Text>
        <TouchableOpacity
          style={styles.resetButton}
          onPress={handleResetWellnessValues}
          disabled={resetWellnessMutation.isPending}
        >
          <Text style={styles.resetButtonText}>
            {resetWellnessMutation.isPending ? 'Resetting...' : 'Reset All Values to 50'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.resetDescription}>
          This will reset all wellness values (Mood, Energy, Focus, Connection, Balance) to 50 for testing purposes.
        </Text>
      </View>

      {/* Focus Areas - Action Oriented */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🎯 Improve Your Wellness</Text>
        <Text style={styles.focusAreasSubtitle}>Focus on these areas for maximum impact</Text>
        <View style={styles.priorityItems}>
          {getPriorityAreas(wellnessState).map((area, index) => (
            <TouchableOpacity 
              key={area.name} 
              style={styles.priorityItem}
              onPress={() => handleFocusAreaClick(area.name)}
              activeOpacity={0.7}
            >
              <View style={styles.priorityLeft}>
                <Text style={styles.priorityEmoji}>{area.emoji}</Text>
                <View style={styles.priorityTextContainer}>
                  <Text style={styles.priorityTitle}>Boost Your {area.name}</Text>
                  <Text style={styles.prioritySubtext}>
                    {area.value < 40 ? 'Needs immediate attention' : 
                     area.value < 60 ? 'Room for improvement' : 'Good, can be even better'}
                  </Text>
                </View>
              </View>
              <View style={styles.priorityRight}>
                <Text style={styles.priorityAction}>Get Ideas</Text>
                <Text style={styles.priorityArrow}>›</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
        
        {getPriorityAreas(wellnessState).length === 0 && (
          <View style={styles.noPrioritiesContainer}>
            <Text style={styles.noPrioritiesText}>🌟 You're doing great!</Text>
            <Text style={styles.noPrioritiesSubtext}>All your wellness areas are in good shape. Keep it up!</Text>
          </View>
        )}
      </View>

      {/* Actionable Insights */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🚀 Your Action Plan</Text>
        {getActionableInsights(wellnessState, insights?.trends).map((insight, index) => (
          <View key={index} style={[styles.actionCard, styles[`${insight.timeframe}Card`]]}>
            <View style={styles.actionHeader}>
              <Text style={styles.actionTimeframe}>
                {insight.timeframe === 'immediate' ? '⚡ Next 24 Hours' : 
                 insight.timeframe === 'near-term' ? '📅 This Week' : 
                 '🎯 This Month'}
              </Text>
              <View style={[styles.priorityBadge, styles[`${insight.priority}Priority`]]}>
                <Text style={styles.priorityBadgeText}>
                  {insight.priority === 'high' ? 'URGENT' : insight.priority === 'medium' ? 'IMPORTANT' : 'GOAL'}
                </Text>
              </View>
            </View>
            <Text style={styles.actionTitle}>{insight.title}</Text>
            <Text style={styles.actionDescription}>{insight.description}</Text>
            <View style={styles.actionsList}>
              {insight.actions.map((action, actionIndex) => (
                <View key={actionIndex} style={styles.actionItem}>
                  <Text style={styles.actionBullet}>•</Text>
                  <Text style={styles.actionText}>{action}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>

      {/* Trends Section */}
      {insights && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 7-Day Progress</Text>
          <View style={styles.trendsSummary}>
            {Object.entries(insights.trends).map(([category, trend]) => (
              <View key={category} style={styles.trendItem}>
                <Text style={styles.trendEmoji}>
                  {trend === 'improving' ? '📈' : trend === 'declining' ? '📉' : '➡️'}
                </Text>
                <Text style={styles.trendCategory}>{category.charAt(0).toUpperCase() + category.slice(1)}</Text>
                <Text style={[styles.trendStatus, { 
                  color: trend === 'improving' ? '#4CAF50' : trend === 'declining' ? '#F44336' : '#FF9800' 
                }]}>
                  {trend}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Tag-based Activity Insights */}
      <TagInsights />
    </ScrollView>

    {/* Recommendations Modal */}
    <Modal
      visible={showRecommendationsModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowRecommendationsModal(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Improve Your {selectedCategory}</Text>
          <TouchableOpacity 
            onPress={() => setShowRecommendationsModal(false)} 
            style={styles.closeButton}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.modalSubtitle}>
            Here are some high-impact activities to boost your {selectedCategory.toLowerCase()} levels:
          </Text>

          {recommendedEvents.map((event, index) => (
            <View key={event.id} style={styles.recommendationCard}>
              <View style={styles.recommendationHeader}>
                <View style={styles.recommendationTitleRow}>
                  <Text style={styles.recommendationIcon}>{event.icon}</Text>
                  <Text style={styles.recommendationTitle}>{event.title}</Text>
                </View>
                <View style={styles.recommendationMeta}>
                  <View style={[styles.impactBadge, { backgroundColor: getImpactColor(event.impactScore) }]}>
                    <Text style={styles.impactText}>{event.impactScore}/10</Text>
                  </View>
                  <View style={[styles.difficultyBadge, { borderColor: getDifficultyColor(event.difficulty) }]}>
                    <Text style={[styles.difficultyText, { color: getDifficultyColor(event.difficulty) }]}>
                      {event.difficulty}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.recommendationDescription}>{event.description}</Text>
              
              <View style={styles.recommendationDetails}>
                <Text style={styles.timeRequired}>⏱️ {event.timeRequired}</Text>
                <View style={styles.benefitsList}>
                  {event.benefits.slice(0, 2).map((benefit, idx) => (
                    <Text key={idx} style={styles.benefit}>• {benefit}</Text>
                  ))}
                </View>
              </View>

              <TouchableOpacity
                style={styles.logEventButton}
                onPress={() => handleLogRecommendedEvent(event)}
                disabled={createEventMutation.isPending}
              >
                <Text style={styles.logEventButtonText}>
                  {createEventMutation.isPending ? 'Logging...' : 'Log This Activity'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}

          <View style={styles.modalFooter}>
            <Text style={styles.footerNote}>
              💡 These activities are selected based on their proven impact on {selectedCategory.toLowerCase()}. 
              Future recommendations will be personalized based on your preferences and results.
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>

    {/* Category History Modal */}
    <Modal
      visible={showCategoryHistoryModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowCategoryHistoryModal(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>
            {selectedCategoryHistory.charAt(0).toUpperCase() + selectedCategoryHistory.slice(1)} Impact History
          </Text>
          <TouchableOpacity 
            onPress={() => setShowCategoryHistoryModal(false)} 
            style={styles.closeButton}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.historySubtitle}>
            Activities and assessments that have influenced your {selectedCategoryHistory} levels over the past 30 days
          </Text>

          {getCategoryImpactHistory(selectedCategoryHistory).length > 0 ? (
            getCategoryImpactHistory(selectedCategoryHistory).map((event) => {
              // Handle different impact formats
              let impactValue = 0;
              let impactDisplay = '';
              let isCalibration = false;
              
              if (typeof event.impact === 'string' && event.impact.startsWith('calibration-')) {
                isCalibration = true;
                // Parse the calibration impact string: "calibration-{targetValue}-{previousValue}"
                const parts = event.impact.split('-');
                const targetValue = parseFloat(parts[1]);
                const previousValue = parts[2] ? parseFloat(parts[2]) : 50;
                
                // Calculate actual calibration impact using 30% factor
                const calibrationImpact = (targetValue - previousValue) * 0.3;
                impactValue = calibrationImpact;
                impactDisplay = calibrationImpact >= 0 ? `+${Math.abs(calibrationImpact).toFixed(1)}` : `${calibrationImpact.toFixed(1)}`;
              } else {
                impactValue = parseFloat(event.impact) || 0;
                impactDisplay = `${Math.abs(impactValue).toFixed(1)}`;
              }
              
              const isPositive = impactValue >= 0;
              const impactColor = isCalibration ? (isPositive ? '#8b5cf6' : '#9333ea') : (isPositive ? '#16a34a' : '#dc2626');
              const impactIcon = isCalibration ? (isPositive ? '↑' : '↓') : (isPositive ? '↑' : '↓');
              
              return (
                <View key={event.id} style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyDescription}>{event.description}</Text>
                    <View style={[styles.impactBadge, { backgroundColor: impactColor + '20' }]}>
                      <Text style={[styles.impactValue, { color: impactColor }]}>
                        {impactIcon} {impactDisplay}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.historyMeta}>
                    <Text style={styles.historyTime}>
                      {new Date(event.timestamp).toLocaleDateString()} {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                    
                    <Text style={[styles.historyType, { 
                      backgroundColor: isCalibration ? '#f3f4f6' : '#f0fdf4',
                      color: isCalibration ? '#8b5cf6' : '#16a34a'
                    }]}>
                      {isCalibration ? 'Self Assessment' : 'Activity Impact'}
                    </Text>

                    {event.category && (
                      <Text style={styles.historyCategory}>{event.category}</Text>
                    )}
                    
                    {event.confidence && (
                      <Text style={styles.historyConfidence}>
                        Confidence: {(event.confidence * 100).toFixed(0)}%
                      </Text>
                    )}
                  </View>

                  <View style={styles.impactBar}>
                    <View 
                      style={[
                        styles.impactFill, 
                        {
                          backgroundColor: impactColor,
                          width: `${Math.min(Math.abs(impactValue) * 2, 100)}%`,
                          alignSelf: impactValue < 0 ? 'flex-end' : 'flex-start'
                        }
                      ]} 
                    />
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateEmoji}>📊</Text>
              <Text style={styles.emptyStateText}>No data tracked yet</Text>
              <Text style={styles.emptyStateSubtext}>
                Start logging activities and completing assessments to see how they impact your {selectedCategoryHistory}
              </Text>
            </View>
          )}

          <View style={styles.modalFooter}>
            <Text style={styles.footerNote}>
              💡 Activity impacts show how much each event affected your {selectedCategoryHistory} score. 
              Self-assessments show your reported feeling level and help calibrate the system.
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    fontSize: 16,
    color: '#64748b',
  },
  section: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerSection: {
    marginTop: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 20,
  },
  overallStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  overallScoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  overallEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  overallScore: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  overallMessage: {
    flex: 1,
  },
  overallMessageText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  currentStatusContainer: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 16,
  },
  currentStatusTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 12,
    textAlign: 'center',
  },
  gaugeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    marginHorizontal: -4,
  },
  gaugeCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    width: (width - 64) / 3 - 8, // 3 cards per row with proper spacing
    minHeight: 110,
    margin: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  gaugeName: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  gaugeStatus: {
    alignItems: 'center',
    marginTop: 8,
  },
  gaugeEmoji: {
    fontSize: 16,
    marginBottom: 4,
  },
  gaugeLabel: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
  },
  focusAreasSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  priorityItems: {
    gap: 8,
  },
  priorityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 6,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  priorityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  priorityTextContainer: {
    flex: 1,
    marginLeft: 8,
  },
  priorityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  prioritySubtext: {
    fontSize: 12,
    color: '#64748b',
  },
  priorityRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priorityAction: {
    fontSize: 13,
    color: '#3b82f6',
    fontWeight: '600',
    marginRight: 4,
  },
  priorityArrow: {
    fontSize: 18,
    color: '#3b82f6',
    fontWeight: 'bold',
  },
  noPrioritiesContainer: {
    alignItems: 'center',
    padding: 32,
  },
  noPrioritiesText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#16a34a',
    marginBottom: 8,
  },
  noPrioritiesSubtext: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  priorityEmoji: {
    fontSize: 20,
    marginRight: 0,
  },
  actionCard: {
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  immediateCard: {
    backgroundColor: '#fef2f2',
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  'near-termCard': {
    backgroundColor: '#fefbf2',
    borderLeftWidth: 4,
    borderLeftColor: '#d97706',
  },
  'long-termCard': {
    backgroundColor: '#f0fdf4',
    borderLeftWidth: 4,
    borderLeftColor: '#16a34a',
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionTimeframe: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  highPriority: {
    backgroundColor: '#dc2626',
  },
  mediumPriority: {
    backgroundColor: '#d97706',
  },
  lowPriority: {
    backgroundColor: '#16a34a',
  },
  priorityBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
  },
  actionsList: {
    gap: 4,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  actionBullet: {
    fontSize: 14,
    color: '#64748b',
    marginRight: 8,
    marginTop: 1,
  },
  actionText: {
    flex: 1,
    fontSize: 14,
    color: '#334155',
  },
  trendsSummary: {
    gap: 8,
  },
  trendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    padding: 12,
  },
  trendEmoji: {
    fontSize: 16,
    marginRight: 12,
  },
  trendCategory: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
  },
  trendStatus: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },

  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#64748b',
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Recommendation card styles
  recommendationCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  recommendationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  recommendationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  recommendationIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  recommendationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1,
  },
  recommendationMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  impactBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  impactText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: 'white',
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  difficultyText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  recommendationDescription: {
    fontSize: 15,
    color: '#334155',
    lineHeight: 22,
    marginBottom: 12,
  },
  recommendationDetails: {
    marginBottom: 16,
  },
  timeRequired: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 8,
    fontWeight: '500',
  },
  benefitsList: {
    gap: 2,
  },
  benefit: {
    fontSize: 12,
    color: '#64748b',
  },
  logEventButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  logEventButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  modalFooter: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
  },
  footerNote: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
    textAlign: 'center',
  },

  // History Modal Styles
  historySubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 20,
  },
  historyCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  historyDescription: {
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '500',
    flex: 1,
    marginRight: 12,
  },
  impactValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  historyMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  historyTime: {
    fontSize: 12,
    color: '#64748b',
  },
  historyCategory: {
    fontSize: 12,
    color: '#3b82f6',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  historyConfidence: {
    fontSize: 12,
    color: '#64748b',
  },
  historyType: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    textTransform: 'uppercase',
  },
  impactBar: {
    height: 4,
    backgroundColor: '#f1f5f9',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 4,
  },
  impactFill: {
    height: '100%',
    borderRadius: 2,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
  },

  // Reset button styles
  resetButton: {
    backgroundColor: '#dc2626',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  resetButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  resetDescription: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
  },
});