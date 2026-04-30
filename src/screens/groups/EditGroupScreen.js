import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, TouchableOpacity,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { Button, Input, COLORS, Divider } from '../../components/ui';

export default function EditGroupScreen({ route, navigation }) {
  const { group, projectId } = route.params;
  const [name, setName]         = useState(group.name);
  const [members, setMembers]   = useState([]);
  const [leaderId, setLeaderId] = useState(group.leader_id);
  const [selectedIds, setSelectedIds] = useState(new Set(
    (group.members ?? []).map(m => m.user_id)
  ));
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadMembers();
  }, []);

  async function loadMembers() {
    const { data } = await supabase
      .from('project_members')
      .select('user_id, profile:profiles(id, username)')
      .eq('project_id', projectId);
    setMembers(data ?? []);
  }

  function toggleMember(userId) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
        if (leaderId === userId) setLeaderId(null);
      } else {
        next.add(userId);
      }
      return next;
    });
  }

  async function handleSave() {
    setError('');
    if (!name.trim()) { setError('Group name is required.'); return; }
    if (!leaderId)    { setError('Please select a group leader.'); return; }

    setLoading(true);

    // 1. Update group
    await supabase
      .from('groups')
      .update({ name: name.trim(), leader_id: leaderId })
      .eq('id', group.id);

    // 2. Replace group members
    await supabase.from('group_members').delete().eq('group_id', group.id);
    if (selectedIds.size > 0) {
      await supabase.from('group_members').insert(
        [...selectedIds].map(uid => ({ group_id: group.id, user_id: uid }))
      );
    }

    setLoading(false);
    navigation.goBack();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Input
          label="Group Name *"
          value={name}
          onChangeText={setName}
          placeholder="Alpha Team"
        />

        <Divider />
        <Text style={styles.sectionLabel}>Members</Text>
        {members.map(m => {
          const isSelected = selectedIds.has(m.user_id);
          const isLeader   = leaderId === m.user_id;
          return (
            <TouchableOpacity
              key={m.user_id}
              style={[styles.memberRow, isSelected && styles.memberRowSelected]}
              onPress={() => toggleMember(m.user_id)}
            >
              <View style={[styles.checkBox, isSelected && styles.checkBoxSelected]}>
                {isSelected && <Text style={styles.checkMark}>✓</Text>}
              </View>
              <Text style={styles.memberName}>@{m.profile.username}</Text>
              {isSelected && (
                <TouchableOpacity
                  style={[styles.leaderTag, isLeader && styles.leaderTagActive]}
                  onPress={() => setLeaderId(isLeader ? null : m.user_id)}
                >
                  <Text style={[styles.leaderTagText, isLeader && styles.leaderTagTextActive]}>
                    {isLeader ? '★ Leader' : 'Set Leader'}
                  </Text>
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          );
        })}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title="Save Changes" onPress={handleSave} loading={loading} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: COLORS.background },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 10,
  },
  memberRowSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight + '33',
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  checkMark: { color: '#fff', fontSize: 13, fontWeight: '800' },
  memberName: { flex: 1, fontSize: 15, fontWeight: '500', color: COLORS.text },
  leaderTag: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  leaderTagActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent + '22',
  },
  leaderTagText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  leaderTagTextActive: { color: COLORS.accent },
  error: { color: COLORS.danger, textAlign: 'center', fontSize: 13, marginTop: 8 },
});
