import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { trpc } from '../lib/trpc';

const { width } = Dimensions.get('window');


export default function WellnessScreen() {
  const { data: wellnessState } = trpc.wellness.getWellnessState.useQuery();
  const { data: insights } = trpc.wellness.getInsights.useQuery({ days: 7 });


  const getWellnessEmoji = (dimension: string, value: number) => {
    const emojiMap: Record<string, { high: string; medium: string; low: string }> = {
      energy: { high: '🔥', medium: '⚡', low: '🔋' },
      mood: { high: '☀️', medium: '🌤️', low: '🌧️' },
      focus: { high: '🎯', medium: '👁️', low: '😵‍💫' },
      connection: { high: '🤝', medium: '👋', low: '🫥' },
      balance: { high: '⚖️', medium: '🎭', low: '🌪️' }
    };
    
    const emojis = emojiMap[dimension.toLowerCase()] || { high: '✨', medium: '⭐', low: '💫' };
    if (value >= 70) return emojis.high;
    if (value >= 40) return emojis.medium;
    return emojis.low;
  };

  const getWellnessStatus = (value: number) => {
    if (value >= 70) return { text: 'Excellent', color: '#4CAF50' };
    if (value >= 55) return { text: 'Good', color: '#8BC34A' };
    if (value >= 40) return { text: 'Fair', color: '#FF9800' };
    return { text: 'Needs Attention', color: '#F44336' };
  };

  const renderWellnessBar = (label: string, value: number, color: string) => {
    const percentage = value;
    const status = getWellnessStatus(value);
    const emoji = getWellnessEmoji(label, value);
    
    return (
      <View key={label} style={styles.wellnessItem}>
        <View style={styles.wellnessHeader}>
          <View style={styles.wellnessLabelContainer}>
            <Text style={styles.wellnessEmoji}>{emoji}</Text>
            <Text style={styles.wellnessLabel}>{label}</Text>
          </View>
          <Text style={[styles.wellnessStatus, { color: status.color }]}>
            {status.text}
          </Text>
        </View>
        <View style={styles.wellnessBarContainer}>
          <View style={styles.wellnessBarBackground}>
            <View
              style={[
                styles.wellnessBarFill,
                { width: `${percentage}%`, backgroundColor: status.color }
              ]}
            />
          </View>
          <Text style={styles.wellnessValue}>{Math.round(value)}</Text>
        </View>
      </View>
    );
  };

  const renderInsightTrend = (category: string, trend: string) => {
    const trendColors = {
      improving: '#4CAF50',
      declining: '#F44336',
      stable: '#FF9800',
    };
    
    const trendIcons = {
      improving: '↗',
      declining: '↘',
      stable: '→',
    };

    return (
      <View key={category} style={styles.trendItem}>
        <Text style={styles.trendCategory}>{category}</Text>
        <View style={[styles.trendIndicator, { backgroundColor: trendColors[trend as keyof typeof trendColors] }]}>
          <Text style={styles.trendIcon}>{trendIcons[trend as keyof typeof trendIcons]}</Text>
          <Text style={styles.trendText}>{trend}</Text>
        </View>
      </View>
    );
  };

  // Calculate overall wellness score and priority areas
  const getOverallWellnessScore = (state: any) => {
    if (!state) return 0;
    return Math.round((state.energy + state.mood + state.focus + state.connection + state.balance) / 5);
  };

  const getPriorityAreas = (state: any) => {
    if (!state) return [];
    
    const categories = [
      { name: 'Energy', value: state.energy, emoji: getWellnessEmoji('energy', state.energy) },
      { name: 'Mood', value: state.mood, emoji: getWellnessEmoji('mood', state.mood) },
      { name: 'Focus', value: state.focus, emoji: getWellnessEmoji('focus', state.focus) },
      { name: 'Connection', value: state.connection, emoji: getWellnessEmoji('connection', state.connection) },
      { name: 'Balance', value: state.balance, emoji: getWellnessEmoji('balance', state.balance) }
    ];
    
    return categories.sort((a, b) => a.value - b.value).slice(0, 2); // Top 2 priorities
  };

  const getWellnessMessage = (score: number) => {
    if (score >= 75) return { text: "You're thriving! Keep up the excellent work.", color: '#4CAF50', action: 'maintain' };
    if (score >= 60) return { text: "You're doing well with room for growth.", color: '#8BC34A', action: 'optimize' };
    if (score >= 45) return { text: "Some areas need attention to improve your wellbeing.", color: '#FF9800', action: 'improve' };
    return { text: "Several areas need immediate focus for better wellness.", color: '#F44336', action: 'urgent' };
  };

  const getActionableInsights = (state: any, trends: any) => {
    if (!state || !trends) return [];
    
    const insights = [];
    const priorities = getPriorityAreas(state);
    
    // Immediate actions (next 24 hours)
    if (priorities[0]?.value < 40) {
      insights.push({
        timeframe: 'immediate',
        title: `🚨 Focus on ${priorities[0].name} Today`,
        description: `Your ${priorities[0].name.toLowerCase()} is critically low. Take action in the next few hours.`,
        actions: priorities[0].name === 'Energy' ? ['Take a 10-min power nap', 'Go for a 5-min walk', 'Have a healthy snack'] :
                 priorities[0].name === 'Mood' ? ['Call someone you care about', 'Listen to uplifting music', 'Practice gratitude'] :
                 priorities[0].name === 'Focus' ? ['Take 3 deep breaths', 'Clear your workspace', 'Do a 2-min meditation'] :
                 priorities[0].name === 'Connection' ? ['Send a text to a friend', 'Join a virtual coffee chat', 'Smile at someone'] :
                 ['Set one boundary', 'Decline one non-essential task', 'Schedule 10-min break'],
        priority: 'high'
      });
    }
    
    // Near-term actions (next 3-7 days)
    const decliningAreas = Object.entries(trends).filter(([, trend]) => trend === 'declining').slice(0, 1);
    if (decliningAreas.length > 0) {
      const [area] = decliningAreas[0];
      insights.push({
        timeframe: 'near-term',
        title: `📈 Reverse ${area.charAt(0).toUpperCase() + area.slice(1)} Decline`,
        description: `Your ${area} has been declining. Let's create a plan to turn this around this week.`,
        actions: area === 'energy' ? ['Plan 3 exercise sessions', 'Adjust sleep schedule', 'Review nutrition habits'] :
                 area === 'mood' ? ['Schedule social activities', 'Plan fun activities', 'Consider journaling'] :
                 area === 'focus' ? ['Create work-time blocks', 'Reduce distractions', 'Practice focus exercises'] :
                 area === 'connection' ? ['Plan 2 social meetups', 'Join a community group', 'Reach out to old friends'] :
                 ['Review weekly schedule', 'Set clearer boundaries', 'Plan relaxation time'],
        priority: 'medium'
      });
    }
    
    // Long-term goals (next month)
    const overallScore = getOverallWellnessScore(state);
    if (overallScore < 70) {
      insights.push({
        timeframe: 'long-term',
        title: '🎯 Build Sustainable Wellness Habits',
        description: 'Create lasting changes that will improve your overall wellbeing over the next month.',
        actions: [
          'Establish consistent morning routine',
          'Build regular exercise habit',
          'Develop stress management skills',
          'Strengthen social connections',
          'Create work-life boundaries'
        ],
        priority: 'low'
      });
    }
    
    return insights;
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Wellness Today</Text>
        {wellnessState && (
          <View style={styles.overallScoreContainer}>
            <View style={styles.scoreCircle}>
              <Text style={styles.scoreNumber}>{getOverallWellnessScore(wellnessState)}</Text>
              <Text style={styles.scoreLabel}>Overall</Text>
            </View>
            <View style={styles.scoreMessage}>
              <Text style={[styles.scoreMessageText, { color: getWellnessMessage(getOverallWellnessScore(wellnessState)).color }]}>
                {getWellnessMessage(getOverallWellnessScore(wellnessState)).text}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Wellness Status Overview */}
      {wellnessState && (
        <View style={[styles.section, styles.statusOverview]}>
          <Text style={styles.sectionTitle}>🎯 Your Wellness Status</Text>
          <View style={styles.statusGrid}>
            {[
              { name: 'Energy', value: wellnessState.energy, color: '#FF5722' },
              { name: 'Mood', value: wellnessState.mood, color: '#2196F3' },
              { name: 'Focus', value: wellnessState.focus, color: '#9C27B0' },
              { name: 'Connection', value: wellnessState.connection, color: '#4CAF50' },
              { name: 'Balance', value: wellnessState.balance, color: '#FF9800' }
            ].map((category) => (
              <View key={category.name} style={styles.statusItem}>
                <Text style={styles.statusEmoji}>{getWellnessEmoji(category.name.toLowerCase(), category.value)}</Text>
                <Text style={styles.statusName}>{category.name}</Text>
                <View style={styles.statusBar}>
                  <View style={[styles.statusBarFill, { 
                    width: `${category.value}%`, 
                    backgroundColor: category.color 
                  }]} />
                </View>
                <Text style={[styles.statusValue, { color: category.color }]}>{Math.round(category.value)}</Text>
              </View>
            ))}
          </View>
          
          {/* Priority Areas */}
          <View style={styles.priorityContainer}>
            <Text style={styles.priorityTitle}>🎪 Focus Areas</Text>
            <View style={styles.priorityItems}>
              {getPriorityAreas(wellnessState).map((area, index) => (
                <View key={area.name} style={styles.priorityItem}>
                  <Text style={styles.priorityEmoji}>{area.emoji}</Text>
                  <Text style={styles.priorityText}>#{index + 1} {area.name}</Text>
                  <Text style={styles.priorityScore}>{Math.round(area.value)}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* Actionable Insights */}
      {wellnessState && (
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
      )}

      {/* Trends Section (Simplified) */}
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    paddingTop: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  section: {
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
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  wellnessContainer: {
    gap: 16,
  },
  wellnessItem: {
    gap: 12,
  },
  wellnessHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wellnessLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wellnessEmoji: {
    fontSize: 24,
  },
  wellnessLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  wellnessStatus: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  wellnessBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  wellnessBarBackground: {
    flex: 1,
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  wellnessBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  wellnessValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    minWidth: 30,
  },
  trendsContainer: {
    gap: 12,
    marginBottom: 20,
  },
  trendItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendCategory: {
    fontSize: 16,
    color: '#333',
    textTransform: 'capitalize',
  },
  trendIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  trendIcon: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  trendText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  loadingText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  
  // New Dashboard Styles
  overallScoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 16,
  },
  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  scoreLabel: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  scoreMessage: {
    flex: 1,
  },
  scoreMessageText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  
  statusOverview: {
    backgroundColor: '#f8f9fa',
  },
  statusGrid: {
    gap: 12,
    marginBottom: 20,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  statusEmoji: {
    fontSize: 20,
    width: 24,
  },
  statusName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    width: 70,
  },
  statusBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  statusBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: 'bold',
    width: 30,
    textAlign: 'right',
  },
  
  priorityContainer: {
    marginTop: 4,
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  priorityTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  priorityItems: {
    gap: 8,
  },
  priorityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    gap: 8,
  },
  priorityEmoji: {
    fontSize: 16,
  },
  priorityText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#E65100',
  },
  priorityScore: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#E65100',
  },
  
  // Action Plan Styles
  actionCard: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  immediateCard: {
    backgroundColor: '#FFEBEE',
    borderLeftColor: '#F44336',
  },
  'near-termCard': {
    backgroundColor: '#FFF3E0',
    borderLeftColor: '#FF9800',
  },
  'long-termCard': {
    backgroundColor: '#E8F5E8',
    borderLeftColor: '#4CAF50',
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionTimeframe: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  highPriority: {
    backgroundColor: '#F44336',
  },
  mediumPriority: {
    backgroundColor: '#FF9800',
  },
  lowPriority: {
    backgroundColor: '#4CAF50',
  },
  priorityBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
    letterSpacing: 0.5,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  actionDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  actionsList: {
    gap: 6,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  actionBullet: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
    marginTop: 1,
  },
  actionText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  
  // Simplified Trends
  trendsSummary: {
    gap: 8,
  },
  trendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 8,
    gap: 12,
  },
  trendEmoji: {
    fontSize: 16,
  },
  trendCategory: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
  },
  trendStatus: {
    fontSize: 14,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
});