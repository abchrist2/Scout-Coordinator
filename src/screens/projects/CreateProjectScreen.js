import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { Button, Input, COLORS } from '../../components/ui';

export default function CreateProjectScreen({ navigation }) {
  const { profile } = useAuth();
  const [name, setName]           = useState('');
  const [description, setDesc]    = useState('');
  const [error, setError]         = useState('');
  const [loading, setLoading]     = useState(false);

  async function handleCreate() {
    setError('');
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    setLoading(true);

    // Create project
    const { data: project, error: projError } = await supabase
      .from('projects')
      .insert({ name: name.trim(), description: description.trim() || null, leader_id: profile.id })
      .select()
      .single();

    if (projError) {
      setError(projError.message);
      setLoading(false);
      return;
    }

    // Add creator as leader in project_members
    await supabase.from('project_members').insert({
      project_id: project.id,
      user_id: profile.id,
      role: 'leader',
    });

    setLoading(false);
    navigation.replace('ProjectDetail', {
      projectId: project.id,
      projectName: project.name,
    });
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.sectionTitle}>Project Details</Text>

        <Input
          label="Project Name *"
          value={name}
          onChangeText={setName}
          placeholder="Jamboree 2025"
          autoFocus
        />
        <Input
          label="Description"
          value={description}
          onChangeText={setDesc}
          placeholder="Optional short description…"
          multiline
          numberOfLines={3}
          style={{ marginBottom: 20 }}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Create Project" onPress={handleCreate} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: COLORS.background,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 16,
  },
  error: {
    color: COLORS.danger,
    marginBottom: 12,
    textAlign: 'center',
    fontSize: 13,
  },
});
