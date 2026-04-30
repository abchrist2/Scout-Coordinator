export const mockProfile = {
  id: 'user-1',
  username: 'testuser',
  email: 'test@example.com',
  created_at: '2024-01-01T00:00:00.000Z',
};

export const mockSession = {
  user: { id: 'user-1', email: 'test@example.com' },
  access_token: 'mock-token',
};

/**
 * Creates a chainable Supabase query builder mock.
 * Handles both direct await (thenable) and .single()/.maybeSingle() patterns.
 */
export function buildQuery(data = null, error = null) {
  const response = { data, error };
  const chain = {};

  [
    'select', 'insert', 'update', 'delete', 'upsert',
    'eq', 'neq', 'ilike', 'order', 'limit', 'not', 'in', 'returns',
  ].forEach(method => {
    chain[method] = jest.fn().mockReturnValue(chain);
  });

  chain.single = jest.fn().mockResolvedValue(response);
  chain.maybeSingle = jest.fn().mockResolvedValue(response);

  // Make the chain thenable so `await supabase.from(...).select().eq()` works
  chain.then = (onFulfilled, onRejected) =>
    Promise.resolve(response).then(onFulfilled, onRejected);
  chain.catch = onRejected => Promise.resolve(response).catch(onRejected);
  chain.finally = cb => Promise.resolve(response).finally(cb);

  return chain;
}

export const mockNavigate   = jest.fn();
export const mockGoBack     = jest.fn();
export const mockReplace    = jest.fn();
export const mockSetOptions = jest.fn();

export function makeNavigation() {
  return {
    navigate:   mockNavigate,
    goBack:     mockGoBack,
    replace:    mockReplace,
    setOptions: mockSetOptions,
  };
}

/** Default auth context value for authenticated tests */
export function makeAuth(overrides = {}) {
  return {
    profile:      mockProfile,
    session:      mockSession,
    loading:      false,
    profileError: null,
    signIn:       jest.fn(),
    signUp:       jest.fn(),
    signOut:      jest.fn(),
    ...overrides,
  };
}