import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme/tokens';
import { LoginScreen } from '../screens/LoginScreen';
import { ReceptionistDashboardScreen } from '../screens/ReceptionistDashboardScreen';
import { VisitorRegistrationScreen } from '../screens/VisitorRegistrationScreen';
import { CurrentVisitorsScreen } from '../screens/CurrentVisitorsScreen';
import { VisitorLogsScreen } from '../screens/VisitorLogsScreen';
import { AdminDashboardScreen } from '../screens/AdminDashboardScreen';
import { ApprovalsScreen } from '../screens/ApprovalsScreen';
import { ActivityLogsScreen } from '../screens/ActivityLogsScreen';
import { StaffManagementScreen } from '../screens/StaffManagementScreen';

const Tab = createBottomTabNavigator();

const ReceptionistTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarIcon: ({ color, size }) => {
        const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
          Dashboard: 'grid-outline',
          Register: 'qr-code-outline',
          Current: 'people-outline',
          Logs: 'search-outline',
          Approvals: 'checkmark-done-outline',
        };
        return <Ionicons name={iconMap[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Dashboard" component={ReceptionistDashboardScreen} />
    <Tab.Screen
      name="Register"
      component={VisitorRegistrationScreen}
      options={{ title: 'Check-In / QR' }}
    />
    <Tab.Screen name="Current" component={CurrentVisitorsScreen} />
    <Tab.Screen name="Logs" component={VisitorLogsScreen} />
    <Tab.Screen name="Approvals" component={ApprovalsScreen} />
  </Tab.Navigator>
);

const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarIcon: ({ color, size }) => {
        const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
          AdminHome: 'stats-chart-outline',
          Logs: 'search-outline',
          Approvals: 'checkmark-done-outline',
          Activity: 'shield-checkmark-outline',
          Manage: 'settings-outline',
        };
        return <Ionicons name={iconMap[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen
      name="AdminHome"
      component={AdminDashboardScreen}
      options={{ title: 'Reports' }}
    />
    <Tab.Screen name="Logs" component={VisitorLogsScreen} />
    <Tab.Screen name="Approvals" component={ApprovalsScreen} />
    <Tab.Screen
      name="Activity"
      component={ActivityLogsScreen}
      options={{ title: 'Audit Logs' }}
    />
    <Tab.Screen
      name="Manage"
      component={StaffManagementScreen}
      options={{ title: 'Staff & Archive' }}
    />
  </Tab.Navigator>
);

export const AppNavigator: React.FC = () => {
  const { user, isLoading } = useAuth();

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
        <LoginScreen />
      ) : user.role === 'ADMIN' ? (
        <AdminTabs />
      ) : (
        <ReceptionistTabs />
      )}
    </NavigationContainer>
  );
};
