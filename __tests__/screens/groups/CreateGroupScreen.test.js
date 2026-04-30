import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('../../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import { useAuth } from '../../../src/lib/AuthContext';
import { supabase } from '../../../src/lib/supabase';
import CreateGroupScreen from '../../../src/screens/groups/CreateGroupScreen';
import { buildQuery, makeAuth, mockGoBack } from '../../helpers';

const route = { params: { projectId: 'p-1' } };
const navigation = { goBack: mockGoBack, setOptions: jest.fn() };

const projectMembers = [
  { user_id: 'user-1', profile: { id: 'user-1', username: 'testuser' } },
  { user_id: 'user-2', profile: { id: 'user-2', username: 'bob' } },
];

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
  supabase.from.mockReturnValue(buildQuery(projectMembers));
});

it('renders group name input and create button', async () => {
  const { getByPlaceholderText, getByText } = render(
    <CreateGroupScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Alpha Team')).toBeTruthy());
  expect(getByText('Create Group')).toBeTruthy();
});

it('loads and displays project members', async () => {
  const { getByText } = render(<CreateGroupScreen route={route} navigation={navigation} />);
  await waitFor(() => {
    expect(getByText('@testuser')).toBeTruthy();
    expect(getByText('@bob')).toBeTruthy();
  });
});

it('current user is pre-selected with leader tag', async () => {
  const { getByText } = render(<CreateGroupScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('★ Leader')).toBeTruthy());
});

it('shows error when group name is empty', async () => {
  const { getByText } = render(<CreateGroupScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('Create Group')).toBeTruthy());
  fireEvent.press(getByText('Create Group'));
  await waitFor(() => expect(getByText('Group name is required.')).toBeTruthy());
});

it('shows error when no leader is selected', async () => {
  const { getByPlaceholderText, getByText } = render(
    <CreateGroupScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByText('★ Leader')).toBeTruthy());
  // Deselect current user (who is the leader) by pressing their row
  fireEvent.press(getByText('@testuser'));
  fireEvent.changeText(getByPlaceholderText('Alpha Team'), 'Alpha');
  fireEvent.press(getByText('Create Group'));
  await waitFor(() => expect(getByText('Please select a group leader.')).toBeTruthy());
});

it('creates the group and adds members on success', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(projectMembers))   // loadMembers
    .mockReturnValueOnce(buildQuery({ id: 'g-1', name: 'Alpha' }))  // groups insert
    .mockReturnValueOnce(buildQuery(null));             // group_members insert

  const { getByPlaceholderText, getByText } = render(
    <CreateGroupScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Alpha Team')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Alpha Team'), 'Alpha');
  fireEvent.press(getByText('Create Group'));

  await waitFor(() => expect(mockGoBack).toHaveBeenCalled());
  expect(supabase.from).toHaveBeenCalledWith('groups');
});

it('shows error message when group insert fails', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(projectMembers))
    .mockReturnValueOnce(buildQuery(null, { message: 'Group creation failed' }));

  const { getByPlaceholderText, getByText } = render(
    <CreateGroupScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Alpha Team')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Alpha Team'), 'Alpha');
  fireEvent.press(getByText('Create Group'));

  await waitFor(() => expect(getByText('Group creation failed')).toBeTruthy());
});

it('toggles member selection when row is pressed', async () => {
  const { getByText } = render(<CreateGroupScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('@bob')).toBeTruthy());
  // Bob starts unselected; pressing selects them
  fireEvent.press(getByText('@bob'));
  // After selection, Set Leader option should appear
  await waitFor(() => expect(getByText('Set Leader')).toBeTruthy());
});
