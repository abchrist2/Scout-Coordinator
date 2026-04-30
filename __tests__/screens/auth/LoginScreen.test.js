import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';

jest.mock('../../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));

import { useAuth } from '../../../src/lib/AuthContext';
import LoginScreen from '../../../src/screens/auth/LoginScreen';
import { makeAuth, mockNavigate } from '../../helpers';

const navigation = { navigate: mockNavigate };

// "Sign In" appears as both the card heading and the button label.
// Index [1] is the button.
function getSignInButton(getAllByText) {
  return getAllByText('Sign In')[1];
}

function renderScreen() {
  return render(<LoginScreen navigation={navigation} />);
}

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
});

it('renders email and password inputs and a login button', () => {
  const { getByPlaceholderText, getAllByText } = renderScreen();
  expect(getByPlaceholderText('you@example.com')).toBeTruthy();
  expect(getByPlaceholderText('••••••••')).toBeTruthy();
  expect(getAllByText('Sign In').length).toBeGreaterThanOrEqual(1);
});

it('shows error when fields are empty', async () => {
  const { getAllByText, getByText } = renderScreen();
  fireEvent.press(getSignInButton(getAllByText));
  await waitFor(() =>
    expect(getByText('Please enter your email and password.')).toBeTruthy()
  );
});

it('shows error when password is empty', async () => {
  const { getByPlaceholderText, getAllByText, getByText } = renderScreen();
  fireEvent.changeText(getByPlaceholderText('you@example.com'), 'test@test.com');
  fireEvent.press(getSignInButton(getAllByText));
  await waitFor(() =>
    expect(getByText('Please enter your email and password.')).toBeTruthy()
  );
});

it('calls signIn with trimmed and lowercased email', async () => {
  const signIn = jest.fn().mockResolvedValue({ data: {}, error: null });
  useAuth.mockReturnValue(makeAuth({ signIn }));

  const { getByPlaceholderText, getAllByText } = renderScreen();
  fireEvent.changeText(getByPlaceholderText('you@example.com'), '  Test@Test.COM  ');
  fireEvent.changeText(getByPlaceholderText('••••••••'), 'secret123');
  fireEvent.press(getSignInButton(getAllByText));

  await waitFor(() =>
    expect(signIn).toHaveBeenCalledWith('test@test.com', 'secret123')
  );
});

it('displays Supabase error message on failed login', async () => {
  const signIn = jest.fn().mockResolvedValue({ data: null, error: { message: 'Invalid credentials' } });
  useAuth.mockReturnValue(makeAuth({ signIn }));

  const { getByPlaceholderText, getAllByText, getByText } = renderScreen();
  fireEvent.changeText(getByPlaceholderText('you@example.com'), 'test@test.com');
  fireEvent.changeText(getByPlaceholderText('••••••••'), 'wrongpass');
  fireEvent.press(getSignInButton(getAllByText));

  await waitFor(() => expect(getByText('Invalid credentials')).toBeTruthy());
});

it('navigates to Register screen when link is tapped', () => {
  const { getByText } = renderScreen();
  fireEvent.press(getByText('Create one'));
  expect(mockNavigate).toHaveBeenCalledWith('Register');
});
