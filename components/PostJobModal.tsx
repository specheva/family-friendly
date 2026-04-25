import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, BorderRadius } from '@/constants/Colors';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useJobs } from '@/context/JobsContext';
import { useRoster } from '@/context/RosterContext';
import { useNeighbors } from '@/context/NeighborsContext';
import { useFeed } from '@/context/FeedContext';

interface PostJobModalProps {
  visible: boolean;
  onClose: () => void;
}

const KID_OPTIONS = [1, 2, 3, 4, 5];

export function PostJobModal({ visible, onClose }: PostJobModalProps) {
  const { postJob } = useJobs();
  const { sitters } = useRoster();
  const { neighbors } = useNeighbors();
  const { addEvent } = useFeed();

  const now = new Date();
  const [date, setDate] = useState(now);
  const [startTime, setStartTime] = useState(
    new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0)
  );
  const [endTime, setEndTime] = useState(
    new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 4, 0)
  );
  const [numKids, setNumKids] = useState(1);
  const [rate, setRate] = useState('');
  const [notes, setNotes] = useState('');
  const [shareWithNeighbors, setShareWithNeighbors] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState('');

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const resetForm = () => {
    const n = new Date();
    setDate(n);
    setStartTime(new Date(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours() + 1, 0));
    setEndTime(new Date(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours() + 4, 0));
    setNumKids(1);
    setRate('');
    setNotes('');
    setShareWithNeighbors(true);
    setError('');
    setShowDatePicker(false);
    setShowStartPicker(false);
    setShowEndPicker(false);
  };

  const formatDate = (d: Date) =>
    d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const formatTime = (d: Date) => {
    const h = d.getHours();
    const m = d.getMinutes();
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`;
  };

  const handlePost = async () => {
    if (sitters.length === 0) {
      setError('Add sitters to your roster first before posting a job.');
      return;
    }

    // Combine date with times
    const start = new Date(date);
    start.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const end = new Date(date);
    end.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    // Handle overnight (end before start means next day)
    if (end <= start) {
      end.setDate(end.getDate() + 1);
    }

    setError('');
    setIsPosting(true);
    try {
      await postJob({
        date: date.toISOString(),
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        numKids,
        rate: rate.trim(),
        notes: notes.trim(),
      });
      // Post to community feed
      const totalReach = sitters.length + (shareWithNeighbors ? neighbors.length * 3 : 0);
      await addEvent({
        type: 'job_posted',
        actorName: 'You',
        actorPhone: '',
        detail: shareWithNeighbors
          ? `Looking for a sitter — shared with roster + ${neighbors.length} neighbor${neighbors.length !== 1 ? 's' : ''}`
          : 'Looking for a sitter — shared with roster',
      });
      resetForm();
      onClose();
    } catch {
      setError('Could not post job. Please try again.');
    } finally {
      setIsPosting(false);
    }
  };

  const onDateChange = (_: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (selected) setDate(selected);
  };
  const onStartChange = (_: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowStartPicker(false);
    if (selected) setStartTime(selected);
  };
  const onEndChange = (_: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowEndPicker(false);
    if (selected) setEndTime(selected);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => { resetForm(); onClose(); }}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Post a Job</Text>
          <View style={{ width: 56 }} />
        </View>

        <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.subtitle}>
            Alert {sitters.length} sitter{sitters.length !== 1 ? 's' : ''} on your roster
            {shareWithNeighbors && neighbors.length > 0
              ? ` + ${neighbors.length} neighbor roster${neighbors.length !== 1 ? 's' : ''}`
              : ''}
          </Text>

          {/* Date */}
          <Text style={styles.label}>Date</Text>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowDatePicker(!showDatePicker)}
          >
            <Ionicons name="calendar-outline" size={20} color={Colors.coral} />
            <Text style={styles.pickerValue}>{formatDate(date)}</Text>
            <Ionicons name="chevron-down" size={16} color={Colors.gray400} />
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display="inline"
              minimumDate={new Date()}
              onChange={onDateChange}
              style={styles.picker}
            />
          )}

          {/* Time row */}
          <View style={styles.timeRow}>
            <View style={styles.timeCol}>
              <Text style={styles.label}>Start</Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowStartPicker(!showStartPicker)}
              >
                <Ionicons name="time-outline" size={18} color={Colors.blue500} />
                <Text style={styles.pickerValue}>{formatTime(startTime)}</Text>
              </TouchableOpacity>
              {showStartPicker && (
                <DateTimePicker
                  value={startTime}
                  mode="time"
                  display="compact"
                  minuteInterval={15}
                  onChange={onStartChange}
                  style={styles.picker}
                />
              )}
            </View>
            <View style={styles.timeCol}>
              <Text style={styles.label}>End</Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowEndPicker(!showEndPicker)}
              >
                <Ionicons name="time-outline" size={18} color={Colors.blue500} />
                <Text style={styles.pickerValue}>{formatTime(endTime)}</Text>
              </TouchableOpacity>
              {showEndPicker && (
                <DateTimePicker
                  value={endTime}
                  mode="time"
                  display="compact"
                  minuteInterval={15}
                  onChange={onEndChange}
                  style={styles.picker}
                />
              )}
            </View>
          </View>

          {/* Number of kids */}
          <Text style={styles.label}>Number of kids</Text>
          <View style={styles.pillRow}>
            {KID_OPTIONS.map((n) => (
              <TouchableOpacity
                key={n}
                style={[styles.pill, numKids === n && styles.pillSelected]}
                onPress={() => setNumKids(n)}
              >
                <Text style={[styles.pillText, numKids === n && styles.pillTextSelected]}>
                  {n}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Rate */}
          <Input
            label="Hourly rate"
            placeholder="e.g. 20"
            value={rate}
            onChangeText={setRate}
            keyboardType="decimal-pad"
          />

          {/* Notes */}
          <Input
            label="Notes (optional)"
            placeholder="e.g. Bedtime is 8pm, allergies to peanuts"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />

          {/* Share with neighbors toggle */}
          <TouchableOpacity
            style={styles.shareToggle}
            onPress={() => setShareWithNeighbors(!shareWithNeighbors)}
            activeOpacity={0.7}
          >
            <View style={styles.shareToggleLeft}>
              <Ionicons name="people-circle-outline" size={24} color={Colors.blue500} />
              <View>
                <Text style={styles.shareToggleTitle}>Share with neighbors</Text>
                <Text style={styles.shareToggleSub}>
                  {neighbors.length > 0
                    ? `Alert sitters from ${neighbors.length} neighbor roster${neighbors.length !== 1 ? 's' : ''}`
                    : 'Add neighbors to expand your reach'}
                </Text>
              </View>
            </View>
            <View style={[styles.toggle, shareWithNeighbors && styles.toggleOn]}>
              <View style={[styles.toggleKnob, shareWithNeighbors && styles.toggleKnobOn]} />
            </View>
          </TouchableOpacity>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button
            title={shareWithNeighbors ? 'Send Alert to Everyone' : 'Send Alert to Roster'}
            onPress={handlePost}
            loading={isPosting}
            style={styles.cta}
            icon={<Ionicons name="megaphone-outline" size={20} color={Colors.white} />}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  cancelText: {
    fontSize: 16,
    color: Colors.blue500,
    fontWeight: '500',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.blue900,
  },
  body: {
    padding: 24,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.gray600,
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.gray800,
    marginBottom: 6,
    marginTop: 16,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray100,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  pickerValue: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: Colors.blue900,
  },
  picker: {
    height: 340,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 14,
  },
  timeCol: {
    flex: 1,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  pill: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillSelected: {
    backgroundColor: Colors.coral,
  },
  pillText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.gray600,
  },
  pillTextSelected: {
    color: Colors.white,
  },
  error: {
    fontSize: 14,
    color: Colors.error,
    marginTop: 8,
  },
  shareToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.blue500 + '08',
    borderRadius: 14,
    padding: 16,
    marginTop: 20,
  },
  shareToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  shareToggleTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.blue900,
  },
  shareToggleSub: {
    fontSize: 12,
    color: Colors.gray600,
    marginTop: 1,
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.gray200,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleOn: {
    backgroundColor: Colors.green,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.white,
  },
  toggleKnobOn: {
    alignSelf: 'flex-end',
  },
  cta: {
    borderRadius: 16,
    minHeight: 56,
    marginTop: 24,
    marginBottom: 40,
  },
});
