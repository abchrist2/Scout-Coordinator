import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { COLORS, Card, EmptyState, Badge } from '../../components/ui';

export default function GroupsTab({ projectId, isLeader, navigation }) {
  const [groups, setGroups]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('groups')
      .select(`
        *,
        leader:profiles!groups_leader_id_fkey(id, username),
        members:group_members(
          user_id,
          profile:profiles(id, username)
        )
      `)
      .eq('project_id', projectId)
      .order('created_at', { ascending: true });
    setGroups(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }, [projectId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function onRefresh() { setRefreshing(true); load(); }

  async function deleteGroup(groupId) {
    Alert.alert('Delete Group', 'Are you sure? Members will be unassigned.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await supabase.from('groups').delete().eq('id', groupId);
          setGroups(prev => prev.filter(g => g.id !== groupId));
        },
      },
    ]);
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <Text style={{ color: COLORS.textSecondary }}>Loading groups…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={groups}
        keyExtractor={g => g.id}
        contentContainerStyle={groups.length === 0 ? { flex: 1 } : { padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          <EmptyState
            icon="👥"
            title="No groups yet"
            subtitle={isLeader ? "Tap '+ Group' to create a scout group." : 'No groups have been created yet.'}
          />
        }
        renderItem={({ item }) => (
          <Card>
            <View style={styles.groupHeader}>
              <Text style={styles.groupName}>{item.name}</Text>
              {isLeader && (
                <View style={styles.groupActions}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => navigation.navigate('EditGroup', { group: item, projectId })}
                  >
                    <Text style={styles.actionBtnText}>✏️</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => deleteGroup(item.id)}
                  >
                    <Text style={styles.actionBtnText}>🗑</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {item.leader && (
              <View style={styles.leaderRow}>
                <Text style={styles.leaderLabel}>Leader: </Text>
                <Badge label={`@${item.leader.username}`} color={COLORS.primary} />
              </View>
            )}

            {item.members && item.members.length > 0 && (
              <View style={styles.membersSection}>
                <Text style={styles.membersLabel}>Members ({item.members.length})</Text>
                <View style={styles.memberChips}>
                  {item.members.map(m => (
                    <View key={m.user_id} style={styles.memberChip}>
                      <Text style={styles.memberChipText}>@{m.profile?.username ?? '?'}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </Card>
        )}
      />

      {isLeader && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('CreateGroup', { projectId })}
        >
          <Text style={styles.fabText}>+ Group</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered:  { flex: 1, justifyContent: 'center', alignItems: 'center' },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  groupName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  groupActions: { flexDirection: 'row', gap: 6 },
  actionBtn: { padding: 4 },
  actionBtnText: { fontSize: 16 },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  leaderLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  membersSection: { marginTop: 6 },
  membersLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  memberChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  memberChip: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  memberChipText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  fabText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
});
