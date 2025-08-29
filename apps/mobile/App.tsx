import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { QueryClientProvider } from '@tanstack/react-query';
import { Text } from 'react-native';

import { trpc, trpcClient } from './src/lib/trpc';
import { queryClient } from './src/lib/queryClient';
import EventScreen from './src/screens/EventScreen';
import WellnessScreen from './src/screens/WellnessScreen';
import { MicroAssessmentScreen } from './src/screens/MicroAssessmentScreen';
import MicroAssessmentPrompt from './src/components/MicroAssessmentPrompt';
import { useMicroAssessment } from './src/hooks/useMicroAssessment';

const Tab = createBottomTabNavigator();

function AppContent() {
  const microAssessment = useMicroAssessment();

  return (
    <>
      <Tab.Navigator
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
          component={EventScreen}
          options={{
            title: 'Log Events',
            tabBarIcon: ({ color, size }) => (
              <Text style={{ color, fontSize: size }}>📝</Text>
            ),
          }}
        />
        <Tab.Screen
          name="Wellness"
          component={WellnessScreen}
          options={{
            title: 'Wellness',
            tabBarIcon: ({ color, size }) => (
              <Text style={{ color, fontSize: size }}>💚</Text>
            ),
          }}
        />
        <Tab.Screen
          name="MicroAssessments"
          component={MicroAssessmentScreen}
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