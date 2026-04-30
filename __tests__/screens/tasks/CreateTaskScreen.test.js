import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import { supabase } from '../../../src/lib/supabase';
import CreateTaskScreen from '../../../src/screens/tasks/CreateTaskScreen';
import { buildQuery, mockGoBack } from '../../helpers';

const route = { params: { projectId: 'p-1', currentCount: 3 } };
const navigation = { goBack: mockGoBack, setOptions: jest.fn() };

const groups  = [{ id: 'g-1', name: 'Alpha Team' }];
const members = [{ user_id: 'u-2', profile: { id: 'u-2', username: 'bob' } }];

beforeEach(() => {
  jest.clearAllMocks();
  // loadGroupsAndMembers uses Promise.all with two from() calls
  supabase.from
    .mockReturnValueOnce(buildQuery(groups))
    .mockReturnValueOnce(buildQuery(members));
});

it('renders title input and Add Task button', async () => {
  const { getByPlaceholderText, getByText } = render(
    <CreateTaskScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Set up campsite perimeter')).toBeTruthy());
  expect(getByText('Add Task')).toBeTruthy();
});

it('shows error when title is empty', async () => {
  const { getByText } = render(<CreateTaskScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('Add Task')).toBeTruthy());
  fireEvent.press(getByText('Add Task'));
  await waitFor(() => expect(getByText('Task title is required.')).toBeTruthy());
});

it('shows None, Group, Member assignment mode buttons', async () => {
  const { getByText } = render(<CreateTaskScreen route={route} navigation={navigation} />);
  await waitFor(() => {
    expect(getByText('None')).toBeTruthy();
    expect(getByText('Group')).toBeTruthy();
    expect(getByText('Member')).toBeTruthy();
  });
});

it('shows group picker when Group mode is selected', async () => {
  const { getByText } = render(<CreateTaskScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('Group')).toBeTruthy());
  fireEvent.press(getByText('Group'));
  await waitFor(() => expect(getByText('Alpha Team')).toBeTruthy());
});

it('shows member picker when Member mode is selected', async () => {
  const { getByText } = render(<CreateTaskScreen route={route} navigation={navigation} />);
  await waitFor(() => expect(getByText('Member')).toBeTruthy());
  fireEvent.press(getByText('Member'));
  await waitFor(() => expect(getByText('@bob')).toBeTruthy());
});

it('creates task with no assignment and goes back', async () => {
  supabase.from.mockReturnValueOnce(buildQuery(null)); // tasks insert

  const { getByPlaceholderText, getByText } = render(
    <CreateTaskScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Set up campsite perimeter')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Set up campsite perimeter'), 'New Task');
  fireEvent.press(getByText('Add Task'));

  await waitFor(() => expect(mockGoBack).toHaveBeenCalled());
  expect(supabase.from).toHaveBeenCalledWith('tasks');
});

it('creates task with group assignment', async () => {
  supabase.from.mockReturnValueOnce(buildQuery(null));

  const { getByPlaceholderText, getByText } = render(
    <CreateTaskScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByText('Group')).toBeTruthy());
  fireEvent.press(getByText('Group'));
  await waitFor(() => expect(getByText('Alpha Team')).toBeTruthy());
  fireEvent.press(getByText('Alpha Team'));
  fireEvent.changeText(getByPlaceholderText('Set up campsite perimeter'), 'Group Task');
  fireEvent.press(getByText('Add Task'));

  await waitFor(() => expect(mockGoBack).toHaveBeenCalled());
});

it('shows error message when task insert fails', async () => {
  supabase.from.mockReturnValueOnce(buildQuery(null, { message: 'Permission denied' }));

  const { getByPlaceholderText, getByText } = render(
    <CreateTaskScreen route={route} navigation={navigation} />
  );
  await waitFor(() => expect(getByPlaceholderText('Set up campsite perimeter')).toBeTruthy());
  fireEvent.changeText(getByPlaceholderText('Set up campsite perimeter'), 'Task');
  fireEvent.press(getByText('Add Task'));

  await waitFor(() => expect(getByText('Permission denied')).toBeTruthy());
});
