import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, TextInput, Alert,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { COLORS, Button, Card } from '../../components/ui';

export default function InviteMemberScreen({ route, navigation }) {
  const { projectId } = route.params;
  const { profile }   = useAuth();

  const [query, setQuery]             = useState('');
  const [results, setResults]         = useState([]);
  const [searching, setSearching]     = useState(false);
  const [currentMembers, setCurrentMembers] = useState(new Set());
  const [sentInvites, setSentInvites] = useState(new Set());
  // Previously collaborated users (invited to any project by this leader)
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    loadContext();
  }, []);

  async function loadContext() {
    // Current project members
    const { data: members } = await supabase
      .from('project_members')
      .select('user_id')
      .eq('project_id', projectId);
    setCurrentMembers(new Set((members ?? []).map(m => m.user_id)));

    // Existing pending invites
    const { data: invites } = await supabase
      .from('invitations')
      .select('invitee_id')
      .eq('project_id', projectId)
      .eq('status', 'pending');
    setSentInvites(new Set((invites ?? []).map(i => i.invitee_id)));

    // Past collaborators (users this leader has previously invited to any project)
    const { data: past } = await supabase
      .from('invitations')
      .select('invitee_id, profile:profiles!invitations_invitee_id_fkey(id, username)')
      .eq('invited_by', profile.id)
      .eq('status', 'accepted')
      .limit(20);

    const seen = new Set();
    const unique = [];
    for (const row of past ?? []) {
      if (!seen.has(row.invitee_id)) {
        seen.add(row.invitee_id);
        unique.push(row);
      }
    }
    setSuggestions(unique);
  }

  async function search(text) {
    setQuery(text);
    if (text.trim().length < 2) { setResults([]); return; }
    setSearching(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, username')
      .ilike('username', `%${text.trim()}%`)
      .neq('id', profile.id)
      .limit(15);
    setResults(data ?? []);
    setSearching(false);
  }

  async function sendInvite(userId) {
    const { error } = await supabase.from('invitations').insert({
      project_id: projectId,
      invited_by: profile.id,
      invitee_id: userId,
      status:     'pending',
    });
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setSentInvites(prev => new Set([...prev, userId]));
      Alert.alert('Invite Sent', 'The user will see your invitation on their home screen.');
    }
  }

  function renderUser(userId, username) {
    const isMember  = currentMembers.has(userId);
    const isInvited = sentInvites.has(userId);

    return (
      <Card style={styles.userCard} key={userId}>
        <View style={styles.userRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{username[0].toUpperCase()}</Text>
          </View>
          <Text style={styles.username}>@{username}</Text>
          {isMember ? (
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>Member</Text>
            </View>
          ) : isInvited ? (
            <View style={[styles.statusBadge, { backgroundColor: COLORS.accent + '22', borderColor: COLORS.accent }]}>
              <Text style={[styles.statusText, { color: COLORS.accent }]}>Invited</Text>
            </View>
          ) : (
            <TouchableOpacity style={styles.inviteBtn} onPress={() => sendInvite(userId)}>
              <Text style={styles.inviteBtnText}>Invite</Text>
            </TouchableOpacity>
          )}
        </View>
      </Card>
    );
  }

  const display = query.trim().length >= 2 ? results : suggestions;

  return (
    <View style={styles.container}>
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by username…"
          placeholderTextColor={COLORS.textSecondary}
          value={query}
          onChangeText={search}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => { setQuery(''); setResults([]); }}>
            <Text style={styles.clearBtn}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {query.trim().length < 2 && suggestions.length > 0 && (
        <Text style={styles.sectionLabel}>Recent Collaborators</Text>
      )}
      {query.trim().length >= 2 && searching && (
        <Text style={styles.sectionLabel}>Searching…</Text>
      )}
      {query.trim().length >= 2 && !searching && results.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No users found for "{query}"</Text>
        </View>
      )}

      <FlatList
        data={display}
        keyExtractor={item => item.invitee_id ?? item.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => {
          const userId   = item.invitee_id ?? item.id;
          const username = item.profile?.username ?? item.username;
          return renderUser(userId, username);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    margin: 16,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 8,
  },
  searchIcon: { fontSize: 16 },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },
  clearBtn: { fontSize: 14, color: COLORS.textSecondary, padding: 4 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  userCard: { padding: 12 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: COLORS.primaryDark, fontWeight: '800', fontSize: 16 },
  username: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.text },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  statusText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  inviteBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
  },
  inviteBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  empty: { padding: 30, alignItems: 'center' },
  emptyText: { color: COLORS.textSecondary, fontSize: 14 },
});
