import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme/tokens';
import { LoginScreen } from '../screens/LoginScreen';
import { VisitorDashboardScreen } from '../screens/VisitorDashboardScreen';
import { VisitorCheckInScreen } from '../screens/VisitorCheckInScreen';
import { VisitorLogsApprovalsScreen } from '../screens/VisitorLogsApprovalsScreen';
import { AdminOverviewScreen } from '../screens/AdminOverviewScreen';
import { AdminAuditStaffScreen } from '../screens/AdminAuditStaffScreen';
import { BookHubScreen } from '../screens/BookHubScreen';
import { CampusScheduleScreen } from '../screens/CampusScheduleScreen';
import { CampusTasksAttendanceScreen } from '../screens/CampusTasksAttendanceScreen';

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
          Books: 'book-outline',
        };
        return <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="FrontDesk" component={VisitorDashboardScreen} options={{ title: 'Visitors' }} />
    <Tab.Screen name="CheckInQR" component={VisitorCheckInScreen} options={{ title: 'Check-In/QR' }} />
    <Tab.Screen name="Logs" component={VisitorLogsApprovalsScreen} options={{ title: 'Logs & Leave' }} />
    <Tab.Screen name="Books" component={BookHubScreen} options={{ title: 'Book Hub' }} />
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
          Campus: 'calendar-outline',
          Audit: 'shield-checkmark-outline',
          Books: 'book-outline',
        };
        return <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="AdminHub" component={AdminOverviewScreen} options={{ title: 'Reports' }} />
    <Tab.Screen name="Visitors" component={VisitorLogsApprovalsScreen} options={{ title: 'Visitors' }} />
    <Tab.Screen name="Campus" component={CampusTasksAttendanceScreen} options={{ title: 'Tasks & Time' }} />
    <Tab.Screen name="Audit" component={AdminAuditStaffScreen} options={{ title: 'Audit & Staff' }} />
    <Tab.Screen name="Books" component={BookHubScreen} options={{ title: 'Book Hub' }} />
  </Tab.Navigator>
);

const StudentTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.accent,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarIcon: ({ color, size }) => {
        const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
          Schedule: 'calendar-outline',
          TasksTime: 'checkbox-outline',
          Books: 'book-outline',
        };
        return <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Schedule" component={CampusScheduleScreen} options={{ title: 'BSIT 3-6' }} />
    <Tab.Screen name="TasksTime" component={CampusTasksAttendanceScreen} options={{ title: 'Tasks & Time' }} />
    <Tab.Screen name="Books" component={BookHubScreen} options={{ title: 'Book Hub' }} />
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
      ) : user.role === 'RECEPTIONIST' ? (
        <ReceptionistTabs />
      ) : (
        <StudentTabs />
      )}
    </NavigationContainer>
  );
};
