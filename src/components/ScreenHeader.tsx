import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Colors, Radius, Spacing } from '../theme/tokens';

<<<<<<< HEAD
export const ScreenHeader: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => {
  const { user, signOut } = useAuth();

  const handleSignOut = () => {
=======
interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, subtitle }) => {
  const { user, signOut } = useAuth();

  const handleLogout = () => {
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    Alert.alert('Sign Out', 'End your current secure session?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
<<<<<<< HEAD
      {user ? (
        <View style={styles.right}>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>{user.role}</Text>
          </View>
          <TouchableOpacity onPress={handleSignOut} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={19} color={Colors.danger} />
=======

      {user ? (
        <View style={styles.right}>
          <View
            style={[
              styles.rolePill,
              user.role === 'ADMIN' ? styles.adminPill : styles.staffPill,
            ]}
          >
            <Text
              style={[
                styles.roleText,
                user.role === 'ADMIN' ? styles.adminText : styles.staffText,
              ]}
            >
              {user.role === 'ADMIN' ? 'ADMIN' : 'STAFF'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleLogout}
            style={styles.logoutBtn}
            accessibilityLabel="Sign out"
          >
            <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
<<<<<<< HEAD
    paddingVertical: Spacing.md,
=======
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
<<<<<<< HEAD
  left: { flex: 1, paddingRight: Spacing.sm },
  title: { fontSize: 19, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  right: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rolePill: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  roleText: { fontSize: 10, fontWeight: '800', color: Colors.primary },
  logoutBtn: { padding: 6, borderRadius: Radius.sm, backgroundColor: Colors.dangerSoft },
=======
  left: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  rolePill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  adminPill: {
    backgroundColor: Colors.primarySoft,
  },
  staffPill: {
    backgroundColor: Colors.accentSoft,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  adminText: {
    color: Colors.primary,
  },
  staffText: {
    color: Colors.accent,
  },
  logoutBtn: {
    padding: 6,
    borderRadius: Radius.sm,
    backgroundColor: Colors.dangerSoft,
  },
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
});
