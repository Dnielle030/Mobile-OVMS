import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme/tokens';
import { LoginScreen } from '../screens/LoginScreen';
<<<<<<< HEAD
import { VisitorDashboardScreen } from '../screens/VisitorDashboardScreen';
import { VisitorCheckInScreen } from '../screens/VisitorCheckInScreen';
import { VisitorLogsApprovalsScreen } from '../screens/VisitorLogsApprovalsScreen';
import { AdminOverviewScreen } from '../screens/AdminOverviewScreen';
import { AdminAuditStaffScreen } from '../screens/AdminAuditStaffScreen';
import { BookHubScreen } from '../screens/BookHubScreen';
import { CampusScheduleScreen } from '../screens/CampusScheduleScreen';
import { CampusTasksAttendanceScreen } from '../screens/CampusTasksAttendanceScreen';
=======
import { ReceptionistDashboardScreen } from '../screens/ReceptionistDashboardScreen';
import { VisitorRegistrationScreen } from '../screens/VisitorRegistrationScreen';
import { CurrentVisitorsScreen } from '../screens/CurrentVisitorsScreen';
import { VisitorLogsScreen } from '../screens/VisitorLogsScreen';
import { AdminDashboardScreen } from '../screens/AdminDashboardScreen';
import { ApprovalsScreen } from '../screens/ApprovalsScreen';
import { ActivityLogsScreen } from '../screens/ActivityLogsScreen';
import { StaffManagementScreen } from '../screens/StaffManagementScreen';
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c

const Tab = createBottomTabNavigator();

const ReceptionistTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarIcon: ({ color, size }) => {
<<<<<<< HEAD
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
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  </Tab.Navigator>
);

const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textMuted,
      tabBarIcon: ({ color, size }) => {
<<<<<<< HEAD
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
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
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
<<<<<<< HEAD
      ) : user.role === 'RECEPTIONIST' ? (
        <ReceptionistTabs />
      ) : (
        <StudentTabs />
=======
      ) : (
        <ReceptionistTabs />
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
      )}
    </NavigationContainer>
  );
};
