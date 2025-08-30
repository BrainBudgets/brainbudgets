import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

const Tab = createBottomTabNavigator();

function TestScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Minimal App Test</Text>
      <Text style={styles.subtext}>Testing navigation only</Text>
    </View>
  );
}

export default function MinimalApp() {
  return (
    <NavigationContainer>
      <Tab.Navigator id={undefined}>
        <Tab.Screen
          name="Test"
          component={TestScreen}
          options={{
            title: 'Test Tab',
            tabBarIcon: ({ color, size }) => (
              <Text style={{ color, fontSize: size }}>🧪</Text>
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  text: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  subtext: {
    fontSize: 16,
    marginTop: 10,
    color: '#666',
  },
});