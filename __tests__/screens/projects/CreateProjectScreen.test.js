import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('../../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../../src/lib/supabase', () => ({
  supabase: { from: jest.fn(), auth: { getSession: jest.fn() } },
}));

import { useAuth } from '../../../src/lib/AuthContext';
import { supabase } from '../../../src/lib/supabase';
import CreateProjectScreen from '../../../src/screens/projects/CreateProjectScreen';
import { buildQuery, makeAuth, mockNavigate, mockReplace } from '../../helpers';

const navigation = { navigate: mockNavigate, replace: mockReplace, setOptions: jest.fn() };

const createdProject = { id: 'proj-1', name: 'Jamboree', description: null, leader_id: 'user-1' };

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
  supabase.auth.getSession.mockResolvedValue({ data: { session: { user: { id: 'user-1' } } } });
});

it('renders name and description inputs', () => {
  const { getByPlaceholderText } = render(<CreateProjectScreen navigation={navigation} />);
  expect(getByPlaceholderText('Jamboree 2025')).toBeTruthy();
  expect(getByPlaceholderText('Optional short description…')).toBeTruthy();
});

it('shows error when project name is empty', async () => {
  const { getByText } = render(<CreateProjectScreen navigation={navigation} />);
  fireEvent.press(getByText('Create Project'));
  await waitFor(() => expect(getByText('Project name is required.')).toBeTruthy());
});

it('inserts a project row with correct data', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(createdProject))   // projects insert
    .mockReturnValueOnce(buildQuery(null));             // project_members insert

  const { getByPlaceholderText, getByText } = render(<CreateProjectScreen navigation={navigation} />);
  fireEvent.changeText(getByPlaceholderText('Jamboree 2025'), 'New Camp');
  fireEvent.press(getByText('Create Project'));

  await waitFor(() => {
    const call = supabase.from.mock.calls[0];
    expect(call[0]).toBe('projects');
  });
});

it('adds the creator as leader in project_members', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(createdProject))
    .mockReturnValueOnce(buildQuery(null));

  const { getByPlaceholderText, getByText } = render(<CreateProjectScreen navigation={navigation} />);
  fireEvent.changeText(getByPlaceholderText('Jamboree 2025'), 'New Camp');
  fireEvent.press(getByText('Create Project'));

  await waitFor(() => {
    const fromCalls = supabase.from.mock.calls.map(c => c[0]);
    expect(fromCalls).toContain('project_members');
  });
});

it('navigates to ProjectDetail on success', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(createdProject))
    .mockReturnValueOnce(buildQuery(null));

  const { getByPlaceholderText, getByText } = render(<CreateProjectScreen navigation={navigation} />);
  fireEvent.changeText(getByPlaceholderText('Jamboree 2025'), 'New Camp');
  fireEvent.press(getByText('Create Project'));

  await waitFor(() =>
    expect(mockReplace).toHaveBeenCalledWith('ProjectDetail', {
      projectId: 'proj-1',
      projectName: 'Jamboree',
    })
  );
});

it('shows error message when project insert fails', async () => {
  supabase.from.mockReturnValue(buildQuery(null, { message: 'RLS violation' }));

  const { getByPlaceholderText, getByText } = render(<CreateProjectScreen navigation={navigation} />);
  fireEvent.changeText(getByPlaceholderText('Jamboree 2025'), 'New Camp');
  fireEvent.press(getByText('Create Project'));

  await waitFor(() => expect(getByText('RLS violation')).toBeTruthy());
});
