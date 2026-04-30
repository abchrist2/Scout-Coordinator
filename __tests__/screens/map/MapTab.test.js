import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';

jest.mock('react-native-maps');
jest.mock('expo-location');
jest.mock('../../../src/lib/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

import * as Location from 'expo-location';
import { useAuth } from '../../../src/lib/AuthContext';
import { supabase } from '../../../src/lib/supabase';
import MapTab from '../../../src/screens/map/MapTab';
import { buildQuery, makeAuth } from '../../helpers';

const locations = [
  {
    id: 'loc-1',
    project_id: 'p-1',
    user_id: 'user-1',
    lat: 51.505, lng: -0.09,
    updated_at: new Date().toISOString(),
    profile: { username: 'testuser' },
    group: { id: 'g-1', name: 'Alpha Team', leader_id: 'user-1', project_id: 'p-1' },
  },
];

const myGroup = { id: 'g-1', name: 'Alpha Team' };

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue(makeAuth());
  Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.getCurrentPositionAsync.mockResolvedValue({
    coords: { latitude: 51.505, longitude: -0.09 },
  });
});

it('renders the map component', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup));

  const { getByTestId } = render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() => expect(getByTestId('map-view')).toBeTruthy());
});

it('loads group locations on mount', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup));

  render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() =>
    expect(supabase.from).toHaveBeenCalledWith('group_locations')
  );
});

it('renders markers for each location', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup));

  const { getAllByTestId } = render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() => expect(getAllByTestId('map-marker').length).toBeGreaterThan(0));
});

it('shows broadcast panel for group leaders', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup));

  const { getByText } = render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() => expect(getByText('📡 Share Location')).toBeTruthy());
});

it('hides broadcast panel when user is not a group leader', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(null));  // no group for this user

  const { queryByText } = render(<MapTab projectId="p-1" isLeader={false} />);
  await waitFor(() => expect(queryByText('📡 Share Location')).toBeNull());
});

it('shows Off state initially', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup));

  const { getByText } = render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() =>
    expect(getByText(/Off — tap to share/)).toBeTruthy()
  );
});

it('requests permission and starts broadcasting when switch is toggled', async () => {
  Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' });
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup))
    .mockReturnValue(buildQuery(null));  // upsert location

  const { getByRole, getByText } = render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() => expect(getByText('📡 Share Location')).toBeTruthy());

  const switchEl = getByRole('switch');
  await act(async () => { fireEvent(switchEl, 'valueChange', true); });

  await waitFor(() =>
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled()
  );
});

it('shows broadcasting status text when broadcast is active', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup))
    .mockReturnValue(buildQuery(null));

  const { getByRole, getByText } = render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() => expect(getByText('📡 Share Location')).toBeTruthy());

  const switchEl = getByRole('switch');
  await act(async () => { fireEvent(switchEl, 'valueChange', true); });

  await waitFor(() => expect(getByText(/Broadcasting as Alpha Team/)).toBeTruthy());
});

it('renders attribution text', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery([]))
    .mockReturnValueOnce(buildQuery(null));

  const { getByText } = render(<MapTab projectId="p-1" isLeader={false} />);
  await waitFor(() => expect(getByText(/CartoDB.*OpenStreetMap/)).toBeTruthy());
});

it('cleans up intervals on unmount without throwing', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup));

  const { unmount } = render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() => {});
  expect(() => unmount()).not.toThrow();
});

it('stops broadcasting when switch is toggled off', async () => {
  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup))
    .mockReturnValue(buildQuery(null));  // pushLocation upsert

  const { getByRole, getByText } = render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() => expect(getByText('📡 Share Location')).toBeTruthy());

  const switchEl = getByRole('switch');
  await act(async () => { fireEvent(switchEl, 'valueChange', true); });
  // Wait until pushLocation has resolved (3rd supabase.from call) so setInterval
  // is already registered before we stop — ensures clearInterval has a valid handle.
  await waitFor(() => expect(supabase.from).toHaveBeenCalledTimes(3));
  await waitFor(() => expect(getByText(/Broadcasting as Alpha Team/)).toBeTruthy());

  await act(async () => { fireEvent(switchEl, 'valueChange', false); });
  await waitFor(() => expect(getByText(/Off — tap to share/)).toBeTruthy());
});

it('shows permission alert when location access is denied', async () => {
  jest.spyOn(Alert, 'alert');
  Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' });
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' });

  supabase.from
    .mockReturnValueOnce(buildQuery(locations))
    .mockReturnValueOnce(buildQuery(myGroup));

  const { getByRole, getByText } = render(<MapTab projectId="p-1" isLeader={true} />);
  await waitFor(() => expect(getByText('📡 Share Location')).toBeTruthy());

  const switchEl = getByRole('switch');
  await act(async () => { fireEvent(switchEl, 'valueChange', true); });

  await waitFor(() =>
    expect(Alert.alert).toHaveBeenCalledWith('Permission Required', expect.any(String))
  );
});

it('shows minutes ago for markers updated recently', async () => {
  const twoMinsAgo = new Date(Date.now() - 121 * 1000).toISOString();
  const recentLocations = [{ ...locations[0], updated_at: twoMinsAgo }];

  supabase.from
    .mockReturnValueOnce(buildQuery(recentLocations))
    .mockReturnValueOnce(buildQuery(null));

  const { getByText } = render(<MapTab projectId="p-1" isLeader={false} />);
  await waitFor(() => expect(getByText('2m ago')).toBeTruthy());
});

it('shows hours ago for markers updated long ago', async () => {
  const twoHoursAgo = new Date(Date.now() - 7201 * 1000).toISOString();
  const oldLocations = [{ ...locations[0], updated_at: twoHoursAgo }];

  supabase.from
    .mockReturnValueOnce(buildQuery(oldLocations))
    .mockReturnValueOnce(buildQuery(null));

  const { getByText } = render(<MapTab projectId="p-1" isLeader={false} />);
  await waitFor(() => expect(getByText('2h ago')).toBeTruthy());
});
