import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { COLORS, Card, EmptyState } from '../../components/ui';

export default function InvitationsScreen({ navigation }) {
  const { profile } = useAuth();
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('invitations')
      .select(`
        *,
        project:projects(id, name, description),
        inviter:profiles!invitations_invited_by_fkey(username)
      `)
      .eq('invitee_id', profile.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    setInvitations(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }, [profile.id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function onRefresh() { setRefreshing(true); load(); }

  async function respond(invitation, accept) {
    const newStatus = accept ? 'accepted' : 'declined';
    await supabase.from('invitations').update({ status: newStatus }).eq('id', invitation.id);

    if (accept) {
      await supabase.from('project_members').insert({
        project_id: invitation.project_id,
        user_id:    profile.id,
        role:       'member',
      });
    }

    setInvitations(prev => prev.filter(i => i.id !== invitation.id));

    if (accept) {
      navigation.navigate('ProjectDetail', {
        projectId:   invitation.project_id,
        projectName: invitation.project.name,
      });
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <Text style={{ color: COLORS.textSecondary }}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Navy header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Invitations</Text>
        {invitations.length > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{invitations.length}</Text>
          </View>
        )}
      </View>

      <FlatList
        data={invitations}
        keyExtractor={i => i.id}
        contentContainerStyle={invitations.length === 0 ? { flex: 1 } : { padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.navy} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          <EmptyState
            icon="📬"
            title="No pending invitations"
            subtitle="When a project leader invites you, it will appear here."
          />
        }
        renderItem={({ item }) => (
          <View style={styles.inviteCard}>
            {/* Left accent bar */}
            <View style={styles.accentBar} />
            <View style={styles.inviteBody}>
              <Text style={styles.projectName}>{item.project?.name ?? 'Unknown Project'}</Text>
              <Text style={styles.inviterText}>Invited by @{item.inviter?.username ?? '?'}</Text>
              {item.project?.description ? (
                <Text style={styles.description} numberOfLines={2}>
                  {item.project.description}
                </Text>
              ) : null}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.btn, styles.btnDecline]}
                  onPress={() => respond(item, false)}
                >
                  <Text style={styles.btnDeclineText}>Decline</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnAccept]}
                  onPress={() => respond(item, true)}
                >
                  <Text style={styles.btnAcceptText}>Accept</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered:  { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    backgroundColor: COLORS.navyDark,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  countBadge: {
    backgroundColor: COLORS.danger,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: 'center',
  },
  countBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },

  inviteCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  accentBar: {
    width: 5,
    backgroundColor: COLORS.gold,
  },
  inviteBody: {
    flex: 1,
    padding: 14,
  },
  projectName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.navy,
    marginBottom: 3,
  },
  inviterText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: 6,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  btn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 4,
    alignItems: 'center',
  },
  btnDecline: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  btnDeclineText: { fontWeight: '600', color: COLORS.textSecondary, fontSize: 13 },
  btnAccept:     { backgroundColor: COLORS.navy },
  btnAcceptText: { fontWeight: '700', color: COLORS.white, fontSize: 13 },
});
