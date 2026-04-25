import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing } from '@/constants/Colors';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext';

const { width } = Dimensions.get('window');

// Benefit-focused copy, not feature descriptions.
// Each slide answers "What's in it for me?"
const slides = [
  {
    id: '1',
    visual: '1',
    headline: 'Your sitters,\nyour rules',
    body: 'Build a personal roster of babysitters you already know and trust. No strangers, no algorithms.',
    accent: Colors.coral,
  },
  {
    id: '2',
    visual: '2',
    headline: 'Borrow your\nneighbor\'s sitter',
    body: 'Share your roster with nearby families. When a friend vouches for a sitter, you can add them to your list instantly.',
    accent: Colors.blue500,
  },
  {
    id: '3',
    visual: '3',
    headline: 'Need someone\ntonight?',
    body: 'Send one alert and every sitter on your roster (plus your neighbors\' sitters) gets notified instantly.',
    accent: Colors.green,
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding } = useAuth();
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    setCurrentIndex(index);
  };

  const handleNext = async () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      await completeOnboarding();
      router.replace('/(setup)/role-select');
    }
  };

  const handleSkip = async () => {
    await completeOnboarding();
    router.replace('/(setup)/role-select');
  };

  const isLast = currentIndex === slides.length - 1;
  const slide = slides[currentIndex];

  return (
    <View style={styles.container}>
      {/* Top bar — skip always available */}
      <View style={styles.topBar}>
        <View style={styles.progressTrack}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={[
                styles.progressSegment,
                i <= currentIndex && { backgroundColor: slide.accent },
              ]}
            />
          ))}
        </View>
        {!isLast && (
          <TouchableOpacity onPress={handleSkip} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            {/* Large visual area */}
            <View style={[styles.visualArea, { backgroundColor: item.accent + '10' }]}>
              <View style={[styles.visualCircle, { backgroundColor: item.accent + '20' }]}>
                <Text style={[styles.visualNumber, { color: item.accent }]}>{item.visual}</Text>
              </View>
            </View>

            {/* Copy — below fold, clean hierarchy */}
            <View style={styles.copyArea}>
              <Text style={styles.headline}>{item.headline}</Text>
              <Text style={styles.body}>{item.body}</Text>
            </View>
          </View>
        )}
      />

      {/* Bottom CTA */}
      <View style={styles.bottomArea}>
        <Button
          title={isLast ? 'Get Started' : 'Continue'}
          onPress={handleNext}
          style={{ ...styles.ctaButton, backgroundColor: slide.accent }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 64,
    paddingHorizontal: 28,
    gap: 16,
  },
  progressTrack: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.gray200,
  },
  skipText: {
    fontSize: 15,
    color: Colors.gray400,
    fontWeight: '500',
  },
  slide: {
    width,
    flex: 1,
  },
  visualArea: {
    flex: 1,
    marginHorizontal: 28,
    marginTop: 24,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visualCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visualNumber: {
    fontSize: 48,
    fontWeight: '800',
  },
  copyArea: {
    paddingHorizontal: 28,
    paddingTop: 32,
  },
  headline: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.blue900,
    letterSpacing: -0.5,
    lineHeight: 38,
    marginBottom: 12,
  },
  body: {
    fontSize: 17,
    color: Colors.gray600,
    lineHeight: 26,
  },
  bottomArea: {
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 48,
  },
  ctaButton: {
    borderRadius: 16,
    minHeight: 56,
  },
});
