import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Platform, Alert, Switch,
} from 'react-native';
import MapView, { Marker, UrlTile, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { COLORS } from '../../components/ui';

const REFRESH_INTERVAL_MS = 30_000; // 30 seconds
const BROADCAST_INTERVAL_MS = 15_000; // 15 seconds

export default function MapTab({ projectId, isLeader }) {
  const { profile } = useAuth();
  const mapRef = useRef(null);

  const [locations, setLocations]       = useState([]);
  const [broadcasting, setBroadcasting] = useState(false);
  const [locationPerm, setLocationPerm] = useState(null);
  const [myGroup, setMyGroup]           = useState(null);

  const broadcastInterval = useRef(null);
  const refreshInterval   = useRef(null);

  // ── Load group leader locations from DB ────────────────────
  const loadLocations = useCallback(async () => {
    const { data } = await supabase
      .from('group_locations')
      .select(`
        *,
        profile:profiles(username),
        group:groups!inner(id, name, leader_id, project_id)
      `)
      .eq('project_id', projectId);
    setLocations(data ?? []);
  }, [projectId]);

  // ── Find the current user's group (if they're a leader) ────
  async function loadMyGroup() {
    const { data } = await supabase
      .from('groups')
      .select('id, name')
      .eq('project_id', projectId)
      .eq('leader_id', profile.id)
      .maybeSingle();
    setMyGroup(data);
  }

  useEffect(() => {
    loadLocations();
    loadMyGroup();
    checkPermission();

    // Start periodic refresh
    refreshInterval.current = setInterval(loadLocations, REFRESH_INTERVAL_MS);
    return () => {
      clearInterval(refreshInterval.current);
      clearInterval(broadcastInterval.current);
    };
  }, [projectId]);

  async function checkPermission() {
    const { status } = await Location.getForegroundPermissionsAsync();
    setLocationPerm(status);
  }

  async function requestPermissionAndStart() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    setLocationPerm(status);
    if (status === 'granted') startBroadcasting();
    else Alert.alert('Permission Required', 'Location permission is needed to share your position.');
  }

  // ── Toggle broadcasting ────────────────────────────────────
  function toggleBroadcast(value) {
    if (value) {
      if (locationPerm !== 'granted') {
        requestPermissionAndStart();
      } else {
        startBroadcasting();
      }
    } else {
      stopBroadcasting();
    }
  }

  async function startBroadcasting() {
    setBroadcasting(true);
    await pushLocation(); // immediate first push
    broadcastInterval.current = setInterval(pushLocation, BROADCAST_INTERVAL_MS);
  }

  function stopBroadcasting() {
    setBroadcasting(false);
    clearInterval(broadcastInterval.current);
  }

  async function pushLocation() {
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await supabase.from('group_locations').upsert(
        {
          project_id: projectId,
          user_id:    profile.id,
          lat:        loc.coords.latitude,
          lng:        loc.coords.longitude,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'project_id,user_id' }
      );
    } catch (e) {
      console.warn('Location push failed:', e.message);
    }
  }

  // ── Initial region (centre on all pins, or default) ────────
  const initialRegion = locations.length > 0
    ? {
        latitude:       locations[0].lat,
        longitude:      locations[0].lng,
        latitudeDelta:  0.05,
        longitudeDelta: 0.05,
      }
    : {
        latitude:       51.505,   // default: London
        longitude:      -0.09,
        latitudeDelta:  0.1,
        longitudeDelta: 0.1,
      };

  // ── Format "last seen" timestamp ──────────────────────────
  function lastSeen(updatedAt) {
    if (!updatedAt) return '';
    const diff = Math.round((Date.now() - new Date(updatedAt)) / 1000);
    if (diff < 60)   return `${diff}s ago`;
    if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
    return `${Math.round(diff / 3600)}h ago`;
  }

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation={broadcasting}
      >
        {/* CartoDB Voyager tiles (OSM-based, free with attribution) */}
        <UrlTile
          urlTemplate="https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png"
          maximumZ={19}
          flipY={false}
        />

        {/* Group leader pins */}
        {locations.map(loc => (
          <Marker
            key={loc.id}
            coordinate={{ latitude: loc.lat, longitude: loc.lng }}
            pinColor={loc.user_id === profile.id ? COLORS.primary : COLORS.accent}
          >
            <Callout>
              <View style={styles.callout}>
                <Text style={styles.calloutName}>
                  {loc.group?.name ?? 'Unknown Group'}
                </Text>
                <Text style={styles.calloutSub}>
                  Leader: @{loc.profile?.username ?? '?'}
                </Text>
                <Text style={styles.calloutTime}>
                  {lastSeen(loc.updated_at)}
                </Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      {/* Broadcast panel — only for group leaders */}
      {myGroup && (
        <View style={styles.broadcastPanel}>
          <View style={{ flex: 1 }}>
            <Text style={styles.broadcastTitle}>
              📡 Share Location
            </Text>
            <Text style={styles.broadcastSubtitle}>
              {broadcasting
                ? `Broadcasting as ${myGroup.name}`
                : 'Off — tap to share your group\'s position'}
            </Text>
          </View>
          <Switch
            value={broadcasting}
            onValueChange={toggleBroadcast}
            trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
            thumbColor={broadcasting ? COLORS.primary : COLORS.textSecondary}
          />
        </View>
      )}

      {/* Attribution */}
      <Text style={styles.attribution}>© CartoDB © OpenStreetMap contributors</Text>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
          <Text style={styles.legendText}>My group</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: COLORS.accent }]} />
          <Text style={styles.legendText}>Other groups</Text>
        </View>
        <Text style={styles.refreshNote}>Refreshes every 30s</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map:       { flex: 1 },
  broadcastPanel: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  broadcastTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  broadcastSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  legend: {
    position: 'absolute',
    bottom: 16,
    left: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot:        { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 11, color: COLORS.textSecondary },
  refreshNote: { fontSize: 10, color: COLORS.textSecondary, fontStyle: 'italic' },
  attribution: {
    position: 'absolute',
    bottom: 4,
    right: 8,
    fontSize: 9,
    color: '#555',
  },
  callout: { padding: 4, minWidth: 120 },
  calloutName: { fontWeight: '700', fontSize: 14, color: COLORS.text },
  calloutSub:  { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  calloutTime: { fontSize: 11, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 2 },
});
