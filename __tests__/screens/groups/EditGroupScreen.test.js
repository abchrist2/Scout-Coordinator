import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import { supabase } from '../../../src/lib/supabase';
import EditGroupScreen from '../../../src/screens/groups/EditGroupScreen';
import { buildQuery, mockGoBack } from '../../helpers';

const existingGroup = {
  id: 'g-1',
  name: 'Alpha Team',
  leader_id: 'user-1',
  members: [
    { user_id: 'user-1', profile: { id: 'user-1', username: 'testuser' } },
  ],
};

const route = { params: { group: existingGroup, projectId: 'p-1' } };
const navigation = { goBack: mockGoBack, setOptions: jest.fn() };

const projectMembers = [
  { user_id: 'user-1', profile: { id: 'user-1', username: 'testuser' } },
  { user_id: 'user-2', profile: { id: 'user-2', username: 'bob' } },
];

beforeEach(() => {
  jest.clearAllMocks();
  supabase.from.mockReturnValue(buildQuery(projectMembers));
});

it('pre-fills the group name', async () => {
  const { getByDisplayValue } = render(<EditGroupScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByDisplayValue('Alpha Team')).toBeTruthy());
});

it('pre-selects existing members', async () => {
  const { getByText } = render(<EditGroupScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('★ Leader')).toBeTruthy());
});

it('loads all project members', async () => {
  const { getByText } = render(<EditGroupScreen route={route} navigation={navigation} />);
  await waitFor(() => {
    expect(getByText('@testuser')).toBeTruthy();
    expect(getByText('@bob')).toBeTruthy();
  });
});

it('shows error when name is cleared', async () => {
  const { getByDisplayValue, getByText } = render(
    <EditGroupScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByDisplayValue('Alpha Team')).toBeTruthy());
  fireEvent.changeText(getByDisplayValue('Alpha Team'), '');
  fireEvent.press(getByText('Save Changes'));
  await waitFor(() => expect(getByText('Group name is required.')).toBeTruthy());
});

it('shows error when no leader selected', async () => {
  const { getByDisplayValue, getByText } = render(
    <EditGroupScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByText('★ Leader')).toBeTruthy());
  // Deselect the only selected member (who is the leader)
  fireEvent.press(getByText('@testuser'));
  fireEvent.press(getByText('Save Changes'));
  await waitFor(() => expect(getByText('Please select a group leader.')).toBeTruthy());
});

it('updates the group and replaces members on save', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(projectMembers))  // loadMembers
    .mockReturnValueOnce(buildQuery(null))             // update groups
    .mockReturnValueOnce(buildQuery(null))             // delete group_members
    .mockReturnValueOnce(buildQuery(null));            // insert group_members

  const { getByDisplayValue, getByText } = render(
    <EditGroupScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByDisplayValue('Alpha Team')).toBeTruthy());
  fireEvent.changeText(getByDisplayValue('Alpha Team'), 'Bravo Team');
  fireEvent.press(getByText('Save Changes'));

  await waitFor(() => expect(mockGoBack).toHaveBeenCalled());
  expect(supabase.from).toHaveBeenCalledWith('groups');
  expect(supabase.from).toHaveBeenCalledWith('group_members');
});

it('toggles member selection', async () => {
  const { getByText } = render(<EditGroupScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('@bob')).toBeTruthy());
  fireEvent.press(getByText('@bob'));
  await waitFor(() => expect(getByText('Set Leader')).toBeTruthy());
});
