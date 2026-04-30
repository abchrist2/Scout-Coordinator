import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, TouchableOpacity,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { Button, Input, COLORS, Divider } from '../../components/ui';

export default function CreateTaskScreen({ route, navigation }) {
  const { projectId, currentCount } = route.params;
  const [title, setTitle]           = useState('');
  const [groups, setGroups]         = useState([]);
  const [members, setMembers]       = useState([]);
  const [assignedGroupId, setAssignedGroupId]   = useState(null);
  const [assignedUserId, setAssignedUserId]     = useState(null);
  const [assignMode, setAssignMode] = useState('none'); // 'none' | 'group' | 'user'
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);

  useEffect(() => {
    loadGroupsAndMembers();
  }, []);

  async function loadGroupsAndMembers() {
    const [{ data: g }, { data: m }] = await Promise.all([
      supabase.from('groups').select('id, name').eq('project_id', projectId),
      supabase
        .from('project_members')
        .select('user_id, profile:profiles(id, username)')
        .eq('project_id', projectId),
    ]);
    setGroups(g ?? []);
    setMembers(m ?? []);
  }

  async function handleCreate() {
    setError('');
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.from('tasks').insert({
      project_id:        projectId,
      title:             title.trim(),
      order_index:       currentCount,
      assigned_group_id: assignMode === 'group' ? assignedGroupId : null,
      assigned_user_id:  assignMode === 'user'  ? assignedUserId  : null,
      status:            'incomplete',
    });
    setLoading(false);
    if (error) { setError(error.message); return; }
    navigation.goBack();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Input
          label="Task Title *"
          value={title}
          onChangeText={setTitle}
          placeholder="Set up campsite perimeter"
          autoFocus
        />

        <Divider />
        <Text style={styles.sectionLabel}>Assign To (optional)</Text>

        {/* Assignment mode picker */}
        <View style={styles.modeRow}>
          {['none', 'group', 'user'].map(mode => (
            <TouchableOpacity
              key={mode}
              style={[styles.modeBtn, assignMode === mode && styles.modeBtnActive]}
              onPress={() => { setAssignMode(mode); setAssignedGroupId(null); setAssignedUserId(null); }}
            >
              <Text style={[styles.modeBtnText, assignMode === mode && styles.modeBtnTextActive]}>
                {mode === 'none' ? 'None' : mode === 'group' ? 'Group' : 'Member'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {assignMode === 'group' && (
          <View style={styles.pickerList}>
            {groups.length === 0
              ? <Text style={styles.emptyNote}>No groups created yet.</Text>
              : groups.map(g => (
                <TouchableOpacity
                  key={g.id}
                  style={[styles.pickerItem, assignedGroupId === g.id && styles.pickerItemActive]}
                  onPress={() => setAssignedGroupId(g.id)}
                >
                  <Text style={[styles.pickerText, assignedGroupId === g.id && styles.pickerTextActive]}>
                    {g.name}
                  </Text>
                </TouchableOpacity>
              ))
            }
          </View>
        )}

        {assignMode === 'user' && (
          <View style={styles.pickerList}>
            {members.map(m => (
              <TouchableOpacity
                key={m.user_id}
                style={[styles.pickerItem, assignedUserId === m.user_id && styles.pickerItemActive]}
                onPress={() => setAssignedUserId(m.user_id)}
              >
                <Text style={[styles.pickerText, assignedUserId === m.user_id && styles.pickerTextActive]}>
                  @{m.profile.username}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title="Add Task" onPress={handleCreate} loading={loading} style={{ marginTop: 16 }} />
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
  modeRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  modeBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight + '55',
  },
  modeBtnText: { fontWeight: '600', color: COLORS.textSecondary, fontSize: 14 },
  modeBtnTextActive: { color: COLORS.primary },
  pickerList: { gap: 8, marginBottom: 8 },
  pickerItem: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  pickerItemActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight + '44',
  },
  pickerText: { fontSize: 15, color: COLORS.text, fontWeight: '500' },
  pickerTextActive: { color: COLORS.primaryDark, fontWeight: '700' },
  emptyNote: { color: COLORS.textSecondary, fontSize: 13, fontStyle: 'italic' },
  error: { color: COLORS.danger, textAlign: 'center', fontSize: 13, marginTop: 8 },
});
