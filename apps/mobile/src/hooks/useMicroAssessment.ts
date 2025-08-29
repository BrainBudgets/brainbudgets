import { useState, useEffect, useCallback } from 'react';
import { trpc } from '../lib/trpc';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface MicroAssessmentState {
  showPrompt: boolean;
  question: string;
  category: string;
  promptId: string;
}

const STORAGE_KEYS = {
  LAST_PROMPT_TIME: 'micro_assessment_last_prompt',
  DISMISS_COUNT: 'micro_assessment_dismiss_count',
  LAST_PROMPT_DATE: 'micro_assessment_last_date',
};

// Helper function to convert numeric response to label
const getResponseLabel = (response: number): string => {
  switch (response) {
    case 1: return 'Much worse';
    case 2: return 'Worse';
    case 3: return 'Same';
    case 4: return 'Better';
    case 5: return 'Much better';
    default: return 'Same';
  }
};

export function useMicroAssessment() {
  const [assessmentState, setAssessmentState] = useState<MicroAssessmentState>({
    showPrompt: false,
    question: '',
    category: '',
    promptId: '',
  });

  // Use the correct tRPC endpoints (micro-assessments are in event router)
  const getPendingAssessments = trpc.event.getPendingMicroAssessments.useQuery(undefined, {
    enabled: false, // We'll call it manually
    staleTime: 1 * 60 * 1000, // 1 minute
  });

  const submitResponse = trpc.event.respondToMicroAssessment.useMutation({
    onSuccess: () => {
      setAssessmentState(prev => ({ ...prev, showPrompt: false }));
    }
  });

  // Check if we should show a micro-assessment prompt
  const checkForPrompt = useCallback(async () => {
    try {
      // Check local storage first to avoid unnecessary API calls
      const lastPromptTime = await AsyncStorage.getItem(STORAGE_KEYS.LAST_PROMPT_TIME);
      const lastPromptDate = await AsyncStorage.getItem(STORAGE_KEYS.LAST_PROMPT_DATE);
      
      const now = new Date();
      const today = now.toDateString();
      
      // Don't prompt more than once per day
      if (lastPromptDate === today) {
        return;
      }

      // Don't prompt if last prompt was less than 48 hours ago
      if (lastPromptTime) {
        const lastTime = new Date(lastPromptTime);
        const hoursSinceLastPrompt = (now.getTime() - lastTime.getTime()) / (1000 * 60 * 60);
        if (hoursSinceLastPrompt < 48) {
          return;
        }
      }

      // Check if current time is optimal (10am-7pm, avoid late night)
      const currentHour = now.getHours();
      const optimalHours = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
      if (!optimalHours.includes(currentHour)) {
        return;
      }

      // Check with API for pending assessments
      const pendingResult = await getPendingAssessments.refetch();
      
      if (pendingResult.data && pendingResult.data.length > 0) {
        const assessment = pendingResult.data[0]; // Get the first pending assessment
        
        setAssessmentState({
          showPrompt: true,
          question: assessment.question?.questionText || 'How are you feeling?',
          category: assessment.question?.category || 'mood',
          promptId: assessment.id,
        });

        // Store the prompt time
        await AsyncStorage.setItem(STORAGE_KEYS.LAST_PROMPT_TIME, now.toISOString());
        await AsyncStorage.setItem(STORAGE_KEYS.LAST_PROMPT_DATE, today);
      }
    } catch (error) {
      console.error('Error checking for micro-assessment prompt:', error);
    }
  }, [getPendingAssessments.refetch]);

  // Submit a micro-assessment response
  const handleSubmitResponse = useCallback(async (response: number, notes?: string) => {
    try {
      await submitResponse.mutateAsync({
        triggerId: assessmentState.promptId,
        numericResponse: response,
        responseLabel: getResponseLabel(response),
        actualImpact: response - 3, // Convert 1-5 scale to -2 to +2 impact
        notes,
      });
      
      // Update local storage
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_PROMPT_TIME, new Date().toISOString());
    } catch (error) {
      console.error('Error submitting micro-assessment response:', error);
    }
  }, [assessmentState.promptId, submitResponse]);

  // Dismiss a micro-assessment prompt (simple local dismissal)
  const handleDismissPrompt = useCallback(async () => {
    try {
      setAssessmentState(prev => ({ ...prev, showPrompt: false }));
      
      // Track dismissals to avoid being too aggressive
      const dismissCountStr = await AsyncStorage.getItem(STORAGE_KEYS.DISMISS_COUNT);
      const dismissCount = dismissCountStr ? parseInt(dismissCountStr, 10) : 0;
      await AsyncStorage.setItem(STORAGE_KEYS.DISMISS_COUNT, (dismissCount + 1).toString());
      
    } catch (error) {
      console.error('Error dismissing micro-assessment prompt:', error);
    }
  }, [assessmentState.promptId]);

  // Close the prompt (without API call)
  const closePrompt = useCallback(() => {
    setAssessmentState(prev => ({ ...prev, showPrompt: false }));
  }, []);

  // Check for prompts periodically when app is active
  useEffect(() => {
    // Check immediately when hook initializes
    checkForPrompt();

    // Set up periodic checking (every 30 minutes when app is active)
    const interval = setInterval(() => {
      checkForPrompt();
    }, 30 * 60 * 1000); // 30 minutes

    return () => clearInterval(interval);
  }, [checkForPrompt]);

  // Listen for app state changes to check when app becomes active
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'active') {
        // Small delay to ensure app is fully active
        setTimeout(checkForPrompt, 1000);
      }
    };

    // Note: You'd need to import AppState from 'react-native' and add listener
    // AppState.addEventListener('change', handleAppStateChange);
    
    // return () => AppState.removeEventListener('change', handleAppStateChange);
  }, [checkForPrompt]);

  return {
    // State
    showPrompt: assessmentState.showPrompt,
    question: assessmentState.question,
    category: assessmentState.category,
    promptId: assessmentState.promptId,
    
    // Actions
    submitResponse: handleSubmitResponse,
    dismissPrompt: handleDismissPrompt,
    closePrompt,
    checkForPrompt,
    
    // Loading states
    isSubmitting: submitResponse.isPending,
    isDismissing: false, // Simple local dismissal, no loading state needed
  };
}