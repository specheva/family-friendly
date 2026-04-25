import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing } from '@/constants/Colors';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext';

export default function WelcomeScreen() {
  const router = useRouter();
  const { user, isLoading, hasSeenOnboarding } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (user) {
      if (!hasSeenOnboarding) {
        router.replace('/(onboarding)');
      } else if (!user.profileComplete) {
        router.replace('/(setup)/role-select');
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [user, isLoading, hasSeenOnboarding]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={Colors.blue500} />
      </View>
    );
  }

  if (user) return null;

  return (
    <View style={styles.container}>
      {/* Top breathing room */}
      <View style={styles.spacer} />

      {/* Hero — visual identity */}
      <View style={styles.hero}>
        <View style={styles.logoMark}>
          <Text style={styles.logoIcon}>FF</Text>
        </View>
        <Text style={styles.appName}>Family Friendly</Text>
        <Text style={styles.tagline}>
          The babysitter network{'\n'}built on trust
        </Text>
      </View>

      {/* Value props — show before asking */}
      <View style={styles.valueProps}>
        <ValueProp icon="1" text="Your personal roster of vetted sitters" />
        <ValueProp icon="2" text="Share trusted sitters with neighbors" />
        <ValueProp icon="3" text="Last-minute alerts when you need one tonight" />
      </View>

      <View style={styles.spacer} />

      {/* Single clear CTA */}
      <View style={styles.bottom}>
        <Button
          title="Get Started"
          onPress={() => router.push('/(auth)/phone')}
          style={styles.cta}
        />
        <Text style={styles.footer}>
          Join families in Westfield, NJ
        </Text>
      </View>
    </View>
  );
}

function ValueProp({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.valuePropRow}>
      <View style={styles.valuePropBadge}>
        <Text style={styles.valuePropBadgeText}>{icon}</Text>
      </View>
      <Text style={styles.valuePropText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingHorizontal: 28,
  },
  spacer: {
    flex: 1,
  },
  hero: {
    alignItems: 'center',
  },
  logoMark: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: Colors.blue900,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logoIcon: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -1,
  },
  appName: {
    fontSize: 34,
    fontWeight: '800',
    color: Colors.blue900,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 17,
    color: Colors.gray600,
    textAlign: 'center',
    lineHeight: 24,
  },
  valueProps: {
    marginTop: 44,
    gap: 16,
  },
  valuePropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  valuePropBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.coral + '12',
    alignItems: 'center',
    justifyContent: 'center',
  },
  valuePropBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.coral,
  },
  valuePropText: {
    flex: 1,
    fontSize: 16,
    color: Colors.gray800,
    lineHeight: 22,
  },
  bottom: {
    paddingBottom: 48,
  },
  cta: {
    borderRadius: 16,
    minHeight: 56,
  },
  footer: {
    textAlign: 'center',
    marginTop: 16,
    fontSize: 13,
    color: Colors.gray400,
    letterSpacing: 0.2,
  },
});
