import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../components/ui';

export default function MapTab() {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🗺️</Text>
      <Text style={styles.title}>Map View</Text>
      <Text style={styles.subtitle}>Available on iOS and Android devices.{'\n'}Open the app in Expo Go to use the live map.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  icon:     { fontSize: 56, marginBottom: 16 },
  title:    { fontSize: 20, fontWeight: '700', color: COLORS.navy, marginBottom: 8 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22 },
});
