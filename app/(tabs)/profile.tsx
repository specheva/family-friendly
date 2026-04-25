import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, Spacing, BorderRadius } from '@/constants/Colors';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useAuth } from '@/context/AuthContext';

interface Kid {
  id: string;
  name: string;
  age: string;
  tags: string[];
}

interface FamilyProfile {
  parentName: string;
  partnerName: string;
  address: string;
  kids: Kid[];
}

const KID_TAG_OPTIONS = [
  'Shy at first', 'Very energetic', 'Good sleeper', 'Picky eater',
  'Loves reading', 'Needs help with homework', 'Allergies',
  'Early bedtime', 'Late bedtime', 'Loves outdoors', 'Screen time OK',
  'No screen time', 'Separation anxiety', 'Independent',
  'Special needs', 'Infant', 'Toddler',
];

const STORAGE_KEY = '@ff_family';

export default function MyFamilyScreen() {
  const { user, logOut } = useAuth();
  const router = useRouter();

  const [parentName, setParentName] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [address, setAddress] = useState('');
  const [kids, setKids] = useState<Kid[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [editingKidId, setEditingKidId] = useState<string | null>(null);

  const storageKey = user ? `${STORAGE_KEY}_${user.uid}` : null;

  // Load saved family data
  useEffect(() => {
    if (!storageKey) return;
    (async () => {
      const stored = await AsyncStorage.getItem(storageKey);
      if (stored) {
        const data: FamilyProfile = JSON.parse(stored);
        setParentName(data.parentName || '');
        setPartnerName(data.partnerName || '');
        setAddress(data.address || '');
        setKids(data.kids || []);
      }
    })();
  }, [storageKey]);

  const save = async () => {
    if (!storageKey) return;
    setIsSaving(true);
    await AsyncStorage.setItem(storageKey, JSON.stringify({ parentName, partnerName, address, kids }));
    setIsSaving(false);
    setHasChanges(false);
    setEditingKidId(null);
    Alert.alert('Saved', 'Your family info has been updated.');
  };

  const markChanged = () => setHasChanges(true);

  const addKid = () => {
    const newId = Date.now().toString();
    setKids((prev) => [...prev, { id: newId, name: '', age: '', tags: [] }]);
    setEditingKidId(newId);
    markChanged();
  };

  const updateKid = (id: string, field: keyof Kid, value: string | string[]) => {
    setKids((prev) => prev.map((k) => (k.id === id ? { ...k, [field]: value } : k)));
    markChanged();
  };

  const removeKid = (id: string) => {
    setKids((prev) => prev.filter((k) => k.id !== id));
    markChanged();
  };

  const toggleTag = (kidId: string, tag: string) => {
    setKids((prev) =>
      prev.map((k) => {
        if (k.id !== kidId) return k;
        const newTags = k.tags.includes(tag)
          ? k.tags.filter((t) => t !== tag)
          : [...k.tags, tag];
        return { ...k, tags: newTags };
      })
    );
    markChanged();
  };

  const handleLogOut = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logOut();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {/* Account card */}
      <View style={styles.accountCard}>
        <View style={styles.avatar}>
          <Ionicons name="home" size={24} color={Colors.white} />
        </View>
        <View style={styles.accountInfo}>
          <Text style={styles.accountName}>{parentName || 'Add your name'}</Text>
          <Text style={styles.accountPhone}>{user?.phone ?? ''}</Text>
        </View>
      </View>

      {/* Parents */}
      <Text style={styles.sectionTitle}>Parents</Text>
      <Input
        label="Your name"
        placeholder="First and last name"
        value={parentName}
        onChangeText={(t) => { setParentName(t); markChanged(); }}
        autoCapitalize="words"
        autoComplete="name"
      />
      <Input
        label="Partner's name (optional)"
        placeholder="First and last name"
        value={partnerName}
        onChangeText={(t) => { setPartnerName(t); markChanged(); }}
        autoCapitalize="words"
      />

      {/* Address */}
      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Home Address</Text>
      <Input
        label=""
        placeholder="123 Elm St, Westfield, NJ 07090"
        value={address}
        onChangeText={(t) => { setAddress(t); markChanged(); }}
        autoCapitalize="words"
      />

      {/* Kids */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Kids</Text>
        <TouchableOpacity onPress={addKid} style={styles.addKidButton}>
          <Ionicons name="add-circle" size={22} color={Colors.coral} />
          <Text style={styles.addKidText}>Add kid</Text>
        </TouchableOpacity>
      </View>

      {kids.length === 0 && (
        <TouchableOpacity style={styles.emptyKids} onPress={addKid}>
          <Ionicons name="happy-outline" size={28} color={Colors.gray400} />
          <Text style={styles.emptyKidsText}>Tap to add your first kid</Text>
        </TouchableOpacity>
      )}

      {kids.map((kid, index) => {
        const isEditing = editingKidId === kid.id;

        return (
          <View key={kid.id} style={styles.kidCard}>
            <View style={styles.kidHeader}>
              <Text style={styles.kidLabel}>
                {kid.name || `Kid ${index + 1}`}{kid.age ? `, age ${kid.age}` : ''}
              </Text>
              <View style={styles.kidHeaderActions}>
                {!isEditing && (
                  <TouchableOpacity
                    onPress={() => setEditingKidId(kid.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="pencil-outline" size={18} color={Colors.blue500} />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => removeKid(kid.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="trash-outline" size={18} color={Colors.error} />
                </TouchableOpacity>
              </View>
            </View>

            {isEditing ? (
              <>
                <View style={styles.kidFields}>
                  <View style={styles.kidFieldName}>
                    <Input
                      label="Name"
                      placeholder="First name"
                      value={kid.name}
                      onChangeText={(t) => updateKid(kid.id, 'name', t)}
                      autoCapitalize="words"
                    />
                  </View>
                  <View style={styles.kidFieldAge}>
                    <Input
                      label="Age"
                      placeholder="3"
                      value={kid.age}
                      onChangeText={(t) => updateKid(kid.id, 'age', t)}
                      keyboardType="number-pad"
                      maxLength={2}
                    />
                  </View>
                </View>

                <Text style={styles.tagsLabel}>Tags</Text>
                <View style={styles.tagsWrap}>
                  {KID_TAG_OPTIONS.map((tag) => {
                    const isActive = kid.tags.includes(tag);
                    return (
                      <TouchableOpacity
                        key={tag}
                        style={[styles.tag, isActive && styles.tagActive]}
                        onPress={() => toggleTag(kid.id, tag)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.tagText, isActive && styles.tagTextActive]}>
                          {tag}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={styles.doneEditingButton}
                  onPress={() => setEditingKidId(null)}
                >
                  <Text style={styles.doneEditingText}>Done editing</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                {kid.tags.length > 0 ? (
                  <View style={styles.tagsWrap}>
                    {kid.tags.map((tag) => (
                      <View key={tag} style={[styles.tag, styles.tagActive]}>
                        <Text style={[styles.tagText, styles.tagTextActive]}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <TouchableOpacity onPress={() => setEditingKidId(kid.id)}>
                    <Text style={styles.addTagsHint}>Tap edit to add tags</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        );
      })}

      {/* Save */}
      {hasChanges && (
        <Button
          title="Save Changes"
          onPress={save}
          loading={isSaving}
          style={styles.saveButton}
        />
      )}

      {/* Log out */}
      <TouchableOpacity style={styles.logOutRow} onPress={handleLogOut}>
        <Ionicons name="log-out-outline" size={20} color={Colors.error} />
        <Text style={styles.logOutText}>Log Out</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  container: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
  },

  // Account
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.blue900,
    borderRadius: 18,
    padding: 18,
    marginBottom: 28,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.blue500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.white,
  },
  accountPhone: {
    fontSize: 14,
    color: Colors.blue500,
    marginTop: 2,
  },

  // Sections
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.blue900,
    marginBottom: 8,
  },
  addKidButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addKidText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.coral,
  },

  // Empty kids
  emptyKids: {
    alignItems: 'center',
    paddingVertical: 32,
    borderWidth: 2,
    borderColor: Colors.gray200,
    borderStyle: 'dashed',
    borderRadius: 16,
    gap: 8,
  },
  emptyKidsText: {
    fontSize: 15,
    color: Colors.gray400,
  },

  // Kid card
  kidCard: {
    backgroundColor: Colors.offWhite,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
  },
  kidHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  kidLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.blue900,
    flex: 1,
  },
  kidHeaderActions: {
    flexDirection: 'row',
    gap: 16,
  },
  doneEditingButton: {
    alignSelf: 'center',
    marginTop: 14,
    paddingVertical: 8,
    paddingHorizontal: 20,
    backgroundColor: Colors.blue500 + '12',
    borderRadius: 10,
  },
  doneEditingText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.blue500,
  },
  addTagsHint: {
    fontSize: 14,
    color: Colors.gray400,
    fontStyle: 'italic',
    marginTop: 4,
  },
  kidFields: {
    flexDirection: 'row',
    gap: 12,
  },
  kidFieldName: {
    flex: 2,
  },
  kidFieldAge: {
    flex: 1,
  },

  // Tags
  tagsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.gray800,
    marginBottom: 8,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.gray100,
  },
  tagActive: {
    backgroundColor: Colors.coral + '18',
  },
  tagText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.gray600,
  },
  tagTextActive: {
    color: Colors.coral,
    fontWeight: '600',
  },

  // Save
  saveButton: {
    borderRadius: 16,
    minHeight: 56,
    marginTop: 20,
  },

  // Log out
  logOutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 32,
    paddingVertical: 12,
  },
  logOutText: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.error,
  },
});
