import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, BorderRadius } from '@/constants/Colors';
import { Job } from '@/context/JobsContext';

interface JobCardProps {
  job: Job;
  variant: 'parent' | 'sitter';
  onCancel?: (jobId: string) => void;
  onRespond?: (jobId: string, interested: boolean) => void;
  hasResponded?: boolean;
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`;
}

function formatDateLabel(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const jobDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = (jobDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);

  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

const statusConfig = {
  open: { label: 'Open', color: Colors.green, bg: Colors.green + '15' },
  filled: { label: 'Filled', color: Colors.blue500, bg: Colors.blue500 + '15' },
  cancelled: { label: 'Cancelled', color: Colors.gray400, bg: Colors.gray100 },
};

export function JobCard({ job, variant, onCancel, onRespond, hasResponded }: JobCardProps) {
  const status = statusConfig[job.status];
  const responseCount = job.responses.filter((r) => r.interested).length;

  return (
    <View style={styles.card}>
      {/* Top row: date + status */}
      <View style={styles.topRow}>
        <View style={styles.datePill}>
          <Ionicons name="calendar-outline" size={14} color={Colors.coral} />
          <Text style={styles.dateText}>{formatDateLabel(job.date)}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
          <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
        </View>
      </View>

      {/* Time range */}
      <Text style={styles.timeRange}>
        {formatTime(job.startTime)} – {formatTime(job.endTime)}
      </Text>

      {/* Kids */}
      <View style={styles.detailRow}>
        <Ionicons name="people-outline" size={16} color={Colors.gray600} />
        <Text style={styles.detailText}>
          {job.numKids} kid{job.numKids !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Rate */}
      {job.rate ? (
        <View style={styles.detailRow}>
          <Ionicons name="cash-outline" size={16} color={Colors.gray600} />
          <Text style={styles.detailText}>${job.rate}/hr</Text>
        </View>
      ) : null}

      {/* Notes */}
      {job.notes ? (
        <Text style={styles.notes}>{job.notes}</Text>
      ) : null}

      {/* Parent view: response count + cancel */}
      {variant === 'parent' && job.status === 'open' && (
        <View style={styles.actionRow}>
          <View style={styles.responseInfo}>
            <Ionicons
              name="hand-left-outline"
              size={16}
              color={responseCount > 0 ? Colors.green : Colors.gray400}
            />
            <Text style={[styles.responseText, responseCount > 0 && { color: Colors.green }]}>
              {responseCount > 0
                ? `${responseCount} interested`
                : 'No responses yet'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => onCancel?.(job.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Sitter view: respond buttons */}
      {variant === 'sitter' && job.status === 'open' && (
        <View style={styles.actionRow}>
          {hasResponded ? (
            <Text style={styles.respondedText}>You responded</Text>
          ) : (
            <>
              <TouchableOpacity
                style={styles.interestedButton}
                onPress={() => onRespond?.(job.id, true)}
              >
                <Ionicons name="checkmark-circle" size={18} color={Colors.white} />
                <Text style={styles.interestedButtonText}>I'm available</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.passButton}
                onPress={() => onRespond?.(job.id, false)}
              >
                <Text style={styles.passButtonText}>Pass</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {/* Sitter view: parent info */}
      {variant === 'sitter' && (
        <View style={styles.parentInfo}>
          <Ionicons name="person-outline" size={14} color={Colors.gray400} />
          <Text style={styles.parentInfoText}>From {job.parentPhone}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray100,
    borderRadius: 18,
    padding: 18,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.coral + '10',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.coral,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  timeRange: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.blue900,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  detailText: {
    fontSize: 15,
    color: Colors.gray600,
  },
  notes: {
    fontSize: 14,
    color: Colors.gray400,
    fontStyle: 'italic',
    marginTop: 8,
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.gray100,
  },
  responseInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  responseText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.gray400,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.error,
  },
  respondedText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.green,
  },
  interestedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.green,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  interestedButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.white,
  },
  passButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  passButtonText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.gray400,
  },
  parentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  parentInfoText: {
    fontSize: 13,
    color: Colors.gray400,
  },
});
