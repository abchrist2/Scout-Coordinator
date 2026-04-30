import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

jest.mock('../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));

import { useAuth } from '../../src/lib/AuthContext';
import ProfileScreen from '../../src/screens/ProfileScreen';
import { makeAuth } from '../helpers';

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
});

it('renders the username and email', () => {
  const { getByText, getAllByText } = render(<ProfileScreen />);
  expect(getByText('testuser')).toBeTruthy();
  // email appears in both the hero banner and Account Details card
  expect(getAllByText('test@example.com').length).toBeGreaterThanOrEqual(1);
});

it('renders the Scout Leader role label', () => {
  const { getByText } = render(<ProfileScreen />);
  expect(getByText('Scout Leader')).toBeTruthy();
});

it('shows @username in Account Details', () => {
  const { getByText } = render(<ProfileScreen />);
  expect(getByText('@testuser')).toBeTruthy();
});

it('shows formatted member since date', () => {
  const { getByText } = render(<ProfileScreen />);
  // created_at is 2024-01-01T00:00:00Z — timezone shifts can render as Dec 31 or Jan 1
  expect(getByText(/January 1, 2024|December 31, 2023/)).toBeTruthy();
});

it('renders the Sign Out button', () => {
  const { getByText } = render(<ProfileScreen />);
  expect(getByText('Sign Out')).toBeTruthy();
});

it('shows confirmation alert when Sign Out is pressed', () => {
  jest.spyOn(Alert, 'alert');
  const { getByText } = render(<ProfileScreen />);
  fireEvent.press(getByText('Sign Out'));
  expect(Alert.alert).toHaveBeenCalledWith(
    'Sign Out',
    expect.any(String),
    expect.any(Array)
  );
});

it('calls signOut when confirmed in the alert', async () => {
  const signOut = jest.fn();
  useAuth.mockReturnValue(makeAuth({ signOut }));

  let alertButtons;
  jest.spyOn(Alert, 'alert').mockImplementation((title, msg, buttons) => {
    alertButtons = buttons;
  });

  const { getByText } = render(<ProfileScreen />);
  fireEvent.press(getByText('Sign Out'));
  const confirm = alertButtons.find(b => b.style === 'destructive');
  confirm.onPress();
  expect(signOut).toHaveBeenCalled();
});
