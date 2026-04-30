import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('../../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));

import { useAuth } from '../../../src/lib/AuthContext';
import RegisterScreen from '../../../src/screens/auth/RegisterScreen';
import { makeAuth, mockNavigate } from '../../helpers';

const navigation = { navigate: mockNavigate };

// The screen has "Create Account" as both a card heading and the button label,
// so getAllByText returns two elements. Index [1] is the button.
function getSubmitButton(getAllByText) {
  return getAllByText('Create Account')[1];
}

function renderScreen() {
  return render(<RegisterScreen navigation={navigation} />);
}

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
});

it('renders all four fields and the create account button', () => {
  const { getByPlaceholderText, getAllByText } = renderScreen();
  expect(getByPlaceholderText('you@example.com')).toBeTruthy();
  expect(getByPlaceholderText('troop_leader_42')).toBeTruthy();
  expect(getAllByText('Create Account').length).toBeGreaterThanOrEqual(1);
});

it('shows "all fields required" when any field is empty', async () => {
  const { getAllByText, getByText } = renderScreen();
  fireEvent.press(getSubmitButton(getAllByText));
  await waitFor(() => expect(getByText('All fields are required.')).toBeTruthy());
});

it('shows error when username is too short', async () => {
  const { getByPlaceholderText, getAllByText, getByText, getAllByPlaceholderText } = renderScreen();
  fireEvent.changeText(getByPlaceholderText('you@example.com'), 'test@test.com');
  fireEvent.changeText(getByPlaceholderText('troop_leader_42'), 'ab');
  const pwInputs = getAllByPlaceholderText('••••••••');
  fireEvent.changeText(pwInputs[0], 'secret123');
  fireEvent.changeText(pwInputs[1], 'secret123');
  fireEvent.press(getSubmitButton(getAllByText));
  await waitFor(() =>
    expect(getByText('Username must be at least 3 characters.')).toBeTruthy()
  );
});

it('shows error when password is too short', async () => {
  const { getByPlaceholderText, getAllByText, getByText, getAllByPlaceholderText } = renderScreen();
  fireEvent.changeText(getByPlaceholderText('you@example.com'), 'test@test.com');
  fireEvent.changeText(getByPlaceholderText('troop_leader_42'), 'tester');
  const pwInputs = getAllByPlaceholderText('••••••••');
  fireEvent.changeText(pwInputs[0], '123');
  fireEvent.changeText(pwInputs[1], '123');
  fireEvent.press(getSubmitButton(getAllByText));
  await waitFor(() =>
    expect(getByText('Password must be at least 6 characters.')).toBeTruthy()
  );
});

it('shows error when passwords do not match', async () => {
  const { getByPlaceholderText, getAllByText, getByText, getAllByPlaceholderText } = renderScreen();
  fireEvent.changeText(getByPlaceholderText('you@example.com'), 'test@test.com');
  fireEvent.changeText(getByPlaceholderText('troop_leader_42'), 'tester');
  const pwInputs = getAllByPlaceholderText('••••••••');
  fireEvent.changeText(pwInputs[0], 'secret123');
  fireEvent.changeText(pwInputs[1], 'different');
  fireEvent.press(getSubmitButton(getAllByText));
  await waitFor(() => expect(getByText('Passwords do not match.')).toBeTruthy());
});

it('calls signUp with lowercased email and username', async () => {
  const signUp = jest.fn().mockResolvedValue({ data: {}, error: null });
  useAuth.mockReturnValue(makeAuth({ signUp }));

  const { getByPlaceholderText, getAllByText, getAllByPlaceholderText } = renderScreen();
  fireEvent.changeText(getByPlaceholderText('you@example.com'), 'Test@Test.COM');
  fireEvent.changeText(getByPlaceholderText('troop_leader_42'), 'Tester');
  const pwInputs = getAllByPlaceholderText('••••••••');
  fireEvent.changeText(pwInputs[0], 'secret123');
  fireEvent.changeText(pwInputs[1], 'secret123');
  fireEvent.press(getSubmitButton(getAllByText));

  await waitFor(() =>
    expect(signUp).toHaveBeenCalledWith('test@test.com', 'secret123', 'tester')
  );
});

it('displays Supabase error message on failure', async () => {
  const signUp = jest.fn().mockResolvedValue({ data: null, error: { message: 'Email already in use' } });
  useAuth.mockReturnValue(makeAuth({ signUp }));

  const { getByPlaceholderText, getAllByText, getByText, getAllByPlaceholderText } = renderScreen();
  fireEvent.changeText(getByPlaceholderText('you@example.com'), 'test@test.com');
  fireEvent.changeText(getByPlaceholderText('troop_leader_42'), 'tester');
  const pwInputs = getAllByPlaceholderText('••••••••');
  fireEvent.changeText(pwInputs[0], 'secret123');
  fireEvent.changeText(pwInputs[1], 'secret123');
  fireEvent.press(getSubmitButton(getAllByText));

  await waitFor(() => expect(getByText('Email already in use')).toBeTruthy());
});

it('navigates to Login when sign in link is pressed', () => {
  const { getByText } = renderScreen();
  fireEvent.press(getByText(/sign in/i));
  expect(mockNavigate).toHaveBeenCalledWith('Login');
});
