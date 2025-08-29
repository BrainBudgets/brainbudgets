import React from 'react';
import { Text, View, StyleSheet } from 'react-native';

const SimpleApp: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Hello Expo SDK 53!</Text>
      <Text style={styles.subtext}>Testing basic functionality</Text>
    </View>
  );
};

export default SimpleApp;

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