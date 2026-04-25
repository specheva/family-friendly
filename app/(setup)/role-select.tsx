import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';

export default function RoleSelectScreen() {
  const router = useRouter();
  const { setUserRole } = useAuth();

  const selectRole = (role: 'parent' | 'sitter') => {
    setUserRole(role);
    router.push(
      role === 'parent' ? '/(setup)/parent-profile' : '/(setup)/sitter-profile'
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.step}>Almost there</Text>
        <Text style={styles.title}>How will you{'\n'}use the app?</Text>
        <Text style={styles.subtitle}>
          We'll tailor your experience
        </Text>
      </View>

      <View style={styles.options}>
        <TouchableOpacity
          style={styles.option}
          activeOpacity={0.7}
          onPress={() => selectRole('parent')}
        >
          <View style={[styles.optionIcon, { backgroundColor: Colors.coral + '12' }]}>
            <Text style={[styles.optionLetter, { color: Colors.coral }]}>P</Text>
          </View>
          <View style={styles.optionText}>
            <Text style={styles.optionTitle}>I'm a parent</Text>
            <Text style={styles.optionDescription}>
              Find and manage sitters for my family
            </Text>
          </View>
          <Text style={styles.arrow}>&rsaquo;</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.option}
          activeOpacity={0.7}
          onPress={() => selectRole('sitter')}
        >
          <View style={[styles.optionIcon, { backgroundColor: Colors.green + '12' }]}>
            <Text style={[styles.optionLetter, { color: Colors.green }]}>S</Text>
          </View>
          <View style={styles.optionText}>
            <Text style={styles.optionTitle}>I'm a babysitter</Text>
            <Text style={styles.optionDescription}>
              Get booked by families nearby
            </Text>
          </View>
          <Text style={styles.arrow}>&rsaquo;</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingHorizontal: 28,
  },
  header: {
    paddingTop: 80,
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
    lineHeight: 38,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 17,
    color: Colors.gray600,
    marginBottom: 36,
  },
  options: {
    gap: 14,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.gray200,
    borderRadius: 18,
    padding: 20,
    gap: 16,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetter: {
    fontSize: 20,
    fontWeight: '800',
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.blue900,
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 14,
    color: Colors.gray600,
    lineHeight: 20,
  },
  arrow: {
    fontSize: 28,
    color: Colors.gray400,
    fontWeight: '300',
  },
});
