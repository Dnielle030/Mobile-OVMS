import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Colors, Radius, Spacing } from '../theme/tokens';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, subtitle }) => {
  const { user, signOut } = useAuth();

  const handleLogout = () => {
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
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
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
});
