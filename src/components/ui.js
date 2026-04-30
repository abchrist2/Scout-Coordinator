/**
 * Shared UI primitives — Scout navy blue theme.
 * Inspired by the my.Scouting design language.
 */
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  TextInput,
} from 'react-native';

export const COLORS = {
  // ── Navy blues (primary palette) ──────────────────────────
  navyDark:      '#0A2240',   // header bars, heavy backgrounds
  navy:          '#1B3A6B',   // tile backgrounds, buttons
  navyMid:       '#234B8A',   // hover / pressed tile
  navyLight:     '#E8EEF8',   // tinted backgrounds, chip fills

  // ── Gold accent ──────────────────────────────────────────
  gold:          '#FFB81C',
  goldLight:     '#FFF3CC',

  // ── Semantic aliases (used throughout the app) ────────────
  primary:       '#1B3A6B',
  primaryDark:   '#0A2240',
  primaryLight:  '#E8EEF8',
  accent:        '#FFB81C',

  // ── Status ────────────────────────────────────────────────
  complete:      '#2E7D32',
  incomplete:    '#9E9E9E',
  danger:        '#C62828',
  warning:       '#E65100',

  // ── Neutrals ──────────────────────────────────────────────
  background:    '#EAECEE',   // light gray page background
  surface:       '#FFFFFF',
  border:        '#D0D7E3',
  text:          '#1A1A2E',
  textSecondary: '#5A6070',
  textOnNavy:    '#FFFFFF',
  white:         '#FFFFFF',
};

// ── Button ────────────────────────────────────────────────────
export function Button({ title, onPress, variant = 'primary', disabled, loading, style }) {
  const bg =
    variant === 'primary' ? COLORS.navy    :
    variant === 'danger'  ? COLORS.danger  :
    variant === 'gold'    ? COLORS.gold    :
    variant === 'outline' ? 'transparent'  : COLORS.navy;

  const txtColor =
    variant === 'outline' ? COLORS.navy :
    variant === 'gold'    ? COLORS.navyDark : COLORS.white;

  const border =
    variant === 'outline'
      ? { borderWidth: 1.5, borderColor: COLORS.navy }
      : {};

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        { backgroundColor: bg, opacity: disabled || loading ? 0.55 : 1 },
        border,
        style,
      ]}
      activeOpacity={0.8}
    >
      {loading
        ? <ActivityIndicator color={txtColor} size="small" />
        : <Text style={[styles.buttonText, { color: txtColor }]}>{title}</Text>}
    </TouchableOpacity>
  );
}

// ── NavyTile — icon tile grid (used on dashboards) ───────────
export function NavyTile({ icon, label, onPress, style }) {
  return (
    <TouchableOpacity
      style={[styles.navyTile, style]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={styles.navyTileIcon}>{icon}</Text>
      <Text style={styles.navyTileLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Input ─────────────────────────────────────────────────────
export function Input({ label, error, style, ...props }) {
  return (
    <View style={[styles.inputWrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        style={[styles.input, error ? styles.inputError : null]}
        placeholderTextColor={COLORS.textSecondary}
        {...props}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

// ── Card ──────────────────────────────────────────────────────
export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// ── ScreenHeader — navy header bar ───────────────────────────
export function ScreenHeader({ title, right }) {
  return (
    <View style={styles.screenHeader}>
      <Text style={styles.screenHeaderTitle}>{title}</Text>
      {right ?? null}
    </View>
  );
}

// ── SectionHeading — blue link-style headings ─────────────────
export function SectionHeading({ title }) {
  return <Text style={styles.sectionHeading}>{title}</Text>;
}

// ── Badge ─────────────────────────────────────────────────────
export function Badge({ label, color = COLORS.navy }) {
  return (
    <View style={[styles.badge, { backgroundColor: color + '22', borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

// ── Divider ───────────────────────────────────────────────────
export function Divider() {
  return <View style={styles.divider} />;
}

// ── EmptyState ────────────────────────────────────────────────
export function EmptyState({ icon, title, subtitle }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────
const styles = StyleSheet.create({
  button: {
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 0.3,
  },
  navyTile: {
    backgroundColor: COLORS.navy,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 8,
    flex: 1,
    minHeight: 90,
  },
  navyTileIcon: {
    fontSize: 26,
    marginBottom: 6,
  },
  navyTileLabel: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 16,
  },
  inputWrapper: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.white,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 4,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  screenHeader: {
    backgroundColor: COLORS.navyDark,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screenHeaderTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.navy,
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
