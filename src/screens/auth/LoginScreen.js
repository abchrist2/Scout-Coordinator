import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, TouchableOpacity, Image,
} from 'react-native';
import { useAuth } from '../../lib/AuthContext';
import { Button, Input, COLORS } from '../../components/ui';

export default function LoginScreen({ navigation }) {
  const { signIn, profileError } = useAuth();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleLogin() {
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    const { error } = await signIn(email.trim().toLowerCase(), password);
    setLoading(false);
    if (error) setError(error.message);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Navy top bar */}
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>Scout Coordinator</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero badge */}
        <View style={styles.heroBadge}>
          <Text style={styles.heroEmoji}>🏕️</Text>
          <Text style={styles.heroTitle}>my.ScoutCoord</Text>
          <Text style={styles.heroSubtitle}>Organise · Track · Succeed</Text>
        </View>

        {/* Form card */}
        <View style={styles.formCard}>
          <Text style={styles.cardTitle}>Sign In</Text>

          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
          />

          {(error || profileError) ? (
            <Text style={styles.error}>{error || profileError}</Text>
          ) : null}

          <Button title="Sign In" onPress={handleLogin} loading={loading} style={{ marginTop: 4 }} />

          <TouchableOpacity
            style={styles.switchRow}
            onPress={() => navigation.navigate('Register')}
          >
            <Text style={styles.switchText}>
              Don't have an account?{' '}
              <Text style={styles.switchLink}>Create one</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  topBar: {
    backgroundColor: COLORS.navyDark,
    paddingTop: 50,
    paddingBottom: 14,
    alignItems: 'center',
  },
  topBarTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    padding: 20,
  },
  heroBadge: {
    backgroundColor: COLORS.navy,
    borderRadius: 4,
    alignItems: 'center',
    padding: 28,
    marginBottom: 20,
    marginTop: 8,
  },
  heroEmoji: { fontSize: 52, marginBottom: 8 },
  heroTitle: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  heroSubtitle: {
    color: COLORS.navyLight,
    fontSize: 13,
    marginTop: 4,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 4,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.navy,
    marginBottom: 16,
  },
  error: {
    color: COLORS.danger,
    fontSize: 13,
    marginBottom: 10,
    textAlign: 'center',
  },
  switchRow: {
    marginTop: 16,
    alignItems: 'center',
  },
  switchText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  switchLink: {
    color: COLORS.navy,
    fontWeight: '700',
  },
});
