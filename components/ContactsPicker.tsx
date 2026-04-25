import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import * as Contacts from 'expo-contacts';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, BorderRadius } from '@/constants/Colors';

interface ContactEntry {
  id: string;
  name: string;
  phone: string;
}

interface ContactsPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (contacts: ContactEntry[]) => void;
  existingPhones?: string[];
}

export function ContactsPicker({ visible, onClose, onSelect, existingPhones = [] }: ContactsPickerProps) {
  const [contacts, setContacts] = useState<ContactEntry[]>([]);
  const [filtered, setFiltered] = useState<ContactEntry[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Normalize phone for dedup comparison
  const normalizePhone = (p: string) => p.replace(/\D/g, '').slice(-10);

  const existingSet = new Set(existingPhones.map(normalizePhone));

  useEffect(() => {
    if (!visible) return;
    loadContacts();
  }, [visible]);

  useEffect(() => {
    if (!search.trim()) {
      setFiltered(contacts);
    } else {
      const q = search.toLowerCase();
      setFiltered(
        contacts.filter(
          (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
        )
      );
    }
  }, [search, contacts]);

  const loadContacts = async () => {
    setLoading(true);
    setSelected(new Set());
    setSearch('');

    const { status } = await Contacts.requestPermissionsAsync();
    if (status !== 'granted') {
      setPermissionDenied(true);
      setLoading(false);
      return;
    }

    const { data } = await Contacts.getContactsAsync({
      fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name],
      sort: Contacts.SortTypes.FirstName,
    });

    // Flatten: one entry per phone number, skip contacts without phone/name
    const entries: ContactEntry[] = [];
    const seenPhones = new Set<string>();

    for (const contact of data) {
      if (!contact.name || !contact.phoneNumbers?.length) continue;
      for (const pn of contact.phoneNumbers) {
        if (!pn.number) continue;
        const normalized = normalizePhone(pn.number);
        if (normalized.length < 10 || seenPhones.has(normalized)) continue;
        seenPhones.add(normalized);
        entries.push({
          id: `${contact.id}_${normalized}`,
          name: contact.name,
          phone: formatPhone(normalized),
        });
      }
    }

    setContacts(entries);
    setFiltered(entries);
    setLoading(false);
  };

  const formatPhone = (digits: string) => {
    if (digits.length !== 10) return digits;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDone = () => {
    const chosen = contacts.filter((c) => selected.has(c.id));
    onSelect(chosen);
    setSelected(new Set());
    setSearch('');
  };

  const selectedCount = selected.size;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Add from Contacts</Text>
          <TouchableOpacity onPress={handleDone} disabled={selectedCount === 0}>
            <Text style={[styles.doneText, selectedCount === 0 && styles.doneDisabled]}>
              Add{selectedCount > 0 ? ` (${selectedCount})` : ''}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.gray400} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts..."
            placeholderTextColor={Colors.gray400}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={Colors.gray400} />
            </TouchableOpacity>
          )}
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.blue500} />
            <Text style={styles.loadingText}>Loading contacts...</Text>
          </View>
        ) : permissionDenied ? (
          <View style={styles.center}>
            <Ionicons name="lock-closed-outline" size={40} color={Colors.gray400} />
            <Text style={styles.permTitle}>Contacts access needed</Text>
            <Text style={styles.permBody}>
              Go to Settings &gt; Family Friendly &gt; Contacts{'\n'}to allow access.
            </Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.center}>
                <Text style={styles.emptyText}>
                  {search ? 'No contacts match your search' : 'No contacts with phone numbers found'}
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isSelected = selected.has(item.id);
              const alreadyAdded = existingSet.has(normalizePhone(item.phone));

              return (
                <TouchableOpacity
                  style={[styles.contactRow, alreadyAdded && styles.contactRowDimmed]}
                  activeOpacity={0.6}
                  onPress={() => {
                    if (alreadyAdded) return;
                    toggleSelect(item.id);
                  }}
                  disabled={alreadyAdded}
                >
                  {/* Avatar */}
                  <View style={[
                    styles.avatar,
                    isSelected && styles.avatarSelected,
                  ]}>
                    {isSelected ? (
                      <Ionicons name="checkmark" size={18} color={Colors.white} />
                    ) : (
                      <Text style={styles.avatarInitial}>
                        {item.name[0].toUpperCase()}
                      </Text>
                    )}
                  </View>

                  {/* Info */}
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>{item.name}</Text>
                    <Text style={styles.contactPhone}>{item.phone}</Text>
                  </View>

                  {/* Status */}
                  {alreadyAdded ? (
                    <Text style={styles.addedBadge}>Added</Text>
                  ) : (
                    <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                      {isSelected && <Ionicons name="checkmark" size={14} color={Colors.white} />}
                    </View>
                  )}
                </TouchableOpacity>
              );
            }}
          />
        )}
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
  doneText: {
    fontSize: 16,
    color: Colors.coral,
    fontWeight: '600',
  },
  doneDisabled: {
    color: Colors.gray400,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray100,
    borderRadius: BorderRadius.md,
    marginHorizontal: 20,
    marginVertical: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.black,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: Colors.gray600,
  },
  permTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.blue900,
    marginTop: 16,
    marginBottom: 8,
  },
  permBody: {
    fontSize: 15,
    color: Colors.gray600,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyText: {
    fontSize: 15,
    color: Colors.gray400,
    textAlign: 'center',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  contactRowDimmed: {
    opacity: 0.5,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSelected: {
    backgroundColor: Colors.coral,
  },
  avatarInitial: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.gray600,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.blue900,
  },
  contactPhone: {
    fontSize: 14,
    color: Colors.gray600,
    marginTop: 1,
  },
  addedBadge: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.green,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: Colors.coral,
    borderColor: Colors.coral,
  },
});
