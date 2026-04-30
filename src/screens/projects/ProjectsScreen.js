import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { COLORS, Card, EmptyState, Badge, NavyTile } from '../../components/ui';

export default function ProjectsScreen({ navigation }) {
  const { profile } = useAuth();
  const insets = useSafeAreaInsets();
  const [projects, setProjects]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('project_members')
      .select(`
        role,
        project:projects (
          id, name, description, leader_id, created_at
        )
      `)
      .eq('user_id', profile.id)
      .order('joined_at', { ascending: false });
    setProjects(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }, [profile.id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function onRefresh() { setRefreshing(true); load(); }

  if (loading) {
    return (
      <View style={styles.centered}>
        <Text style={{ color: COLORS.textSecondary }}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.white} />}
      >
        {/* ── Scout hero banner ── */}
        <View style={[styles.heroBanner, { paddingTop: insets.top + 16 }]}>
          {/* Left: user info */}
          <View style={styles.heroLeft}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {profile?.username?.[0]?.toUpperCase() ?? '?'}
              </Text>
            </View>
            <View style={{ marginLeft: 14 }}>
              <Text style={styles.heroName}>{profile?.username}</Text>
              <Text style={styles.heroEmail}>{profile?.email}</Text>
              <Text style={styles.heroSub}>Scout Leader</Text>
            </View>
          </View>

          {/* Right: quick-action tiles */}
          <View style={styles.tileGrid}>
            <View style={styles.tileRow}>
              <NavyTile
                icon="📋"
                label="New Project"
                onPress={() => navigation.navigate('CreateProject')}
                style={styles.tile}
              />
              <NavyTile
                icon="📬"
                label="Invitations"
                onPress={() => navigation.navigate('Invitations')}
                style={styles.tile}
              />
            </View>
            <View style={styles.tileRow}>
              <NavyTile
                icon="👤"
                label="My Profile"
                onPress={() => navigation.navigate('Profile')}
                style={styles.tile}
              />
              <NavyTile
                icon="🗺️"
                label="Scout Map"
                onPress={() => {}}
                style={[styles.tile, { opacity: 0.55 }]}
              />
            </View>
          </View>
        </View>

        {/* ── Project list ── */}
        <View style={styles.listSection}>
          <Text style={styles.listHeading}>My Projects</Text>

          {projects.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyTitle}>No projects yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap "New Project" above to get started.
              </Text>
            </View>
          ) : (
            projects.map(item => (
              <TouchableOpacity
                key={item.project.id}
                onPress={() =>
                  navigation.navigate('ProjectDetail', {
                    projectId: item.project.id,
                    projectName: item.project.name,
                  })
                }
                activeOpacity={0.85}
                style={styles.projectCard}
              >
                <View style={styles.projectCardLeft}>
                  <Text style={styles.projectName}>{item.project.name}</Text>
                  {item.project.description ? (
                    <Text style={styles.projectDesc} numberOfLines={2}>
                      {item.project.description}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.projectCardRight}>
                  <Badge
                    label={item.role}
                    color={item.role === 'leader' ? COLORS.navy : COLORS.textSecondary}
                  />
                  <Text style={styles.chevron}>›</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered:  { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // ── Hero banner ──────────────────────────────────────────
  heroBanner: {
    backgroundColor: COLORS.navy,
    padding: 16,
    flexDirection: 'row',
    gap: 14,
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  avatarCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#4A6FA5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.navyLight + '55',
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '800',
  },
  heroName: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  heroEmail: {
    color: COLORS.navyLight,
    fontSize: 11,
    marginTop: 2,
  },
  heroSub: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },

  // ── Tile grid ─────────────────────────────────────────────
  tileGrid: { width: 152 },
  tileRow:  { flexDirection: 'row', gap: 6, marginBottom: 6 },
  tile:     { minHeight: 70, borderRadius: 4 },

  // ── Project list ──────────────────────────────────────────
  listSection: { padding: 16 },
  listHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.navy,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.navy,
    paddingBottom: 6,
  },
  projectCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.navy,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 10,
  },
  projectCardLeft: { flex: 1 },
  projectCardRight: {
    alignItems: 'flex-end',
    gap: 6,
    marginLeft: 10,
  },
  projectName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 3,
  },
  projectDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  chevron: {
    fontSize: 22,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon:     { fontSize: 44, marginBottom: 10 },
  emptyTitle:    { fontSize: 17, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  emptySubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
});
