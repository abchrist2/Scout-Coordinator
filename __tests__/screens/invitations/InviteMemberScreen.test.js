import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

jest.mock('../../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import { useAuth } from '../../../src/lib/AuthContext';
import { supabase } from '../../../src/lib/supabase';
import InviteMemberScreen from '../../../src/screens/invitations/InviteMemberScreen';
import { buildQuery, makeAuth, mockNavigate } from '../../helpers';

const route = { params: { projectId: 'p-1' } };
const navigation = { navigate: mockNavigate, goBack: jest.fn() };

const currentMembers  = [{ user_id: 'user-1' }];
const pendingInvites  = [{ invitee_id: 'user-3' }];
const pastCollabs     = [
  { invitee_id: 'user-4', profile: { id: 'user-4', username: 'alice' } },
];
const searchResults   = [
  { id: 'user-5', username: 'charlie' },
  { id: 'user-1', username: 'testuser' },  // current member
  { id: 'user-3', username: 'existing' },  // already invited
];

function setupContextMocks() {
  supabase.from
    .mockReturnValueOnce(buildQuery(currentMembers))  // project_members
    .mockReturnValueOnce(buildQuery(pendingInvites))  // invitations (pending)
    .mockReturnValueOnce(buildQuery(pastCollabs));    // past collaborators
}

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
  setupContextMocks();
});

it('renders the search input', async () => {
  const { getByPlaceholderText } = render(<InviteMemberScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByPlaceholderText('Search by username…')).toBeTruthy());
});

it('shows Recent Collaborators section when no query', async () => {
  const { getByText } = render(<InviteMemberScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('Recent Collaborators')).toBeTruthy());
});

it('shows past collaborator username', async () => {
  const { getByText } = render(<InviteMemberScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('@alice')).toBeTruthy());
});

it('does not show Recent Collaborators section when query has 2+ chars', async () => {
  supabase.from.mockReturnValue(buildQuery([]));  // search results
  const { getByPlaceholderText, queryByText } = render(
    <InviteMemberScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Search by username…')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Search by username…'), 'ch');
  await waitFor(() => expect(queryByText('Recent Collaborators')).toBeNull());
});

it('searches users when query length >= 2', async () => {
  supabase.from.mockReturnValueOnce(buildQuery(searchResults));
  const { getByPlaceholderText } = render(<InviteMemberScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByPlaceholderText('Search by username…')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Search by username…'), 'ch');
  await waitFor(() => expect(supabase.from).toHaveBeenCalledWith('profiles'));
});

it('shows Invite button for uninvited non-members', async () => {
  supabase.from.mockReturnValueOnce(buildQuery(searchResults));
  const { getByPlaceholderText, getByText } = render(
    <InviteMemberScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Search by username…')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Search by username…'), 'ch');
  await waitFor(() => expect(getByText('@charlie')).toBeTruthy());
  expect(getByText('Invite')).toBeTruthy();
});

it('shows Member label for current project members', async () => {
  supabase.from.mockReturnValueOnce(buildQuery(searchResults));
  const { getByPlaceholderText, getByText } = render(
    <InviteMemberScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Search by username…')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Search by username…'), 'te');
  await waitFor(() => expect(getByText('@testuser')).toBeTruthy());
  expect(getByText('Member')).toBeTruthy();
});

it('shows Invited label for users with pending invites', async () => {
  supabase.from.mockReturnValueOnce(buildQuery(searchResults));
  const { getByPlaceholderText, getByText } = render(
    <InviteMemberScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Search by username…')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Search by username…'), 'ex');
  await waitFor(() => expect(getByText('@existing')).toBeTruthy());
  expect(getByText('Invited')).toBeTruthy();
});

it('sends invite and shows alert on success', async () => {
  jest.spyOn(Alert, 'alert');
  supabase.from
    .mockReturnValueOnce(buildQuery(searchResults))  // search
    .mockReturnValueOnce(buildQuery(null));           // insert invitation

  const { getByPlaceholderText, getByText } = render(
    <InviteMemberScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Search by username…')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Search by username…'), 'ch');
  await waitFor(() => expect(getByText('Invite')).toBeTruthy());
  fireEvent.press(getByText('Invite'));

  await waitFor(() => {
    expect(supabase.from).toHaveBeenCalledWith('invitations');
    expect(Alert.alert).toHaveBeenCalledWith('Invite Sent', expect.any(String));
  });
});

it('clears results when clear button is pressed', async () => {
  const { getByPlaceholderText, getByText, queryByText } = render(
    <InviteMemberScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Search by username…')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Search by username…'), 'ch');
  fireEvent.press(getByText('✕'));
  await waitFor(() => expect(queryByText('Searching…')).toBeNull());
});
