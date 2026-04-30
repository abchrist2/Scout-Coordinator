import React from 'react';
import { View, Text, StyleSheet, Alert, ScrollView } from 'react-native';
import { useAuth } from '../lib/AuthContext';
import { COLORS, Card, Button, NavyTile } from '../components/ui';

export default function ProfileScreen() {
  const { profile, signOut } = useAuth();

  function confirmSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  }

  return (
    <View style={styles.container}>
      <ScrollView>
        {/* Scout-style hero banner */}
        <View style={styles.heroBanner}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {profile?.username?.[0]?.toUpperCase() ?? '?'}
            </Text>
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroName}>{profile?.username}</Text>
            <Text style={styles.heroEmail}>{profile?.email}</Text>
            <Text style={styles.heroRole}>Scout Leader</Text>
          </View>
        </View>

        {/* Quick-action tiles */}
        <View style={styles.tileSection}>
          <View style={styles.tileRow}>
            <NavyTile icon="📧" label="My Email" onPress={() => {}} style={styles.tile} />
            <NavyTile icon="🔒" label="Security" onPress={() => {}} style={styles.tile} />
            <NavyTile icon="📋" label="Projects" onPress={() => {}} style={styles.tile} />
          </View>
        </View>

        {/* Info card */}
        <Card style={styles.infoCard}>
          <Text style={styles.infoCardTitle}>Account Details</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Username</Text>
            <Text style={styles.infoValue}>@{profile?.username}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{profile?.email}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Member Since</Text>
            <Text style={styles.infoValue}>
              {profile?.created_at
                ? new Date(profile.created_at).toLocaleDateString('en-US', {
                    month: 'long', day: 'numeric', year: 'numeric',
                  })
                : '—'}
            </Text>
          </View>
        </Card>

        <Button
          title="Sign Out"
          variant="danger"
          onPress={confirmSignOut}
          style={styles.signOutBtn}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  heroBanner: {
    backgroundColor: COLORS.navy,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#4A6FA5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: COLORS.gold,
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 30,
    fontWeight: '800',
  },
  heroInfo: { flex: 1 },
  heroName: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
  },
  heroEmail: {
    color: COLORS.navyLight,
    fontSize: 12,
    marginTop: 3,
  },
  heroRole: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },

  tileSection: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  tileRow: { flexDirection: 'row', gap: 8 },
  tile:    { minHeight: 76, borderRadius: 4, backgroundColor: COLORS.navyMid },

  infoCard: {
    margin: 16,
    borderRadius: 4,
  },
  infoCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  infoLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },
  divider: { height: 1, backgroundColor: COLORS.border },

  signOutBtn: { marginHorizontal: 16, marginBottom: 30 },
});
