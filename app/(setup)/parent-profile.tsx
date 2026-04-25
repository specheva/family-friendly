import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing } from '@/constants/Colors';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useAuth } from '@/context/AuthContext';

export default function ParentProfileScreen() {
  const router = useRouter();
  const { completeProfile, isLoading } = useAuth();

  const [name, setName] = useState('');
  const [zip, setZip] = useState('');
  const [numKids, setNumKids] = useState('');
  const [kidsAges, setKidsAges] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSave = async () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'We need your name';
    if (!zip.trim()) newErrors.zip = 'Enter your zip code';
    else if (!/^\d{5}$/.test(zip)) newErrors.zip = 'Enter a valid 5-digit zip';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    try {
      await completeProfile({ name, zip, numKids, kidsAges });
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Error', 'Could not save profile. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.step}>Last step</Text>
        <Text style={styles.title}>About your family</Text>
        <Text style={styles.subtitle}>
          Sitters will see this when you book
        </Text>

        {/* Photo — prominent but not blocking */}
        <TouchableOpacity style={styles.avatar} activeOpacity={0.7}>
          <Text style={styles.avatarInitial}>
            {name ? name[0].toUpperCase() : '?'}
          </Text>
          <View style={styles.avatarBadge}>
            <Text style={styles.avatarBadgeText}>+</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.form}>
          <Input
            label="Your name"
            placeholder="First and last"
            value={name}
            onChangeText={(t) => { setName(t); setErrors({}); }}
            autoComplete="name"
            autoCapitalize="words"
            error={errors.name}
          />
          <Input
            label="Zip code"
            placeholder="07090"
            value={zip}
            onChangeText={(t) => { setZip(t); setErrors({}); }}
            keyboardType="number-pad"
            maxLength={5}
            error={errors.zip}
          />

          {/* Optional section — visually separated, lower emphasis */}
          <Text style={styles.optionalLabel}>Optional</Text>
          <Input
            label="Number of kids"
            placeholder="2"
            value={numKids}
            onChangeText={setNumKids}
            keyboardType="number-pad"
            maxLength={2}
          />
          <Input
            label="Their ages"
            placeholder="e.g. 3, 5"
            value={kidsAges}
            onChangeText={setKidsAges}
          />
        </View>

        <Button
          title="Finish Setup"
          onPress={handleSave}
          loading={isLoading}
          style={styles.ctaButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.white },
  container: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 80,
    paddingBottom: 48,
  },
  step: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.coral,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.blue900,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 17,
    color: Colors.gray600,
    marginBottom: 32,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.blue900,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 32,
  },
  avatarInitial: {
    fontSize: 36,
    fontWeight: '700',
    color: Colors.white,
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
  },
  avatarBadgeText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.white,
  },
  form: {
    gap: 0,
  },
  optionalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.gray400,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 12,
  },
  ctaButton: {
    borderRadius: 16,
    minHeight: 56,
    marginTop: Spacing.lg,
  },
});
