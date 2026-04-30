import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { COLORS } from '../../components/ui';

import TasksTab  from '../tasks/TasksTab';
import GroupsTab from '../groups/GroupsTab';
import MapTab    from '../map/MapTab';

const TABS = [
  { key: 'Tasks',  icon: '✅' },
  { key: 'Groups', icon: '👥' },
  { key: 'Map',    icon: '🗺️' },
];

export default function ProjectDetailScreen({ route, navigation }) {
  const { projectId, projectName } = route.params;
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('Tasks');
  const [project, setProject]     = useState(null);
  const [isLeader, setIsLeader]   = useState(false);

  useFocusEffect(useCallback(() => {
    navigation.setOptions({ title: projectName });
    loadProject();
  }, [projectId]));

  async function loadProject() {
    const { data: proj } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();
    setProject(proj);
    setIsLeader(proj?.leader_id === profile.id);
  }

  function renderTab() {
    switch (activeTab) {
      case 'Tasks':  return <TasksTab  projectId={projectId} isLeader={isLeader} navigation={navigation} />;
      case 'Groups': return <GroupsTab projectId={projectId} isLeader={isLeader} navigation={navigation} />;
      case 'Map':    return <MapTab    projectId={projectId} isLeader={isLeader} />;
      default:       return null;
    }
  }

  return (
    <View style={styles.container}>
      {/* Navy sub-header with tab bar */}
      <View style={styles.tabBar}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.key}
            </Text>
          </TouchableOpacity>
        ))}

        {isLeader && (
          <TouchableOpacity
            style={styles.inviteBtn}
            onPress={() => navigation.navigate('InviteMember', { projectId })}
          >
            <Text style={styles.inviteBtnText}>+ Invite</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={{ flex: 1 }}>
        {renderTab()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.navyDark,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    gap: 2,
  },
  tabActive: {
    borderBottomColor: COLORS.gold,
  },
  tabIcon: { fontSize: 16 },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.navyLight,
    opacity: 0.7,
  },
  tabTextActive: {
    color: COLORS.white,
    opacity: 1,
  },
  inviteBtn: {
    backgroundColor: COLORS.gold,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginHorizontal: 4,
  },
  inviteBtnText: {
    color: COLORS.navyDark,
    fontWeight: '700',
    fontSize: 12,
  },
});
