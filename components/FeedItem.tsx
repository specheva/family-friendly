import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '@/constants/Colors';
import { FeedEvent, FeedEventType } from '@/context/FeedContext';

const eventConfig: Record<FeedEventType, {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  verb: string;
}> = {
  sitter_added: { icon: 'person-add-outline', color: Colors.green, verb: 'added a sitter' },
  job_posted: { icon: 'megaphone-outline', color: Colors.coral, verb: 'posted a job' },
  job_filled: { icon: 'checkmark-circle-outline', color: Colors.green, verb: 'booked a sitter' },
  neighbor_joined: { icon: 'people-outline', color: Colors.blue500, verb: 'joined as a neighbor' },
  roster_shared: { icon: 'share-outline', color: Colors.blue500, verb: 'shared their roster' },
};

function timeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  return `${days}d ago`;
}

export function FeedItem({ event }: { event: FeedEvent }) {
  const config = eventConfig[event.type];

  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: config.color + '12' }]}>
        <Ionicons name={config.icon} size={18} color={config.color} />
      </View>
      <View style={styles.content}>
        <Text style={styles.text}>
          <Text style={styles.actor}>{event.actorName}</Text>
          {' '}{config.verb}
        </Text>
        {event.detail ? (
          <Text style={styles.detail}>{event.detail}</Text>
        ) : null}
        <Text style={styles.time}>{timeAgo(event.timestamp)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  text: {
    fontSize: 15,
    color: Colors.gray800,
    lineHeight: 22,
  },
  actor: {
    fontWeight: '700',
    color: Colors.blue900,
  },
  detail: {
    fontSize: 14,
    color: Colors.gray600,
    marginTop: 2,
  },
  time: {
    fontSize: 12,
    color: Colors.gray400,
    marginTop: 4,
  },
});
