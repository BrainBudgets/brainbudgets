import React from 'react';
import { Text, View, StyleSheet } from 'react-native';

// No navigation, no workspace dependencies, just pure React Native
export default function StandaloneApp() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Standalone SDK 53 Test</Text>
      <Text style={styles.subtext}>No workspace dependencies</Text>
    </View>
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
    color: '#000',
  },
  subtext: {
    fontSize: 16,
    marginTop: 10,
    color: '#666',
  },
});