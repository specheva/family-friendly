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

export default function SitterProfileScreen() {
  const router = useRouter();
  const { completeProfile, isLoading } = useAuth();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [rate, setRate] = useState('');
  const [experience, setExperience] = useState('');
  const [bio, setBio] = useState('');
  const [availability, setAvailability] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSave = async () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'We need your name';
    if (!age.trim()) newErrors.age = 'Enter your age';
    else if (parseInt(age) < 14 || parseInt(age) > 99) newErrors.age = 'Must be 14 or older';
    if (!rate.trim()) newErrors.rate = 'Set your hourly rate';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    try {
      await completeProfile({ name, age, experience, rate, bio, availability });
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
        <Text style={styles.title}>Your sitter profile</Text>
        <Text style={styles.subtitle}>
          Families will see this when deciding to book you
        </Text>

        {/* Photo */}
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

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Input
                label="Age"
                placeholder="18"
                value={age}
                onChangeText={(t) => { setAge(t); setErrors({}); }}
                keyboardType="number-pad"
                maxLength={2}
                error={errors.age}
              />
            </View>
            <View style={styles.halfField}>
              <Input
                label="Hourly rate"
                placeholder="$18"
                value={rate}
                onChangeText={(t) => { setRate(t); setErrors({}); }}
                keyboardType="decimal-pad"
                error={errors.rate}
              />
            </View>
          </View>

          {/* Optional section */}
          <Text style={styles.optionalLabel}>Optional</Text>
          <Input
            label="Years of experience"
            placeholder="e.g. 3"
            value={experience}
            onChangeText={setExperience}
          />
          <Input
            label="About you"
            placeholder="What should families know?"
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />
          <Input
            label="Availability"
            placeholder="e.g. Weekday evenings, weekends"
            value={availability}
            onChangeText={setAvailability}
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
    color: Colors.green,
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
    backgroundColor: Colors.green,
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
    backgroundColor: Colors.blue900,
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
  row: {
    flexDirection: 'row',
    gap: 14,
  },
  halfField: {
    flex: 1,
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
