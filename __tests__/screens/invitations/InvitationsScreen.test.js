import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: jest.fn(cb => React.useEffect(cb, [])),
  };
});
jest.mock('../../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../../src/lib/AuthContext';
import { supabase } from '../../../src/lib/supabase';
import InvitationsScreen from '../../../src/screens/invitations/InvitationsScreen';
import { buildQuery, makeAuth, mockNavigate } from '../../helpers';

const navigation = { navigate: mockNavigate };

const invitations = [
  {
    id: 'inv-1',
    project_id: 'p-1',
    status: 'pending',
    project:  { id: 'p-1', name: 'Jamboree 2025', description: 'A big event' },
    inviter:  { username: 'leader1' },
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
  useFocusEffect.mockImplementation(cb => React.useEffect(cb, []));
});

it('shows loading state initially', () => {
  supabase.from.mockReturnValue(buildQuery(null));
  const { getByText } = render(<InvitationsScreen navigation={navigation} />);
  expect(getByText('Loading…')).toBeTruthy();
});

it('shows empty state when no invitations', async () => {
  supabase.from.mockReturnValue(buildQuery([]));
  const { getByText } = render(<InvitationsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('No pending invitations')).toBeTruthy());
});

it('renders invitation with project name and inviter', async () => {
  supabase.from.mockReturnValue(buildQuery(invitations));
  const { getByText } = render(<InvitationsScreen navigation={navigation} />);
  await waitFor(() => {
    expect(getByText('Jamboree 2025')).toBeTruthy();
    expect(getByText('Invited by @leader1')).toBeTruthy();
  });
});

it('renders project description when present', async () => {
  supabase.from.mockReturnValue(buildQuery(invitations));
  const { getByText } = render(<InvitationsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('A big event')).toBeTruthy());
});

it('shows count badge when invitations exist', async () => {
  supabase.from.mockReturnValue(buildQuery(invitations));
  const { getByText } = render(<InvitationsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('1')).toBeTruthy());
});

it('accepts invitation, inserts member, and navigates to project', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(invitations))   // load invitations
    .mockReturnValueOnce(buildQuery(null))           // update invitation status
    .mockReturnValueOnce(buildQuery(null));          // insert project_members

  const { getByText } = render(<InvitationsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('Accept')).toBeTruthy());
  fireEvent.press(getByText('Accept'));

  await waitFor(() => {
    expect(supabase.from).toHaveBeenCalledWith('invitations');
    expect(supabase.from).toHaveBeenCalledWith('project_members');
    expect(mockNavigate).toHaveBeenCalledWith('ProjectDetail', {
      projectId: 'p-1',
      projectName: 'Jamboree 2025',
    });
  });
});

it('declines invitation and removes it from the list', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(invitations))
    .mockReturnValueOnce(buildQuery(null));  // update invitation status

  const { getByText, queryByText } = render(<InvitationsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('Decline')).toBeTruthy());
  await act(async () => { fireEvent.press(getByText('Decline')); });

  await waitFor(() => expect(queryByText('Jamboree 2025')).toBeNull());
  expect(mockNavigate).not.toHaveBeenCalled();
});

it('does not navigate after declining', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(invitations))
    .mockReturnValueOnce(buildQuery(null));

  const { getByText } = render(<InvitationsScreen navigation={navigation} />);
  await waitFor(() => fireEvent.press(getByText('Decline')));
  await waitFor(() => {});
  expect(mockNavigate).not.toHaveBeenCalled();
});
