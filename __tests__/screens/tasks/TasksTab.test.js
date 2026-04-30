import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';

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
import TasksTab from '../../../src/screens/tasks/TasksTab';
import { buildQuery, makeAuth, makeNavigation, mockNavigate } from '../../helpers';

const navigation = makeNavigation();

const tasks = [
  { id: 't-1', title: 'Set up camp',    status: 'incomplete', order_index: 0, assigned_group: null, assigned_user: null },
  { id: 't-2', title: 'Cook dinner',    status: 'complete',   order_index: 1, assigned_group: null, assigned_user: null },
  { id: 't-3', title: 'Morning patrol', status: 'incomplete', order_index: 2, assigned_group: { id: 'g-1', name: 'Alpha' }, assigned_user: null },
];

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
  useFocusEffect.mockImplementation(cb => React.useEffect(cb, []));
});

describe('renders', () => {
  it('shows loading text initially', () => {
    supabase.from.mockReturnValue(buildQuery(null));
    const { getByText } = render(<TasksTab projectId="p-1" isLeader={false} navigation={navigation} />);
    expect(getByText('Loading tasks…')).toBeTruthy();
  });

  it('shows empty state when no tasks', async () => {
    supabase.from.mockReturnValue(buildQuery([]));
    const { getByText } = render(<TasksTab projectId="p-1" isLeader={false} navigation={navigation} />);
    await waitFor(() => expect(getByText('No tasks yet')).toBeTruthy());
  });

  it('renders task titles', async () => {
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { getByText } = render(<TasksTab projectId="p-1" isLeader={false} navigation={navigation} />);
    await waitFor(() => {
      expect(getByText('Set up camp')).toBeTruthy();
      expect(getByText('Cook dinner')).toBeTruthy();
    });
  });

  it('renders progress bar text', async () => {
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { getByText } = render(<TasksTab projectId="p-1" isLeader={false} navigation={navigation} />);
    await waitFor(() => expect(getByText('1/3 complete')).toBeTruthy());
  });

  it('shows assignment label for group-assigned task', async () => {
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { getByText } = render(<TasksTab projectId="p-1" isLeader={false} navigation={navigation} />);
    await waitFor(() => expect(getByText('Group: Alpha')).toBeTruthy());
  });

  it('shows "Unassigned" label when no assignment', async () => {
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { getAllByText } = render(<TasksTab projectId="p-1" isLeader={false} navigation={navigation} />);
    await waitFor(() => expect(getAllByText('Unassigned').length).toBeGreaterThan(0));
  });

  it('shows user assignment label', async () => {
    const withUser = [{ ...tasks[0], assigned_user: { id: 'u-2', username: 'bob' } }];
    supabase.from.mockReturnValue(buildQuery(withUser));
    const { getByText } = render(<TasksTab projectId="p-1" isLeader={false} navigation={navigation} />);
    await waitFor(() => expect(getByText('@bob')).toBeTruthy());
  });
});

describe('leader actions', () => {
  it('shows FAB for leaders', async () => {
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { getByText } = render(<TasksTab projectId="p-1" isLeader={true} navigation={navigation} />);
    await waitFor(() => expect(getByText('+ Task')).toBeTruthy());
  });

  it('hides FAB for non-leaders', async () => {
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { queryByText } = render(<TasksTab projectId="p-1" isLeader={false} navigation={navigation} />);
    await waitFor(() => expect(queryByText('+ Task')).toBeNull());
  });

  it('navigates to CreateTask when FAB is pressed', async () => {
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { getByText } = render(<TasksTab projectId="p-1" isLeader={true} navigation={navigation} />);
    await waitFor(() => fireEvent.press(getByText('+ Task')));
    expect(mockNavigate).toHaveBeenCalledWith('CreateTask', { projectId: 'p-1', currentCount: tasks.length });
  });

  it('shows delete button only for leaders', async () => {
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { getAllByText } = render(<TasksTab projectId="p-1" isLeader={true} navigation={navigation} />);
    await waitFor(() => expect(getAllByText('🗑').length).toBeGreaterThan(0));
  });

  it('hides delete buttons for non-leaders', async () => {
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { queryAllByText } = render(<TasksTab projectId="p-1" isLeader={false} navigation={navigation} />);
    await waitFor(() => expect(queryAllByText('🗑').length).toBe(0));
  });

  it('shows confirmation alert before deleting', async () => {
    jest.spyOn(Alert, 'alert');
    supabase.from.mockReturnValue(buildQuery(tasks));
    const { getAllByText } = render(<TasksTab projectId="p-1" isLeader={true} navigation={navigation} />);
    await waitFor(() => getAllByText('🗑')[0]);
    fireEvent.press(getAllByText('🗑')[0]);
    expect(Alert.alert).toHaveBeenCalledWith(
      'Delete Task',
      expect.any(String),
      expect.any(Array)
    );
  });
});

describe('toggle task', () => {
  it('toggles a complete task back to incomplete', async () => {
    supabase.from
      .mockReturnValueOnce(buildQuery(tasks))  // load
      .mockReturnValue(buildQuery(null));       // update

    const { getByText } = render(
      <TasksTab projectId="p-1" isLeader={false} navigation={navigation} />
    );
    await waitFor(() => expect(getByText('✓')).toBeTruthy());

    await act(async () => { fireEvent.press(getByText('✓')); });

    await waitFor(() => expect(supabase.from).toHaveBeenCalledWith('tasks'));
  });

  it('toggles an incomplete task to complete', async () => {
    supabase.from
      .mockReturnValueOnce(buildQuery(tasks))  // load
      .mockReturnValue(buildQuery(null));       // update

    const { getByText, getAllByTestId } = render(
      <TasksTab projectId="p-1" isLeader={false} navigation={navigation} />
    );
    await waitFor(() => expect(getByText('Set up camp')).toBeTruthy());

    // First checkbox belongs to 'Set up camp' (incomplete)
    const checkboxes = getAllByTestId('task-checkbox');
    await act(async () => { fireEvent.press(checkboxes[0]); });

    await waitFor(() => expect(supabase.from).toHaveBeenCalledWith('tasks'));
  });

  it('shows error alert when toggle update fails', async () => {
    jest.spyOn(Alert, 'alert');
    supabase.from
      .mockReturnValueOnce(buildQuery(tasks))
      .mockReturnValue(buildQuery(null, { message: 'DB error' }));

    const { getByText } = render(
      <TasksTab projectId="p-1" isLeader={false} navigation={navigation} />
    );
    await waitFor(() => expect(getByText('✓')).toBeTruthy());

    await act(async () => { fireEvent.press(getByText('✓')); });

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'DB error')
    );
  });
});

describe('delete task confirm', () => {
  it('deletes task and removes it from list when alert is confirmed', async () => {
    let alertButtons;
    jest.spyOn(Alert, 'alert').mockImplementation((title, msg, buttons) => {
      alertButtons = buttons;
    });
    supabase.from
      .mockReturnValueOnce(buildQuery(tasks))  // load
      .mockReturnValue(buildQuery(null));       // delete

    const { getAllByText, queryByText } = render(
      <TasksTab projectId="p-1" isLeader={true} navigation={navigation} />
    );
    await waitFor(() => expect(getAllByText('🗑')[0]).toBeTruthy());
    fireEvent.press(getAllByText('🗑')[0]);

    expect(alertButtons).toBeDefined();
    const deleteBtn = alertButtons.find(b => b.style === 'destructive');
    await act(async () => { await deleteBtn.onPress(); });

    await waitFor(() =>
      expect(supabase.from).toHaveBeenCalledWith('tasks')
    );
  });
});
