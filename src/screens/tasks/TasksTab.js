import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { COLORS, Card, EmptyState, Badge } from '../../components/ui';

export default function TasksTab({ projectId, isLeader, navigation }) {
  const { profile } = useAuth();
  const [tasks, setTasks]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('tasks')
      .select(`
        *,
        assigned_group:groups(id, name),
        assigned_user:profiles(id, username)
      `)
      .eq('project_id', projectId)
      .order('order_index', { ascending: true });
    setTasks(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }, [projectId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function onRefresh() { setRefreshing(true); load(); }

  async function toggleTask(task) {
    const newStatus = task.status === 'complete' ? 'incomplete' : 'complete';
    const { error } = await supabase
      .from('tasks')
      .update({
        status: newStatus,
        status_date: newStatus === 'complete' ? new Date().toISOString() : null,
      })
      .eq('id', task.id);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setTasks(prev =>
        prev.map(t =>
          t.id === task.id
            ? { ...t, status: newStatus, status_date: newStatus === 'complete' ? new Date().toISOString() : null }
            : t
        )
      );
    }
  }

  async function deleteTask(taskId) {
    Alert.alert('Delete Task', 'Are you sure you want to delete this task?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await supabase.from('tasks').delete().eq('id', taskId);
          setTasks(prev => prev.filter(t => t.id !== taskId));
        },
      },
    ]);
  }

  function assignmentLabel(task) {
    if (task.assigned_group) return `Group: ${task.assigned_group.name}`;
    if (task.assigned_user)  return `@${task.assigned_user.username}`;
    return 'Unassigned';
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <Text style={{ color: COLORS.textSecondary }}>Loading tasks…</Text>
      </View>
    );
  }

  const completed   = tasks.filter(t => t.status === 'complete').length;
  const total       = tasks.length;

  return (
    <View style={styles.container}>
      {/* Progress bar */}
      {total > 0 && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${(completed / total) * 100}%` }]} />
          </View>
          <Text style={styles.progressText}>{completed}/{total} complete</Text>
        </View>
      )}

      <FlatList
        data={tasks}
        keyExtractor={t => t.id}
        contentContainerStyle={tasks.length === 0 ? { flex: 1 } : { padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <EmptyState
            icon="✅"
            title="No tasks yet"
            subtitle={isLeader ? "Tap '+ Task' to add the first task." : 'No tasks have been created yet.'}
          />
        }
        renderItem={({ item, index }) => (
          <Card style={[styles.taskCard, item.status === 'complete' && styles.taskCardDone]}>
            <View style={styles.taskRow}>
              {/* Order number */}
              <View style={styles.orderBadge}>
                <Text style={styles.orderText}>{index + 1}</Text>
              </View>

              {/* Check button */}
              <TouchableOpacity
                testID="task-checkbox"
                style={[styles.checkbox, item.status === 'complete' && styles.checkboxDone]}
                onPress={() => toggleTask(item)}
              >
                {item.status === 'complete' && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>

              {/* Title & assignment */}
              <View style={{ flex: 1 }}>
                <Text style={[styles.taskTitle, item.status === 'complete' && styles.taskTitleDone]}>
                  {item.title}
                </Text>
                <Text style={styles.taskAssignment}>{assignmentLabel(item)}</Text>
              </View>

              {/* Leader actions */}
              {isLeader && (
                <TouchableOpacity onPress={() => deleteTask(item.id)} style={styles.deleteBtn}>
                  <Text style={styles.deleteBtnText}>🗑</Text>
                </TouchableOpacity>
              )}
            </View>
          </Card>
        )}
      />

      {/* Add task FAB — leaders only */}
      {isLeader && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('CreateTask', { projectId, currentCount: tasks.length })}
        >
          <Text style={styles.fabText}>+ Task</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered:  { flex: 1, justifyContent: 'center', alignItems: 'center' },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    minWidth: 75,
    textAlign: 'right',
  },
  taskCard: { padding: 12 },
  taskCardDone: { opacity: 0.7 },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orderBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: COLORS.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    borderColor: COLORS.complete,
    backgroundColor: COLORS.complete,
  },
  checkmark: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
  },
  taskAssignment: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  deleteBtn: { padding: 4 },
  deleteBtnText: { fontSize: 16 },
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
  fabText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 15,
  },
});
