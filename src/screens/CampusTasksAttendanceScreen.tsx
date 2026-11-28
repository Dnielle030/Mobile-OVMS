import React, { useCallback, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { hubService } from '../services/hubService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import {
  AttendanceRecord,
  PublicUser,
  ScheduleNotification,
  TaskAssignment,
  TaskStatus,
} from '../types';

export const CampusTasksAttendanceScreen: React.FC = () => {
  const { user, can } = useAuth();
  const [tab, setTab] = useState<'TASKS' | 'TIME' | 'ALERTS'>('TASKS');
  const [tasks, setTasks] = useState<TaskAssignment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [notifications, setNotifications] = useState<ScheduleNotification[]>([]);
  const [students, setStudents] = useState<PublicUser[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [selectedStuId, setSelectedStuId] = useState('');
  const [priority, setPriority] = useState<TaskAssignment['priority']>('HIGH');

  const loadData = useCallback(async () => {
    if (!user) return;
    const data = await hubService.getCampusData(user);
    setTasks(data.tasks);
    setAttendance(data.attendance);
    setNotifications(data.notifications);
    setStudents(data.students);
    if (!selectedStuId && data.students.length > 0) {
      setSelectedStuId(data.students[0].id);
    }
  }, [user, selectedStuId]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  if (!user) return null;

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const cycleTask = async (t: TaskAssignment) => {
    const next: TaskStatus =
      t.status === 'PENDING' ? 'IN_PROGRESS' : t.status === 'IN_PROGRESS' ? 'COMPLETED' : 'PENDING';
    await hubService.updateTaskStatus(user, t.id, next);
    await loadData();
  };

  const handleAssign = async () => {
    try {
      await hubService.assignTask(user, {
        title: taskTitle,
        description: taskDesc,
        assignedToUserId: selectedStuId,
        dueDate: '',
        priority,
      });
      setTaskTitle('');
      setTaskDesc('');
      Alert.alert('Task Assigned', 'Student notified.');
      await loadData();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Tasks, Time & Alerts" subtitle="BSIT 3-6 Academic Tracking" />

      <View style={styles.segRow}>
        {(['TASKS', 'TIME', 'ALERTS'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.segBtn, tab === t && styles.segActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.segTxt, tab === t && styles.segTxtActive]}>
              {t === 'TASKS' ? `Tasks (${tasks.length})` : t === 'TIME' ? `Time (${attendance.length})` : `Alerts (${notifications.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {tab === 'TASKS' ? (
          <>
            {can('campus:manage_tasks') ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Assign Task to Student</Text>
                <TextInput style={styles.input} value={taskTitle} onChangeText={setTaskTitle} placeholder="Task Title" />
                <TextInput style={styles.input} value={taskDesc} onChangeText={setTaskDesc} placeholder="Instructions" />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                  {students.map((s) => (
                    <TouchableOpacity
                      key={s.id}
                      style={[styles.chip, selectedStuId === s.id && styles.chipActive]}
                      onPress={() => setSelectedStuId(s.id)}
                    >
                      <Text style={[styles.chipTxt, selectedStuId === s.id && styles.chipTxtActive]}>
                        {s.fullName}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <View style={styles.chipRow}>
                  {(['LOW', 'MEDIUM', 'HIGH'] as const).map((p) => (
                    <TouchableOpacity
                      key={p}
                      style={[styles.chip, priority === p && styles.chipActive]}
                      onPress={() => setPriority(p)}
                    >
                      <Text style={[styles.chipTxt, priority === p && styles.chipTxtActive]}>{p}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity style={styles.assignBtn} onPress={handleAssign}>
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Assign & Notify</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {tasks.map((t) => (
              <View key={t.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.title}>{t.title}</Text>
                  <StatusBadge status={t.status} />
                </View>
                <Text style={styles.meta}>{t.description}</Text>
                <Text style={styles.meta}>
                  Student: {t.assignedToName} • Priority: {t.priority} • Due {t.dueDate}
                </Text>
                <TouchableOpacity style={styles.updateBtn} onPress={() => void cycleTask(t)}>
                  <Text style={styles.updateTxt}>Tap to Cycle Status</Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        ) : tab === 'TIME' ? (
          attendance.map((a) => (
            <View key={a.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>{a.courseCode} — {a.studentName}</Text>
                <Text style={styles.attPill}>{a.status}</Text>
              </View>
              <Text style={styles.meta}>{a.courseTitle}</Text>
              <Text style={styles.meta}>
                {a.date} • In: {a.timeIn} • Out: {a.timeOut ?? 'On-site'}
              </Text>
              {can('campus:attendance_self') && !a.timeOut ? (
                <TouchableOpacity
                  style={styles.outBtn}
                  onPress={async () => {
                    await hubService.recordStudentTimeOut(user, a.id);
                    await loadData();
                  }}
                >
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Record Time Out</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ))
        ) : (
          <>
            <TouchableOpacity
              style={styles.markBtn}
              onPress={() => void hubService.markNotificationsRead(user).then(loadData)}
            >
              <Text style={styles.updateTxt}>Mark All Notifications Read</Text>
            </TouchableOpacity>
            {notifications.map((n) => {
              const read = n.isReadByIds.includes(user.id);
              return (
                <View key={n.id} style={[styles.card, !read && { borderLeftWidth: 4, borderLeftColor: Colors.primary }]}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.catTxt}>{n.category}</Text>
                    <Text style={styles.meta}>{n.createdAt}</Text>
                  </View>
                  <Text style={styles.title}>{n.title}</Text>
                  <Text style={styles.meta}>{n.body}</Text>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  segRow: { flexDirection: 'row', margin: Spacing.lg, marginBottom: Spacing.sm, backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: 4, borderWidth: 1, borderColor: Colors.border },
  segBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  segActive: { backgroundColor: Colors.primary },
  segTxt: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  segTxtActive: { color: '#fff' },
  content: { padding: Spacing.lg, paddingTop: Spacing.xs, paddingBottom: Spacing.xxl },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: 8, marginTop: Spacing.sm, backgroundColor: Colors.surfaceMuted },
  chipRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full, backgroundColor: Colors.neutralSoft, marginRight: 6 },
  chipActive: { backgroundColor: Colors.primary },
  chipTxt: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  chipTxtActive: { color: '#fff' },
  assignBtn: { marginTop: Spacing.md, backgroundColor: Colors.primary, paddingVertical: 10, borderRadius: Radius.sm, alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, flex: 1, paddingRight: 8 },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  updateBtn: { marginTop: Spacing.sm, backgroundColor: Colors.primarySoft, paddingVertical: 8, borderRadius: Radius.sm, alignItems: 'center' },
  updateTxt: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  attPill: { fontSize: 10, fontWeight: '800', color: Colors.success, backgroundColor: Colors.successSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.sm },
  outBtn: { marginTop: Spacing.sm, backgroundColor: Colors.danger, paddingVertical: 8, borderRadius: Radius.sm, alignItems: 'center' },
  markBtn: { backgroundColor: Colors.primarySoft, paddingVertical: 9, borderRadius: Radius.sm, alignItems: 'center', marginBottom: Spacing.sm },
  catTxt: { fontSize: 10, fontWeight: '800', color: Colors.primary },
});
