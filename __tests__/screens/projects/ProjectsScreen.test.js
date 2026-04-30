import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useNavigation: jest.fn(),
    useFocusEffect: jest.fn(cb => React.useEffect(cb, [])),
    useRoute: jest.fn(() => ({ params: {} })),
  };
});
jest.mock('../../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../../src/lib/supabase', () => ({
  supabase: { from: jest.fn() },
}));

import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../../src/lib/AuthContext';
import { supabase } from '../../../src/lib/supabase';
import ProjectsScreen from '../../../src/screens/projects/ProjectsScreen';
import { buildQuery, makeAuth, makeNavigation, mockNavigate } from '../../helpers';

const navigation = makeNavigation();

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
  useFocusEffect.mockImplementation(cb => React.useEffect(cb, []));
});

it('renders the hero banner with username and email', async () => {
  supabase.from.mockReturnValue(buildQuery([]));
  const { getByText } = render(<ProjectsScreen navigation={navigation} />);
  await waitFor(() => {
    expect(getByText('testuser')).toBeTruthy();
    expect(getByText('test@example.com')).toBeTruthy();
  });
});

it('shows empty state when user has no projects', async () => {
  supabase.from.mockReturnValue(buildQuery([]));
  const { getByText } = render(<ProjectsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('No projects yet')).toBeTruthy());
});

it('renders a list of projects', async () => {
  const projects = [
    { role: 'leader', project: { id: 'p-1', name: 'Jamboree 2025', description: null, leader_id: 'user-1', created_at: '' } },
    { role: 'member', project: { id: 'p-2', name: 'Camp Alpha',    description: null, leader_id: 'user-2', created_at: '' } },
  ];
  supabase.from.mockReturnValue(buildQuery(projects));

  const { getByText } = render(<ProjectsScreen navigation={navigation} />);
  await waitFor(() => {
    expect(getByText('Jamboree 2025')).toBeTruthy();
    expect(getByText('Camp Alpha')).toBeTruthy();
  });
});

it('navigates to ProjectDetail when a project is tapped', async () => {
  const projects = [
    { role: 'leader', project: { id: 'p-1', name: 'Jamboree 2025', description: null, leader_id: 'user-1', created_at: '' } },
  ];
  supabase.from.mockReturnValue(buildQuery(projects));

  const { getByText } = render(<ProjectsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('Jamboree 2025')).toBeTruthy());
  fireEvent.press(getByText('Jamboree 2025'));
  expect(mockNavigate).toHaveBeenCalledWith('ProjectDetail', { projectId: 'p-1', projectName: 'Jamboree 2025' });
});

it('navigates to CreateProject when tile is pressed', async () => {
  supabase.from.mockReturnValue(buildQuery([]));
  const { getByText } = render(<ProjectsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('New Project')).toBeTruthy());
  fireEvent.press(getByText('New Project'));
  expect(mockNavigate).toHaveBeenCalledWith('CreateProject');
});

it('navigates to Invitations when tile is pressed', async () => {
  supabase.from.mockReturnValue(buildQuery([]));
  const { getByText } = render(<ProjectsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('Invitations')).toBeTruthy());
  fireEvent.press(getByText('Invitations'));
  expect(mockNavigate).toHaveBeenCalledWith('Invitations');
});

it('navigates to Profile when tile is pressed', async () => {
  supabase.from.mockReturnValue(buildQuery([]));
  const { getByText } = render(<ProjectsScreen navigation={navigation} />);
  await waitFor(() => expect(getByText('My Profile')).toBeTruthy());
  fireEvent.press(getByText('My Profile'));
  expect(mockNavigate).toHaveBeenCalledWith('Profile');
});

it('reloads projects on focus', async () => {
  supabase.from.mockReturnValue(buildQuery([]));
  render(<ProjectsScreen navigation={navigation} />);
  await waitFor(() => expect(supabase.from).toHaveBeenCalledWith('project_members'));
});