import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, Spacing, BorderRadius } from '@/constants/Colors';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { ContactsPicker } from '@/components/ContactsPicker';
import { useRoster, Sitter } from '@/context/RosterContext';
import { useFeed } from '@/context/FeedContext';

export default function RosterScreen() {
  const { sitters, addSitter, removeSitter } = useRoster();
  const { addEvent } = useFeed();
  const [showAdd, setShowAdd] = useState(false);
  const [showContacts, setShowContacts] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const formatPhone = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setNote('');
    setErrors({});
  };

  const handleManualAdd = async () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Enter their name';
    if (phone.replace(/\D/g, '').length < 10) newErrors.phone = 'Enter a valid phone number';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setShowAdd(false);
    await addSitter({ name: name.trim(), phone, note: note.trim() });
    await addEvent({
      type: 'sitter_added',
      actorName: 'You',
      actorPhone: '',
      detail: `Added ${name.trim()} to their roster`,
    });
    resetForm();
  };

  const handleContactsSelected = async (contacts: { name: string; phone: string }[]) => {
    setShowContacts(false);
    let added = 0;
    for (const c of contacts) {
      await addSitter({ name: c.name, phone: c.phone, note: '' });
      added++;
    }
    if (added > 0) {
      await addEvent({
        type: 'sitter_added',
        actorName: 'You',
        actorPhone: '',
        detail: `Added ${added} sitter${added !== 1 ? 's' : ''} from contacts`,
      });
      Alert.alert(
        'Roster updated',
        `${added} sitter${added !== 1 ? 's' : ''} added to your roster.`
      );
    }
  };

  const handleRemove = (sitter: Sitter) => {
    Alert.alert(
      `Remove ${sitter.name}?`,
      'They\'ll be removed from your roster.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeSitter(sitter.id),
        },
      ]
    );
  };

  const existingPhones = sitters.map((s) => s.phone);
  const isEmpty = sitters.length === 0;

  return (
    <View style={styles.container}>
      {isEmpty ? (
        /* ----- Empty state ----- */
        <View style={styles.emptyInner}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="people-outline" size={40} color={Colors.blue500} />
          </View>
          <Text style={styles.emptyTitle}>Your roster is empty</Text>
          <Text style={styles.emptyBody}>
            Add babysitters you trust to start{'\n'}building your network.
          </Text>

          <Button
            title="Add from Contacts"
            onPress={() => setShowContacts(true)}
            style={styles.emptyCtaPrimary}
            icon={<Ionicons name="people" size={20} color={Colors.white} />}
          />
          <TouchableOpacity
            style={styles.emptyManualLink}
            onPress={() => setShowAdd(true)}
          >
            <Text style={styles.emptyManualText}>or add manually</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* ----- List state ----- */
        <>
          <FlatList
            data={sitters}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.sitterCard}
                activeOpacity={0.7}
                onLongPress={() => handleRemove(item)}
              >
                <View style={styles.sitterAvatar}>
                  <Text style={styles.sitterInitial}>
                    {item.name[0].toUpperCase()}
                  </Text>
                </View>
                <View style={styles.sitterInfo}>
                  <Text style={styles.sitterName}>{item.name}</Text>
                  <Text style={styles.sitterPhone}>{item.phone}</Text>
                  {item.note ? <Text style={styles.sitterNote}>{item.note}</Text> : null}
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.gray400} />
              </TouchableOpacity>
            )}
            ListHeaderComponent={
              <Text style={styles.listHeader}>
                {sitters.length} sitter{sitters.length !== 1 ? 's' : ''} on your roster
              </Text>
            }
          />

          <TouchableOpacity
            style={styles.fab}
            activeOpacity={0.8}
            onPress={() => setShowAdd(true)}
          >
            <Ionicons name="add" size={28} color={Colors.white} />
          </TouchableOpacity>
        </>
      )}

      {/* Modals rendered once, outside conditional */}
      <ContactsPicker
        visible={showContacts}
        onClose={() => setShowContacts(false)}
        onSelect={handleContactsSelected}
        existingPhones={existingPhones}
      />

      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView
          style={styles.modalScreen}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { setShowAdd(false); resetForm(); }}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add a Sitter</Text>
            <View style={{ width: 56 }} />
          </View>

          <View style={styles.modalBody}>
            <TouchableOpacity
              style={styles.contactsButton}
              onPress={() => { setShowAdd(false); setTimeout(() => setShowContacts(true), 400); }}
            >
              <View style={styles.contactsIconCircle}>
                <Ionicons name="people" size={22} color={Colors.blue500} />
              </View>
              <View style={styles.contactsButtonText}>
                <Text style={styles.contactsButtonTitle}>Choose from contacts</Text>
                <Text style={styles.contactsButtonSub}>Add multiple sitters at once</Text>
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
              placeholder="Their first and last name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              error={errors.name}
            />
            <Input
              label="Phone number"
              placeholder="(555) 000-0000"
              value={phone}
              onChangeText={(t) => setPhone(formatPhone(t))}
              keyboardType="phone-pad"
              error={errors.phone}
            />
            <Input
              label="Note (optional)"
              placeholder="e.g. Great with toddlers, CPR certified"
              value={note}
              onChangeText={setNote}
            />

            <Button
              title="Add to Roster"
              onPress={handleManualAdd}
              style={styles.modalCta}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },

  // Empty state
  emptyInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.blue500 + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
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
  emptyCtaPrimary: {
    marginTop: 28,
    borderRadius: 16,
    minHeight: 56,
    paddingHorizontal: 36,
  },
  emptyManualLink: {
    marginTop: 16,
    padding: 8,
  },
  emptyManualText: {
    fontSize: 15,
    color: Colors.blue500,
    fontWeight: '500',
  },

  // List state
  list: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  listHeader: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.gray400,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 12,
  },
  sitterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray100,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    gap: 14,
  },
  sitterAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.coral + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sitterInitial: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.coral,
  },
  sitterInfo: {
    flex: 1,
  },
  sitterName: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.blue900,
  },
  sitterPhone: {
    fontSize: 14,
    color: Colors.gray600,
    marginTop: 2,
  },
  sitterNote: {
    fontSize: 13,
    color: Colors.gray400,
    marginTop: 4,
    fontStyle: 'italic',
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
  modalScreen: {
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
