import React, { useEffect, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { QueryClientProvider } from '@tanstack/react-query';
import { Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { trpc, trpcClient } from './src/lib/trpc';
import { queryClient } from './src/lib/queryClient';
import EventScreen from './src/screens/EventScreen';
import WellnessScreen from './src/screens/WellnessScreen';
import { MicroAssessmentScreen } from './src/screens/MicroAssessmentScreen';
import MicroAssessmentPrompt from './src/components/MicroAssessmentPrompt';
import { useMicroAssessment } from './src/hooks/useMicroAssessment';

const Tab = createBottomTabNavigator();

// Wrapper components that refresh data when focused
function EventScreenWrapper({ navigation, route }) {
  useFocusEffect(
    React.useCallback(() => {
      console.log('Events tab focused - refreshing data');
      queryClient.invalidateQueries({ queryKey: ['event'] });
      queryClient.invalidateQueries({ queryKey: ['wellness'] });
    }, [])
  );
  
  return <EventScreen />;
}

function WellnessScreenWrapper({ navigation, route }) {
  // Add debugging for when component mounts
  React.useEffect(() => {
    console.log('WellnessScreenWrapper mounted!');
    return () => {
      console.log('WellnessScreenWrapper unmounting!');
    };
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      console.log('=== WELLNESS TAB FOCUSED - STARTING REFRESH ===');
      console.log('Route name:', route?.name || 'undefined');
      console.log('Navigation state:', navigation?.getState ? navigation.getState() : 'navigation undefined');
      
      // Debug: Log all queries in cache
      const allQueries = queryClient.getQueryCache().getAll();
      console.log('All queries in cache when wellness tab focused:', allQueries.length);
      allQueries.forEach(query => {
        console.log('Query key:', query.queryKey);
      });
      
      // Use broader invalidation patterns to catch all tRPC wellness queries
      console.log('Invalidating wellness queries...');
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const keyStr = JSON.stringify(query.queryKey);
          return keyStr.includes('wellness') || keyStr.includes('trpc');
        }
      });
      
      // Also try direct refetch approach
      console.log('Force refetching all queries...');
      queryClient.refetchQueries();
      
      console.log('=== WELLNESS TAB REFRESH COMPLETED ===');
    }, [navigation, route])
  );
  
  return <WellnessScreen />;
}

function MicroAssessmentScreenWrapper({ navigation, route }) {
  useFocusEffect(
    React.useCallback(() => {
      console.log('MicroAssessments tab focused - refreshing data');
      queryClient.invalidateQueries({ queryKey: ['microAssessments'] });
    }, [])
  );
  
  return <MicroAssessmentScreen />;
}

function AppContent() {
  const microAssessment = useMicroAssessment();

  return (
    <>
      <Tab.Navigator
        id={undefined}
        screenOptions={{
          tabBarActiveTintColor: '#007AFF',
          tabBarInactiveTintColor: '#999',
          headerStyle: {
            backgroundColor: '#007AFF',
          },
          headerTintColor: 'white',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        <Tab.Screen
          name="Events"
          component={EventScreenWrapper}
          options={{
            title: 'Log Events',
            tabBarIcon: ({ color, size }) => (
              <Text style={{ color, fontSize: size }}>📝</Text>
            ),
          }}
        />
        <Tab.Screen
          name="Wellness"
          component={WellnessScreenWrapper}
          options={{
            title: 'Wellness',
            tabBarIcon: ({ color, size }) => (
              <Text style={{ color, fontSize: size }}>💚</Text>
            ),
          }}
        />
        <Tab.Screen
          name="MicroAssessments"
          component={MicroAssessmentScreenWrapper}
          options={{
            title: 'Check-ins',
            tabBarIcon: ({ color, size }) => (
              <Text style={{ color, fontSize: size }}>💭</Text>
            ),
          }}
        />
      </Tab.Navigator>
      
      {/* Micro-Assessment Prompt Overlay */}
      <MicroAssessmentPrompt
        visible={microAssessment.showPrompt}
        question={microAssessment.question}
        category={microAssessment.category}
        promptId={microAssessment.promptId}
        onClose={microAssessment.closePrompt}
        onSubmit={microAssessment.submitResponse}
      />
      
      <StatusBar style="light" />
    </>
  );
}

function App() {
  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer>
          <AppContent />
        </NavigationContainer>
      </QueryClientProvider>
    </trpc.Provider>
  );
}

export default App;