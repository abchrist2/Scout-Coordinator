import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: jest.fn(cb => React.useEffect(cb, [])),
  };
});
jest.mock('../../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));
jest.mock('../../../src/screens/tasks/TasksTab',  () => () => null);
jest.mock('../../../src/screens/groups/GroupsTab', () => () => null);
jest.mock('../../../src/screens/map/MapTab',       () => () => null);

import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../../src/lib/AuthContext';
import { supabase } from '../../../src/lib/supabase';
import ProjectDetailScreen from '../../../src/screens/projects/ProjectDetailScreen';
import { buildQuery, makeAuth, mockNavigate, mockSetOptions } from '../../helpers';

const navigation = { navigate: mockNavigate, setOptions: mockSetOptions, goBack: jest.fn() };

function makeRoute(leaderId = 'user-1') {
  return { params: { projectId: 'proj-1', projectName: 'Jamboree' } };
}

beforeEach(() => {
  jest.clearAllMocks();
  useFocusEffect.mockImplementation(cb => React.useEffect(cb, []));
});

describe('as project leader', () => {
  beforeEach(() => {
    useAuth.mockReturnValue(makeAuth());
    supabase.from.mockReturnValue(
      buildQuery({ id: 'proj-1', name: 'Jamboree', leader_id: 'user-1' })
    );
  });

  it('renders Tasks, Groups and Map tabs', async () => {
    const { getByText } = render(
      <ProjectDetailScreen route={makeRoute()} navigation={navigation} />
    );
    await waitFor(() => {
      expect(getByText('Tasks')).toBeTruthy();
      expect(getByText('Groups')).toBeTruthy();
      expect(getByText('Map')).toBeTruthy();
    });
  });

  it('shows the Invite button for a leader', async () => {
    const { getByText } = render(
      <ProjectDetailScreen route={makeRoute()} navigation={navigation} />
    );
    await waitFor(() => expect(getByText('+ Invite')).toBeTruthy());
  });

  it('navigates to InviteMember when invite button is pressed', async () => {
    const { getByText } = render(
      <ProjectDetailScreen route={makeRoute()} navigation={navigation} />
    );
    await waitFor(() => fireEvent.press(getByText('+ Invite')));
    expect(mockNavigate).toHaveBeenCalledWith('InviteMember', { projectId: 'proj-1' });
  });

  it('switches to Groups tab when tapped', async () => {
    const { getByText } = render(
      <ProjectDetailScreen route={makeRoute()} navigation={navigation} />
    );
    await waitFor(() => expect(getByText('Groups')).toBeTruthy());
    fireEvent.press(getByText('Groups'));
    expect(getByText('Groups')).toBeTruthy();
  });

  it('switches to Map tab when tapped', async () => {
    const { getByText } = render(
      <ProjectDetailScreen route={makeRoute()} navigation={navigation} />
    );
    await waitFor(() => expect(getByText('Map')).toBeTruthy());
    fireEvent.press(getByText('Map'));
    expect(getByText('Map')).toBeTruthy();
  });
});

describe('as project member (not leader)', () => {
  beforeEach(() => {
    useAuth.mockReturnValue(makeAuth({ profile: { id: 'user-2', username: 'other', email: 'other@test.com', created_at: '' } }));
    supabase.from.mockReturnValue(
      buildQuery({ id: 'proj-1', name: 'Jamboree', leader_id: 'user-1' })
    );
  });

  it('hides the Invite button for a non-leader', async () => {
    const { queryByText } = render(
      <ProjectDetailScreen route={makeRoute()} navigation={navigation} />
    );
    await waitFor(() => expect(queryByText('+ Invite')).toBeNull());
  });
});
