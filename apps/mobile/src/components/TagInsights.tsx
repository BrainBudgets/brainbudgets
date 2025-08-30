import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Dimensions,
} from 'react-native';
import { trpc } from '../lib/trpc';

interface TagInsight {
  tag: string;
  count: number;
  impactPattern: {
    positive: number;
    negative: number;
    neutral: number;
  };
  impactScore: number;
}

interface TagCorrelation {
  tag: string;
  averageImpact: {
    energy: number;
    mood: number;
    focus: number;
    connection: number;
    balance: number;
  };
  occurrences: number;
  confidence: number;
}

const { width } = Dimensions.get('window');

export default function TagInsights() {
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const { data: tagInsights, isLoading: insightsLoading } = trpc.event.getTagInsights.useQuery({
    days: 30,
    limit: 15
  });

  const { data: correlations, isLoading: correlationsLoading } = trpc.event.getTagWellnessCorrelations.useQuery({
    days: 30
  });

  const getImpactColor = (score: number): string => {
    if (score > 0.3) return '#4CAF50'; // Green for positive
    if (score < -0.3) return '#F44336'; // Red for negative
    return '#FF9800'; // Orange for neutral
  };

  const getWellnessEmoji = (dimension: string): string => {
    const emojiMap: Record<string, string> = {
      energy: '⚡',
      mood: '😊',
      focus: '🎯',
      connection: '🤝',
      balance: '⚖️',
    };
    return emojiMap[dimension] || '💚';
  };

  const renderTagChip = (insight: TagInsight, onPress?: () => void) => (
    <TouchableOpacity
      key={insight.tag}
      style={[
        styles.tagChip,
        { borderColor: getImpactColor(insight.impactScore) }
      ]}
      onPress={onPress}
    >
      <Text style={[styles.tagText, { color: getImpactColor(insight.impactScore) }]}>
        {insight.tag}
      </Text>
      <Text style={styles.tagCount}>{insight.count}x</Text>
    </TouchableOpacity>
  );

  const renderCorrelationDetails = () => {
    if (!selectedTag || !correlations) return null;
    
    const correlation = correlations.find(c => c.tag === selectedTag);
    if (!correlation) return null;

    return (
      <Modal
        visible={showDetailsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDetailsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedTag}</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowDetailsModal(false)}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              {correlation.occurrences} activities • {Math.round(correlation.confidence * 100)}% confidence
            </Text>

            <Text style={styles.sectionTitle}>Wellness Impact Pattern</Text>
            <View style={styles.wellnessDimensions}>
              {Object.entries(correlation.averageImpact).map(([dimension, impact]) => (
                <View key={dimension} style={styles.dimensionRow}>
                  <View style={styles.dimensionLabel}>
                    <Text style={styles.dimensionEmoji}>{getWellnessEmoji(dimension)}</Text>
                    <Text style={styles.dimensionName}>{dimension}</Text>
                  </View>
                  <View style={[
                    styles.impactBar,
                    { backgroundColor: impact > 0 ? '#4CAF50' : impact < 0 ? '#F44336' : '#E0E0E0' }
                  ]}>
                    <Text style={styles.impactValue}>
                      {impact > 0 ? '+' : ''}{impact.toFixed(1)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {correlation.confidence < 0.6 && (
              <View style={styles.confidenceWarning}>
                <Text style={styles.warningText}>
                  ⚠️ Limited data - pattern may change with more activities
                </Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    );
  };

  if (insightsLoading || correlationsLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🏷️ Activity Insights</Text>
        <Text style={styles.loading}>Loading tag insights...</Text>
      </View>
    );
  }

  if (!tagInsights || tagInsights.topTags.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🏷️ Activity Insights</Text>
        <Text style={styles.noData}>
          Keep logging activities to see personalized insights about your patterns!
        </Text>
      </View>
    );
  }

  // Separate tags by impact score
  const positiveImpactTags = tagInsights.topTags.filter(t => t.impactScore > 0.2);
  const negativeImpactTags = tagInsights.topTags.filter(t => t.impactScore < -0.2);
  const neutralTags = tagInsights.topTags.filter(t => Math.abs(t.impactScore) <= 0.2);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🏷️ Activity Insights</Text>
      <Text style={styles.subtitle}>
        {tagInsights.totalUniqueTags} unique patterns from {tagInsights.totalEvents} activities
      </Text>

      {/* Positive Impact Activities */}
      {positiveImpactTags.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💚 Wellness Boosters</Text>
          <View style={styles.tagsContainer}>
            {positiveImpactTags.slice(0, 6).map(insight => 
              renderTagChip(insight, () => {
                setSelectedTag(insight.tag);
                setShowDetailsModal(true);
              })
            )}
          </View>
        </View>
      )}

      {/* Most Frequent Activities */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔥 Most Active</Text>
        <View style={styles.tagsContainer}>
          {tagInsights.topTags.slice(0, 8).map(insight => 
            renderTagChip(insight, () => {
              setSelectedTag(insight.tag);
              setShowDetailsModal(true);
            })
          )}
        </View>
      </View>

      {/* Challenging Activities */}
      {negativeImpactTags.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚠️ Watch These</Text>
          <View style={styles.tagsContainer}>
            {negativeImpactTags.slice(0, 4).map(insight => 
              renderTagChip(insight, () => {
                setSelectedTag(insight.tag);
                setShowDetailsModal(true);
              })
            )}
          </View>
          <Text style={styles.watchNote}>
            These activities tend to have challenging impacts - consider support strategies
          </Text>
        </View>
      )}

      {renderCorrelationDetails()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    margin: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  loading: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    padding: 20,
  },
  noData: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    padding: 20,
    lineHeight: 20,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FAFAFA',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  tagCount: {
    fontSize: 10,
    color: '#999',
    fontWeight: 'bold',
  },
  watchNote: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 8,
    lineHeight: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#666',
  },
  wellnessDimensions: {
    gap: 12,
  },
  dimensionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dimensionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  dimensionEmoji: {
    fontSize: 16,
  },
  dimensionName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    textTransform: 'capitalize',
  },
  impactBar: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 60,
    alignItems: 'center',
  },
  impactValue: {
    fontSize: 12,
    color: 'white',
    fontWeight: 'bold',
  },
  confidenceWarning: {
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
  },
  warningText: {
    fontSize: 12,
    color: '#F57C00',
    textAlign: 'center',
    lineHeight: 16,
  },
});