import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

jest.mock('../../src/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
    auth: {
      getSession:          jest.fn(),
      signUp:              jest.fn(),
      signInWithPassword:  jest.fn(),
      signOut:             jest.fn(),
      onAuthStateChange:   jest.fn(),
    },
  },
}));

import { supabase } from '../../src/lib/supabase';
import { AuthProvider, useAuth } from '../../src/lib/AuthContext';
import { buildQuery, mockProfile, mockSession } from '../helpers';

const unsubscribe = jest.fn();

function Consumer() {
  const auth = useAuth();
  return (
    <>
      <Text testID="loading">{String(auth.loading)}</Text>
      <Text testID="username">{auth.profile?.username ?? 'none'}</Text>
      <Text testID="error">{auth.profileError ?? 'none'}</Text>
    </>
  );
}

function setup() {
  return render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  supabase.auth.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe } },
  });
});

describe('AuthProvider', () => {
  it('starts in loading state', () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    const { getByTestId } = setup();
    expect(getByTestId('loading').props.children).toBe('true');
  });

  it('sets loading to false when no session', async () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    const { getByTestId } = setup();
    await waitFor(() => expect(getByTestId('loading').props.children).toBe('false'));
  });

  it('loads profile when session exists', async () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: mockSession } });
    supabase.from.mockReturnValue(buildQuery(mockProfile));

    const { getByTestId } = setup();
    await waitFor(() => expect(getByTestId('username').props.children).toBe('testuser'));
  });

  it('signs out and sets profileError when profile is missing', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    supabase.auth.getSession.mockResolvedValue({ data: { session: mockSession } });
    supabase.from.mockReturnValue(buildQuery(null, { message: 'not found' }));
    supabase.auth.signOut.mockResolvedValue({});

    const { getByTestId } = setup();
    await waitFor(() =>
      expect(getByTestId('error').props.children).not.toBe('none')
    );
    expect(supabase.auth.signOut).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('unsubscribes from auth state changes on unmount', async () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    const { unmount } = setup();
    await waitFor(() => {});
    unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('clears profile when session is removed', async () => {
    let stateChangeCallback;
    supabase.auth.onAuthStateChange.mockImplementation(cb => {
      stateChangeCallback = cb;
      return { data: { subscription: { unsubscribe } } };
    });
    supabase.auth.getSession.mockResolvedValue({ data: { session: mockSession } });
    supabase.from.mockReturnValue(buildQuery(mockProfile));

    const { getByTestId } = setup();
    await waitFor(() => expect(getByTestId('username').props.children).toBe('testuser'));

    act(() => stateChangeCallback('SIGNED_OUT', null));
    await waitFor(() => expect(getByTestId('username').props.children).toBe('none'));
  });
});

describe('signUp', () => {
  it('calls supabase.auth.signUp with correct params', async () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    supabase.auth.signUp.mockResolvedValue({ data: {}, error: null });

    let authCtx;
    function Capture() {
      authCtx = useAuth();
      return null;
    }
    render(<AuthProvider><Capture /></AuthProvider>);
    await waitFor(() => expect(authCtx.loading).toBe(false));

    await act(async () => {
      await authCtx.signUp('a@b.com', 'password', 'user');
    });

    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: 'a@b.com',
      password: 'password',
      options: { data: { username: 'user' } },
    });
  });
});

describe('signIn', () => {
  it('calls supabase.auth.signInWithPassword with correct params', async () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    supabase.auth.signInWithPassword.mockResolvedValue({ data: {}, error: null });

    let authCtx;
    function Capture() {
      authCtx = useAuth();
      return null;
    }
    render(<AuthProvider><Capture /></AuthProvider>);
    await waitFor(() => expect(authCtx.loading).toBe(false));

    await act(async () => {
      await authCtx.signIn('a@b.com', 'password');
    });

    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'a@b.com',
      password: 'password',
    });
  });
});

describe('signOut', () => {
  it('calls supabase.auth.signOut', async () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    supabase.auth.signOut.mockResolvedValue({});

    let authCtx;
    function Capture() {
      authCtx = useAuth();
      return null;
    }
    render(<AuthProvider><Capture /></AuthProvider>);
    await waitFor(() => expect(authCtx.loading).toBe(false));

    await act(async () => { await authCtx.signOut(); });
    expect(supabase.auth.signOut).toHaveBeenCalled();
  });
});

describe('useAuth', () => {
  it('throws when used outside AuthProvider', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Consumer />)).toThrow('useAuth must be used within AuthProvider');
    spy.mockRestore();
  });
});