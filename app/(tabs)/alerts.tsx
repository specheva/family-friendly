import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, Spacing } from '@/constants/Colors';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { ContactsPicker } from '@/components/ContactsPicker';
import { useAuth } from '@/context/AuthContext';
import { useJobs } from '@/context/JobsContext';
import { useNeighbors } from '@/context/NeighborsContext';
import { useFeed } from '@/context/FeedContext';
import { JobCard } from '@/components/JobCard';
import { FeedItem } from '@/components/FeedItem';
import { PostJobModal } from '@/components/PostJobModal';

type Tab = 'jobs' | 'feed';

export default function JobsScreen() {
  const { user } = useAuth();
  const { jobs, cancelJob, respondToJob } = useJobs();
  const { neighbors, addNeighbor, removeNeighbor } = useNeighbors();
  const { events, addEvent } = useFeed();

  const [activeTab, setActiveTab] = useState<Tab>('jobs');
  const [showPost, setShowPost] = useState(false);
  const [showAddNeighbor, setShowAddNeighbor] = useState(false);
  const [showNeighborContacts, setShowNeighborContacts] = useState(false);
  const [neighborName, setNeighborName] = useState('');
  const [neighborPhone, setNeighborPhone] = useState('');

  const isParent = user?.role === 'parent';

  const handleCancel = (jobId: string) => {
    Alert.alert('Cancel this job?', 'Sitters will no longer see this alert.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Cancel Job', style: 'destructive', onPress: () => cancelJob(jobId) },
    ]);
  };

  const handleRespond = (jobId: string, interested: boolean) => {
    if (!user) return;
    respondToJob(jobId, user.phone, user.phone, interested);
  };

  const formatNeighborPhone = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  };

  const handleAddNeighbor = async () => {
    if (!neighborName.trim() || neighborPhone.replace(/\D/g, '').length < 10) return;
    await addNeighbor({ name: neighborName.trim(), phone: neighborPhone, sitterCount: Math.floor(Math.random() * 5) + 1 });
    await addEvent({
      type: 'neighbor_joined',
      actorName: neighborName.trim(),
      actorPhone: neighborPhone,
      detail: 'Connected as a trusted neighbor',
    });
    setNeighborName('');
    setNeighborPhone('');
    setShowAddNeighbor(false);
  };

  const handleNeighborContactsSelected = async (contacts: { name: string; phone: string }[]) => {
    setShowNeighborContacts(false);
    let added = 0;
    for (const c of contacts) {
      await addNeighbor({ name: c.name, phone: c.phone, sitterCount: Math.floor(Math.random() * 5) + 1 });
      await addEvent({
        type: 'neighbor_joined',
        actorName: c.name,
        actorPhone: c.phone,
        detail: 'Connected as a trusted neighbor',
      });
      added++;
    }
    if (added > 0) {
      Alert.alert('Neighbors added', `${added} neighbor${added !== 1 ? 's' : ''} connected.`);
    }
  };

  const handleRemoveNeighbor = (n: { id: string; name: string }) => {
    Alert.alert(`Remove ${n.name}?`, 'You\'ll no longer share jobs with their sitters.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeNeighbor(n.id) },
    ]);
  };

  const openJobs = jobs.filter((j) => j.status === 'open');
  const pastJobs = jobs.filter((j) => j.status !== 'open');

  return (
    <View style={styles.container}>
      {/* Segmented control */}
      <View style={styles.segmentBar}>
        <TouchableOpacity
          style={[styles.segment, activeTab === 'jobs' && styles.segmentActive]}
          onPress={() => setActiveTab('jobs')}
        >
          <Text style={[styles.segmentText, activeTab === 'jobs' && styles.segmentTextActive]}>
            Jobs
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segment, activeTab === 'feed' && styles.segmentActive]}
          onPress={() => setActiveTab('feed')}
        >
          <Text style={[styles.segmentText, activeTab === 'feed' && styles.segmentTextActive]}>
            Feed
          </Text>
          {events.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{events.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {activeTab === 'jobs' ? (
        /* ====== JOBS TAB ====== */
        <>
          {/* Neighbors strip */}
          {isParent && (
            <View style={styles.neighborsSection}>
              <View style={styles.neighborsSectionHeader}>
                <Text style={styles.neighborsSectionTitle}>Trusted Neighbors</Text>
                <TouchableOpacity onPress={() => setShowAddNeighbor(true)}>
                  <Ionicons name="add-circle" size={22} color={Colors.blue500} />
                </TouchableOpacity>
              </View>
              {neighbors.length === 0 ? (
                <TouchableOpacity style={styles.neighborsEmpty} onPress={() => setShowAddNeighbor(true)}>
                  <Ionicons name="people-circle-outline" size={24} color={Colors.gray400} />
                  <Text style={styles.neighborsEmptyText}>
                    Add neighbors to share jobs with their sitters too
                  </Text>
                </TouchableOpacity>
              ) : (
                <FlatList
                  data={neighbors}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.neighborsRow}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.neighborChip}
                      onLongPress={() => handleRemoveNeighbor(item)}
                    >
                      <View style={styles.neighborAvatar}>
                        <Text style={styles.neighborInitial}>{item.name[0]}</Text>
                      </View>
                      <Text style={styles.neighborName} numberOfLines={1}>{item.name.split(' ')[0]}</Text>
                      <Text style={styles.neighborSitters}>{item.sitterCount} sitters</Text>
                    </TouchableOpacity>
                  )}
                />
              )}
            </View>
          )}

          {/* Job list */}
          {jobs.length === 0 ? (
            <View style={styles.emptyInner}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="megaphone-outline" size={36} color={Colors.blue500} />
              </View>
              <Text style={styles.emptyTitle}>
                {isParent ? 'No jobs posted yet' : 'No alerts yet'}
              </Text>
              <Text style={styles.emptyBody}>
                {isParent
                  ? 'Need a sitter? Post a job and\nalert your roster + neighbors.'
                  : 'When families need a sitter,\nalerts will appear here.'}
              </Text>
              {isParent && (
                <TouchableOpacity style={styles.emptyPostButton} onPress={() => setShowPost(true)}>
                  <Ionicons name="megaphone" size={20} color={Colors.white} />
                  <Text style={styles.emptyPostText}>Post a Job</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <FlatList
              data={[...openJobs, ...pastJobs]}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => (
                <JobCard
                  job={item}
                  variant={isParent ? 'parent' : 'sitter'}
                  onCancel={handleCancel}
                  onRespond={handleRespond}
                  hasResponded={!isParent ? item.responses.some((r) => r.sitterPhone === user?.phone) : undefined}
                />
              )}
            />
          )}
        </>
      ) : (
        /* ====== FEED TAB ====== */
        <>
          {events.length === 0 ? (
            <View style={styles.emptyInner}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="pulse-outline" size={36} color={Colors.blue500} />
              </View>
              <Text style={styles.emptyTitle}>No activity yet</Text>
              <Text style={styles.emptyBody}>
                When families add sitters, post jobs,{'\n'}or connect with neighbors, it'll show here.
              </Text>
            </View>
          ) : (
            <FlatList
              data={events}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.feedList}
              ListHeaderComponent={
                <Text style={styles.feedHeader}>Community Activity</Text>
              }
              renderItem={({ item }) => <FeedItem event={item} />}
            />
          )}
        </>
      )}

      {/* FAB */}
      {isParent && activeTab === 'jobs' && jobs.length > 0 && (
        <TouchableOpacity style={styles.fab} activeOpacity={0.8} onPress={() => setShowPost(true)}>
          <Ionicons name="add" size={28} color={Colors.white} />
        </TouchableOpacity>
      )}

      <PostJobModal visible={showPost} onClose={() => setShowPost(false)} />

      {/* Add Neighbor Modal */}
      <Modal visible={showAddNeighbor} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { setShowAddNeighbor(false); setNeighborName(''); setNeighborPhone(''); }}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add a Neighbor</Text>
            <View style={{ width: 56 }} />
          </View>
          <View style={styles.modalBody}>
            <Text style={styles.modalSubtitle}>
              Add trusted neighbors to share job alerts with their sitters.
            </Text>

            {/* Choose from contacts */}
            <TouchableOpacity
              style={styles.contactsButton}
              onPress={() => { setShowAddNeighbor(false); setTimeout(() => setShowNeighborContacts(true), 400); }}
            >
              <View style={styles.contactsIconCircle}>
                <Ionicons name="people" size={22} color={Colors.blue500} />
              </View>
              <View style={styles.contactsButtonText}>
                <Text style={styles.contactsButtonTitle}>Choose from contacts</Text>
                <Text style={styles.contactsButtonSub}>Add multiple neighbors at once</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.gray400} />
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or enter manually</Text>
              <View style={styles.dividerLine} />
            </View>

            <Input
              label="Name"
              placeholder="Their name"
              value={neighborName}
              onChangeText={setNeighborName}
              autoCapitalize="words"
            />
            <Input
              label="Phone number"
              placeholder="(555) 000-0000"
              value={neighborPhone}
              onChangeText={(t) => setNeighborPhone(formatNeighborPhone(t))}
              keyboardType="phone-pad"
            />
            <Button
              title="Add Neighbor"
              onPress={handleAddNeighbor}
              disabled={!neighborName.trim() || neighborPhone.replace(/\D/g, '').length < 10}
              style={styles.modalCta}
            />
          </View>
        </View>
      </Modal>

      <ContactsPicker
        visible={showNeighborContacts}
        onClose={() => setShowNeighborContacts(false)}
        onSelect={handleNeighborContactsSelected}
        existingPhones={neighbors.map((n) => n.phone)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },

  // Segmented control
  segmentBar: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 4,
    backgroundColor: Colors.gray100,
    borderRadius: 12,
    padding: 3,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  segmentActive: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.gray400,
  },
  segmentTextActive: {
    color: Colors.blue900,
  },
  badge: {
    backgroundColor: Colors.coral,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.white,
  },

  // Neighbors
  neighborsSection: {
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  neighborsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  neighborsSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.blue900,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  neighborsEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 14,
    backgroundColor: Colors.blue500 + '08',
    borderRadius: 14,
  },
  neighborsEmptyText: {
    flex: 1,
    fontSize: 14,
    color: Colors.gray600,
    lineHeight: 20,
  },
  neighborsRow: {
    paddingHorizontal: 20,
    gap: 12,
    paddingBottom: 12,
  },
  neighborChip: {
    alignItems: 'center',
    width: 72,
  },
  neighborAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.blue500 + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  neighborInitial: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.blue500,
  },
  neighborName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.blue900,
    textAlign: 'center',
  },
  neighborSitters: {
    fontSize: 11,
    color: Colors.gray400,
    textAlign: 'center',
  },

  // Empty
  emptyInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.blue500 + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.blue900,
    marginBottom: 8,
  },
  emptyBody: {
    fontSize: 16,
    color: Colors.gray600,
    textAlign: 'center',
    lineHeight: 24,
  },
  emptyPostButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.coral,
    borderRadius: 16,
    paddingHorizontal: 28,
    paddingVertical: 16,
    marginTop: 28,
  },
  emptyPostText: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.white,
  },

  // Job list
  list: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 100,
  },

  // Feed
  feedList: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  feedHeader: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.gray400,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 4,
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.coral,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  modalCancel: {
    fontSize: 16,
    color: Colors.blue500,
    fontWeight: '500',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.blue900,
  },
  modalBody: {
    padding: 24,
  },
  modalSubtitle: {
    fontSize: 15,
    color: Colors.gray600,
    marginBottom: 24,
    lineHeight: 22,
  },
  contactsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.blue500 + '08',
    borderRadius: 14,
    padding: 16,
    gap: 14,
    marginBottom: 20,
  },
  contactsIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.blue500 + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactsButtonText: {
    flex: 1,
  },
  contactsButtonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.blue900,
  },
  contactsButtonSub: {
    fontSize: 13,
    color: Colors.gray600,
    marginTop: 2,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.gray200,
  },
  dividerText: {
    marginHorizontal: 14,
    fontSize: 13,
    color: Colors.gray400,
  },
  modalCta: {
    borderRadius: 16,
    minHeight: 56,
    marginTop: 12,
  },
});
