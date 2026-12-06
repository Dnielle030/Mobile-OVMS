import React, { useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { LoginScreen } from '../screens/LoginScreen';
import { VisitorSelfRegisterScreen } from '../screens/VisitorSelfRegisterScreen';
import { VisitorDashboardScreen } from '../screens/VisitorDashboardScreen';
import { VisitorCheckInScreen } from '../screens/VisitorCheckInScreen';
import { VisitorLogsApprovalsScreen } from '../screens/VisitorLogsApprovalsScreen';
import { AdminOverviewScreen } from '../screens/AdminOverviewScreen';
import { AdminAuditStaffScreen } from '../screens/AdminAuditStaffScreen';

const Tab = createBottomTabNavigator();

const ReceptionistTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarIcon: ({ color, size }) => {
        const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
          FrontDesk: 'grid-outline',
          CheckInQR: 'qr-code-outline',
          Logs: 'search-outline',
        };
        return <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="FrontDesk" component={VisitorDashboardScreen} options={{ title: 'Visitors' }} />
    <Tab.Screen name="CheckInQR" component={VisitorCheckInScreen} options={{ title: 'Check-In/QR' }} />
    <Tab.Screen name="Logs" component={VisitorLogsApprovalsScreen} options={{ title: 'Logs & Leave' }} />
  </Tab.Navigator>
);

const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarIcon: ({ color, size }) => {
        const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
          AdminHub: 'stats-chart-outline',
          Visitors: 'people-outline',
          CheckInQR: 'qr-code-outline',
          Audit: 'shield-checkmark-outline',
        };
        return <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="AdminHub" component={AdminOverviewScreen} options={{ title: 'Reports' }} />
    <Tab.Screen name="Visitors" component={VisitorLogsApprovalsScreen} options={{ title: 'Visitors' }} />
    <Tab.Screen name="CheckInQR" component={VisitorCheckInScreen} options={{ title: 'QR Scanner' }} />
    <Tab.Screen name="Audit" component={AdminAuditStaffScreen} options={{ title: 'Audit & Staff' }} />
  </Tab.Navigator>
);

/** Safety net: an old session with a removed role (e.g. STUDENT) just gets signed out. */
const UnsupportedRole: React.FC = () => {
  const { signOut } = useAuth();
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: Spacing.xl,
        backgroundColor: Colors.background,
      }}
    >
      <Text style={{ fontSize: 14, color: Colors.textSecondary, textAlign: 'center' }}>
        This account type is no longer supported. Visitors don't need an account.
      </Text>
      <TouchableOpacity
        onPress={() => void signOut()}
        style={{
          marginTop: Spacing.lg,
          backgroundColor: Colors.primary,
          paddingVertical: 12,
          paddingHorizontal: Spacing.xl,
          borderRadius: Radius.sm,
        }}
      >
        <Text style={{ color: '#fff', fontWeight: '700' }}>Back to Sign In</Text>
      </TouchableOpacity>
    </View>
  );
};

export const AppNavigator: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [showVisitorForm, setShowVisitorForm] = useState(false);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user ? (
        showVisitorForm ? (
          <VisitorSelfRegisterScreen onBack={() => setShowVisitorForm(false)} />
        ) : (
          <LoginScreen onVisitorRegister={() => setShowVisitorForm(true)} />
        )
      ) : user.role === 'ADMIN' ? (
        <AdminTabs />
      ) : user.role === 'RECEPTIONIST' ? (
        <ReceptionistTabs />
      ) : (
        <UnsupportedRole />
      )}
    </NavigationContainer>
  );
};