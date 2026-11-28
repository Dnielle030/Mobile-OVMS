import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../context/AuthContext';
import { hubService } from '../services/hubService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { ScheduleItem, WeekDay } from '../types';

const DAYS: Array<WeekDay | 'ALL'> = ['ALL', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CampusScheduleScreen: React.FC = () => {
  const { user, can } = useAuth();
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [selectedDay, setSelectedDay] = useState<WeekDay | 'ALL'>('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [day, setDay] = useState<WeekDay>('Fri');
  const [startTime, setStartTime] = useState('9:00 AM');
  const [endTime, setEndTime] = useState('11:00 AM');
  const [room, setRoom] = useState('ITC 402');
  const [instructor, setInstructor] = useState('');

  const loadSchedule = useCallback(async () => {
    if (!user) return;
    const data = await hubService.getCampusData(user);
    setSchedules(data.schedules);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void loadSchedule();
    }, [loadSchedule])
  );

  if (!user) return null;

  const filtered = schedules.filter((s) => selectedDay === 'ALL' || s.day === selectedDay);

  const handleAdd = async () => {
    try {
      await hubService.addScheduleSlot(user, {
        courseCode,
        courseTitle,
        sessionType: 'LEC',
        day,
        startTime,
        endTime,
        room,
        instructor,
        department: 'DIT',
      });
      setShowAdd(false);
      setCourseCode('');
      setCourseTitle('');
      await loadSchedule();
      Alert.alert('Published', 'Schedule added and students notified.');
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="BSIT 3-6 Schedule" subtitle="Mon–Sat Timetable & Reminders" />

      <View style={styles.dayBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {DAYS.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.dayChip, selectedDay === d && styles.dayActive]}
              onPress={() => setSelectedDay(d)}
            >
              <Text style={[styles.dayTxt, selectedDay === d && styles.dayTxtActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {can('campus:manage_schedule') ? (
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(true)}>
            <Ionicons name="add-circle-outline" size={18} color="#fff" />
            <Text style={styles.addBtnTxt}>Add Schedule Slot</Text>
          </TouchableOpacity>
        ) : null}

        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTxt}>No classes scheduled on {selectedDay}.</Text>
          </View>
        ) : (
          filtered.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.topRow}>
                <Text style={styles.codePill}>
                  {item.courseCode} ({item.sessionType})
                </Text>
                <Text style={styles.timeTxt}>
                  {item.day} • {item.startTime} – {item.endTime}
                </Text>
              </View>
              <Text style={styles.title}>{item.courseTitle}</Text>
              <Text style={styles.meta}>
                Room: {item.room} • Instructor: {item.instructor} • {item.section}
              </Text>

              <View style={styles.actions}>
                {can('campus:attendance_self') ? (
                  <TouchableOpacity
                    style={styles.inBtn}
                    onPress={async () => {
                      await hubService.recordStudentTimeIn(user, item);
                      Alert.alert('Time-In Recorded', `Checked into ${item.courseCode}.`);
                    }}
                  >
                    <Text style={styles.inTxt}>Time In</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={styles.remBtn}
                  onPress={async () => {
                    await hubService.sendScheduleReminder(user, item);
                    Alert.alert('Reminder Set', `Schedule notification created for ${item.courseCode}.`);
                  }}
                >
                  <Ionicons name="notifications-outline" size={14} color={Colors.primary} />
                  <Text style={styles.remTxt}>Remind Me</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Add Schedule Slot (BSIT 3-6)</Text>
            <TextInput style={styles.input} value={courseCode} onChangeText={setCourseCode} placeholder="Course Code (e.g., ITEC 95)" />
            <TextInput style={styles.input} value={courseTitle} onChangeText={setCourseTitle} placeholder="Course Title" />
            <TextInput style={styles.input} value={room} onChangeText={setRoom} placeholder="Room / Async" />
            <TextInput style={styles.input} value={instructor} onChangeText={setInstructor} placeholder="Instructor" />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput style={[styles.input, { flex: 1 }]} value={startTime} onChangeText={setStartTime} placeholder="Start" />
              <TextInput style={[styles.input, { flex: 1 }]} value={endTime} onChangeText={setEndTime} placeholder="End" />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
              {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as WeekDay[]).map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.dayChip, day === d && styles.dayActive]}
                  onPress={() => setDay(d)}
                >
                  <Text style={[styles.dayTxt, day === d && styles.dayTxtActive]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.actions}>
              <TouchableOpacity style={styles.remBtn} onPress={() => setShowAdd(false)}>
                <Text style={styles.remTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.inBtn} onPress={handleAdd}>
                <Text style={styles.inTxt}>Publish</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  dayBar: { backgroundColor: Colors.surface, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  dayChip: { paddingHorizontal: 13, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.neutralSoft, marginRight: 6 },
  dayActive: { backgroundColor: Colors.accent },
  dayTxt: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  dayTxtActive: { color: '#fff' },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: Colors.primary, paddingVertical: 11, borderRadius: Radius.sm, marginBottom: Spacing.md },
  addBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  codePill: { fontSize: 11, fontWeight: '800', color: Colors.accent, backgroundColor: Colors.accentSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.sm },
  timeTxt: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  title: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginTop: 6 },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  inBtn: { flex: 1, backgroundColor: Colors.accent, paddingVertical: 9, borderRadius: Radius.sm, alignItems: 'center' },
  inTxt: { color: '#fff', fontWeight: '700', fontSize: 12 },
  remBtn: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, backgroundColor: Colors.primarySoft, paddingVertical: 9, borderRadius: Radius.sm },
  remTxt: { color: Colors.primary, fontWeight: '700', fontSize: 12 },
  emptyBox: { padding: Spacing.xl, alignItems: 'center' },
  emptyTxt: { color: Colors.textSecondary, fontSize: 13 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: Spacing.lg },
  modalSheet: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg },
  modalTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.sm },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: 8, marginTop: Spacing.sm, backgroundColor: Colors.surfaceMuted },
});
