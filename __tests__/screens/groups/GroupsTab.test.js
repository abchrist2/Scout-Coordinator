import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: jest.fn(cb => React.useEffect(cb, [])),
  };
});
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../../src/lib/supabase';
import GroupsTab from '../../../src/screens/groups/GroupsTab';
import { buildQuery, makeNavigation, mockNavigate } from '../../helpers';

const navigation = makeNavigation();

const groups = [
  {
    id: 'g-1', name: 'Alpha Team', project_id: 'p-1',
    leader: { id: 'user-1', username: 'testuser' },
    members: [
      { user_id: 'user-1', profile: { id: 'user-1', username: 'testuser' } },
      { user_id: 'user-2', profile: { id: 'user-2', username: 'bob' } },
    ],
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  useFocusEffect.mockImplementation(cb => React.useEffect(cb, []));
});

it('shows loading state', () => {
  supabase.from.mockReturnValue(buildQuery(null));
  const { getByText } = render(<GroupsTab projectId="p-1" isLeader={false} navigation={navigation} />);
  expect(getByText('Loading groups…')).toBeTruthy();
});

it('shows empty state when no groups', async () => {
  supabase.from.mockReturnValue(buildQuery([]));
  const { getByText } = render(<GroupsTab projectId="p-1" isLeader={false} navigation={navigation} />);
  await waitFor(() => expect(getByText('No groups yet')).toBeTruthy());
});

it('renders group names', async () => {
  supabase.from.mockReturnValue(buildQuery(groups));
  const { getByText } = render(<GroupsTab projectId="p-1" isLeader={false} navigation={navigation} />);
  await waitFor(() => expect(getByText('Alpha Team')).toBeTruthy());
});

it('shows leader badge', async () => {
  supabase.from.mockReturnValue(buildQuery(groups));
  const { getAllByText } = render(<GroupsTab projectId="p-1" isLeader={false} navigation={navigation} />);
  // @testuser appears as both leader badge and member chip
  await waitFor(() => expect(getAllByText('@testuser').length).toBeGreaterThan(0));
});

it('shows member chips', async () => {
  supabase.from.mockReturnValue(buildQuery(groups));
  const { getByText } = render(<GroupsTab projectId="p-1" isLeader={false} navigation={navigation} />);
  await waitFor(() => expect(getByText('@bob')).toBeTruthy());
});

it('shows FAB for leaders', async () => {
  supabase.from.mockReturnValue(buildQuery(groups));
  const { getByText } = render(<GroupsTab projectId="p-1" isLeader={true} navigation={navigation} />);
  await waitFor(() => expect(getByText('+ Group')).toBeTruthy());
});

it('hides FAB for non-leaders', async () => {
  supabase.from.mockReturnValue(buildQuery(groups));
  const { queryByText } = render(<GroupsTab projectId="p-1" isLeader={false} navigation={navigation} />);
  await waitFor(() => expect(queryByText('+ Group')).toBeNull());
});

it('navigates to CreateGroup when FAB is pressed', async () => {
  supabase.from.mockReturnValue(buildQuery(groups));
  const { getByText } = render(<GroupsTab projectId="p-1" isLeader={true} navigation={navigation} />);
  await waitFor(() => fireEvent.press(getByText('+ Group')));
  expect(mockNavigate).toHaveBeenCalledWith('CreateGroup', { projectId: 'p-1' });
});

it('shows edit and delete buttons for leaders', async () => {
  supabase.from.mockReturnValue(buildQuery(groups));
  const { getByText } = render(<GroupsTab projectId="p-1" isLeader={true} navigation={navigation} />);
  await waitFor(() => {
    expect(getByText('✏️')).toBeTruthy();
    expect(getByText('🗑')).toBeTruthy();
  });
});

it('navigates to EditGroup when edit is pressed', async () => {
  supabase.from.mockReturnValue(buildQuery(groups));
  const { getByText } = render(<GroupsTab projectId="p-1" isLeader={true} navigation={navigation} />);
  await waitFor(() => fireEvent.press(getByText('✏️')));
  expect(mockNavigate).toHaveBeenCalledWith('EditGroup', { group: groups[0], projectId: 'p-1' });
});

it('shows confirmation alert before deleting a group', async () => {
  jest.spyOn(Alert, 'alert');
  supabase.from.mockReturnValue(buildQuery(groups));
  const { getByText } = render(<GroupsTab projectId="p-1" isLeader={true} navigation={navigation} />);
  await waitFor(() => fireEvent.press(getByText('🗑')));
  expect(Alert.alert).toHaveBeenCalledWith('Delete Group', expect.any(String), expect.any(Array));
});

it('hides edit and delete buttons for non-leaders', async () => {
  supabase.from.mockReturnValue(buildQuery(groups));
  const { queryByText } = render(<GroupsTab projectId="p-1" isLeader={false} navigation={navigation} />);
  await waitFor(() => {
    expect(queryByText('✏️')).toBeNull();
    expect(queryByText('🗑')).toBeNull();
  });
});
