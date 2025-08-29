import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
} from 'react-native';
import { trpc } from '../lib/trpc';

interface MicroAssessmentPromptProps {
  visible: boolean;
  question: string;
  category: string;
  promptId: string;
  onClose: () => void;
  onSubmit: (response: number, notes?: string) => void;
}

const { width } = Dimensions.get('window');

const RESPONSE_OPTIONS = [
  { value: 1, label: 'Very Poor', emoji: '😞', color: '#F44336' },
  { value: 2, label: 'Poor', emoji: '😐', color: '#FF9800' },
  { value: 3, label: 'Okay', emoji: '🙂', color: '#FFC107' },
  { value: 4, label: 'Good', emoji: '😊', color: '#8BC34A' },
  { value: 5, label: 'Excellent', emoji: '😄', color: '#4CAF50' },
];

export default function MicroAssessmentPrompt({
  visible,
  question,
  category,
  promptId,
  onClose,
  onSubmit,
}: MicroAssessmentPromptProps) {
  const [selectedResponse, setSelectedResponse] = useState<number | null>(null);
  const [slideAnim] = useState(new Animated.Value(0));

  React.useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const handleSubmit = () => {
    if (selectedResponse !== null) {
      onSubmit(selectedResponse);
      setSelectedResponse(null);
    }
  };

  const handleDismiss = () => {
    onClose();
    setSelectedResponse(null);
  };

  const getCategoryEmoji = (category: string) => {
    const emojiMap: Record<string, string> = {
      energy: '⚡',
      mood: '😊',
      focus: '🎯',
      connection: '🤝',
      balance: '⚖️',
    };
    return emojiMap[category] || '💚';
  };

  const getCategoryColor = (category: string) => {
    const colorMap: Record<string, string> = {
      energy: '#FF5722',
      mood: '#2196F3',
      focus: '#9C27B0',
      connection: '#4CAF50',
      balance: '#FF9800',
    };
    return colorMap[category] || '#007AFF';
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleDismiss}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.container,
            {
              transform: [
                {
                  translateY: slideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [300, 0],
                  }),
                },
              ],
              opacity: slideAnim,
            },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { backgroundColor: getCategoryColor(category) + '20' }]}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryEmoji}>{getCategoryEmoji(category)}</Text>
              <Text style={[styles.categoryText, { color: getCategoryColor(category) }]}>
                {category.charAt(0).toUpperCase() + category.slice(1)} Check-in
              </Text>
            </View>
            
            <TouchableOpacity style={styles.dismissButton} onPress={handleDismiss}>
              <Text style={styles.dismissText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Question */}
          <View style={styles.content}>
            <Text style={styles.question}>{question}</Text>
            <Text style={styles.subtitle}>
              This will help us better understand your wellness patterns
            </Text>

            {/* Response Options */}
            <View style={styles.responseGrid}>
              {RESPONSE_OPTIONS.map((option) => {
                const isSelected = selectedResponse === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.responseOption,
                      isSelected && styles.responseOptionSelected,
                      isSelected && { 
                        backgroundColor: option.color + '20',
                        borderColor: option.color 
                      }
                    ]}
                    onPress={() => setSelectedResponse(option.value)}
                  >
                    <Text style={styles.responseEmoji}>{option.emoji}</Text>
                    <Text style={[
                      styles.responseLabel,
                      isSelected && { color: option.color, fontWeight: '600' }
                    ]}>
                      {option.label}
                    </Text>
                    <Text style={styles.responseValue}>{option.value}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <TouchableOpacity 
                style={styles.laterButton}
                onPress={handleDismiss}
              >
                <Text style={styles.laterButtonText}>Maybe Later</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  selectedResponse ? styles.submitButtonActive : styles.submitButtonDisabled
                ]}
                onPress={handleSubmit}
                disabled={selectedResponse === null}
              >
                <Text style={[
                  styles.submitButtonText,
                  selectedResponse ? styles.submitButtonTextActive : styles.submitButtonTextDisabled
                ]}>
                  Submit
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Progress Indicator */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              💡 Quick check-ins help improve your wellness recommendations
            </Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 34, // Safe area padding
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryEmoji: {
    fontSize: 20,
  },
  categoryText: {
    fontSize: 16,
    fontWeight: '600',
  },
  dismissButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissText: {
    fontSize: 16,
    color: '#666',
  },
  content: {
    padding: 20,
  },
  question: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 28,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  responseGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
    marginBottom: 24,
  },
  responseOption: {
    width: (width - 80) / 5 - 8, // 5 columns with spacing
    minWidth: 60,
    height: 80,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
    gap: 4,
  },
  responseOptionSelected: {
    borderWidth: 2,
  },
  responseEmoji: {
    fontSize: 20,
  },
  responseLabel: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
  },
  responseValue: {
    fontSize: 12,
    color: '#999',
    fontWeight: 'bold',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  laterButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  laterButtonText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  submitButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonActive: {
    backgroundColor: '#007AFF',
  },
  submitButtonDisabled: {
    backgroundColor: '#E0E0E0',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  submitButtonTextActive: {
    color: 'white',
  },
  submitButtonTextDisabled: {
    color: '#999',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 16,
  },
});