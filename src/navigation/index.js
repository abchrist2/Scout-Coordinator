import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View, Text } from 'react-native';

import { useAuth } from '../lib/AuthContext';
import { COLORS } from '../components/ui';

// Auth screens
import LoginScreen    from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

// Main screens
import ProjectsScreen       from '../screens/projects/ProjectsScreen';
import CreateProjectScreen  from '../screens/projects/CreateProjectScreen';
import ProjectDetailScreen  from '../screens/projects/ProjectDetailScreen';
import InviteMemberScreen   from '../screens/invitations/InviteMemberScreen';
import InvitationsScreen    from '../screens/invitations/InvitationsScreen';
import CreateTaskScreen     from '../screens/tasks/CreateTaskScreen';
import CreateGroupScreen    from '../screens/groups/CreateGroupScreen';
import EditGroupScreen      from '../screens/groups/EditGroupScreen';
import ProfileScreen        from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

const TAB_ICONS = {
  Projects:    { active: '🏠', inactive: '🏠' },
  Invitations: { active: '📬', inactive: '📬' },
  Profile:     { active: '👤', inactive: '👤' },
};

function TabIcon({ name, focused }) {
  const icons = TAB_ICONS[name] ?? { active: '•', inactive: '•' };
  return (
    <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.6 }}>
      {focused ? icons.active : icons.inactive}
    </Text>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
        tabBarActiveTintColor: COLORS.navy,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          backgroundColor: COLORS.white,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Projects"    component={ProjectsScreen}    options={{ title: 'Home' }} />
      <Tab.Screen name="Invitations" component={InvitationsScreen} />
      <Tab.Screen name="Profile"     component={ProfileScreen} />
    </Tab.Navigator>
  );
}

// Shared navy header options
const navyHeader = {
  headerStyle: {
    backgroundColor: COLORS.navyDark,
  },
  headerTintColor: COLORS.white,
  headerTitleStyle: {
    fontWeight: '700',
    fontSize: 16,
  },
  headerBackTitle: 'Back',
};

export default function AppNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.navyDark }}>
        <ActivityIndicator size="large" color={COLORS.white} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={navyHeader}>
        {!session ? (
          <>
            <Stack.Screen name="Login"    component={LoginScreen}    options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Main"          component={MainTabs}            options={{ headerShown: false }} />
            <Stack.Screen name="CreateProject" component={CreateProjectScreen} options={{ title: 'New Project' }} />
            <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} options={{ title: '' }} />
            <Stack.Screen name="InviteMember"  component={InviteMemberScreen}  options={{ title: 'Invite Member' }} />
            <Stack.Screen name="CreateTask"    component={CreateTaskScreen}    options={{ title: 'New Task' }} />
            <Stack.Screen name="CreateGroup"   component={CreateGroupScreen}   options={{ title: 'New Group' }} />
            <Stack.Screen name="EditGroup"     component={EditGroupScreen}     options={{ title: 'Edit Group' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
