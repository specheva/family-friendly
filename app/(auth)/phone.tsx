import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { Colors, Spacing, BorderRadius } from '@/constants/Colors';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext';

type Step = 'phone' | 'code';

export default function PhoneAuthScreen() {
  const router = useRouter();
  const { sendCode, confirmCode, hasSeenOnboarding } = useAuth();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<FirebaseAuthTypes.ConfirmationResult | null>(null);

  const codeRefs = useRef<(TextInput | null)[]>([]);
  const phoneRef = useRef<TextInput>(null);

  const formatPhone = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  };

  const phoneDigits = phone.replace(/\D/g, '');

  const handleSendCode = async () => {
    if (phoneDigits.length !== 10) {
      setError('Enter a valid 10-digit phone number');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const result = await sendCode(`+1${phoneDigits}`);
      setConfirmation(result);
      setStep('code');
    } catch (e: any) {
      const errorCode = e?.code;
      if (errorCode === 'auth/too-many-requests') {
        setError('Too many attempts. Please wait a few minutes.');
      } else if (errorCode === 'auth/invalid-phone-number') {
        setError('That number doesn\'t look right. Please check it.');
      } else {
        setError('Couldn\'t send code. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCodeChange = (value: string, index: number) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const updated = [...code];
    updated[index] = digit;
    setCode(updated);
    if (digit && index < 5) {
      codeRefs.current[index + 1]?.focus();
    }
  };

  const handleCodeKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !code[index] && index > 0) {
      codeRefs.current[index - 1]?.focus();
      const updated = [...code];
      updated[index - 1] = '';
      setCode(updated);
    }
  };

  const handleVerify = async () => {
    const fullCode = code.join('');
    if (fullCode.length !== 6) {
      setError('Enter all 6 digits');
      return;
    }
    if (!confirmation) {
      setError('Something went wrong. Please go back and try again.');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      await confirmCode(confirmation, fullCode);
      if (hasSeenOnboarding) {
        router.replace('/(setup)/role-select');
      } else {
        router.replace('/(onboarding)');
      }
    } catch (e: any) {
      setError(e.message ?? 'Verification failed.');
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setCode(['', '', '', '', '', '']);
    setError('');
    setIsLoading(true);
    try {
      const result = await sendCode(`+1${phoneDigits}`);
      setConfirmation(result);
      Alert.alert('New code sent', `Check your messages at ${phone}`);
    } catch {
      setError('Couldn\'t resend. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.container}>
        {/* Back / step indicator */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => {
              if (step === 'code') {
                setStep('phone');
                setCode(['', '', '', '', '', '']);
                setError('');
              } else {
                router.back();
              }
            }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={styles.backText}>
              {step === 'code' ? 'Change number' : 'Back'}
            </Text>
          </TouchableOpacity>
          <Text style={styles.stepIndicator}>
            {step === 'phone' ? 'Step 1 of 2' : 'Step 2 of 2'}
          </Text>
        </View>

        {step === 'phone' ? (
          <View style={styles.content}>
            <Text style={styles.title}>What's your number?</Text>
            <Text style={styles.subtitle}>
              We'll text you a verification code.{'\n'}No passwords, ever.
            </Text>

            {/* Phone input — single clean field */}
            <View style={styles.phoneField}>
              <Text style={styles.phonePrefix}>+1</Text>
              <TextInput
                ref={phoneRef}
                style={styles.phoneInput}
                placeholder="(555) 000-0000"
                placeholderTextColor={Colors.gray400}
                value={phone}
                onChangeText={(t) => { setPhone(formatPhone(t)); setError(''); }}
                keyboardType="phone-pad"
                autoFocus
                maxLength={14}
              />
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.ctaArea}>
              <Button
                title="Send Code"
                onPress={handleSendCode}
                loading={isLoading}
                disabled={phoneDigits.length < 10}
                style={styles.ctaButton}
              />
            </View>

            <Text style={styles.legal}>
              By continuing, you agree to our Terms of Service{'\n'}and Privacy Policy
            </Text>
          </View>
        ) : (
          <View style={styles.content}>
            <Text style={styles.title}>Verify your number</Text>
            <Text style={styles.subtitle}>
              Enter the 6-digit code sent to{'\n'}
              <Text style={styles.phoneHighlight}>{phone}</Text>
            </Text>

            <View style={styles.codeRow}>
              {code.map((digit, i) => (
                <TextInput
                  key={i}
                  ref={(ref) => { codeRefs.current[i] = ref; }}
                  style={[
                    styles.codeInput,
                    digit ? styles.codeInputFilled : null,
                    error ? styles.codeInputError : null,
                  ]}
                  value={digit}
                  onChangeText={(v) => handleCodeChange(v, i)}
                  onKeyPress={({ nativeEvent }) => handleCodeKeyPress(nativeEvent.key, i)}
                  keyboardType="number-pad"
                  maxLength={1}
                  autoFocus={i === 0}
                  selectTextOnFocus
                />
              ))}
            </View>
            {error ? <Text style={styles.errorCenter}>{error}</Text> : null}

            <View style={styles.ctaArea}>
              <Button
                title="Verify"
                onPress={handleVerify}
                loading={isLoading}
                disabled={code.join('').length < 6}
                style={styles.ctaButton}
              />
            </View>

            <TouchableOpacity
              onPress={handleResend}
              disabled={isLoading}
              style={styles.resendButton}
            >
              <Text style={styles.resendText}>Didn't get a code? Resend</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  container: {
    flex: 1,
    paddingHorizontal: 28,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 64,
    marginBottom: 8,
  },
  backText: {
    fontSize: 16,
    color: Colors.blue500,
    fontWeight: '500',
  },
  stepIndicator: {
    fontSize: 13,
    color: Colors.gray400,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  content: {
    flex: 1,
    paddingTop: 32,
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
    lineHeight: 24,
    marginBottom: 36,
  },
  phoneField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray100,
    borderRadius: 14,
    paddingHorizontal: 18,
    height: 60,
  },
  phonePrefix: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.gray800,
    marginRight: 10,
  },
  phoneInput: {
    flex: 1,
    fontSize: 18,
    color: Colors.black,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  error: {
    fontSize: 14,
    color: Colors.error,
    marginTop: 10,
  },
  errorCenter: {
    fontSize: 14,
    color: Colors.error,
    textAlign: 'center',
    marginTop: 12,
  },
  ctaArea: {
    marginTop: 28,
  },
  ctaButton: {
    borderRadius: 16,
    minHeight: 56,
  },
  legal: {
    fontSize: 13,
    color: Colors.gray400,
    textAlign: 'center',
    marginTop: 24,
    lineHeight: 20,
  },
  phoneHighlight: {
    fontWeight: '700',
    color: Colors.blue900,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  codeInput: {
    width: 50,
    height: 60,
    borderRadius: 14,
    backgroundColor: Colors.gray100,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    color: Colors.blue900,
  },
  codeInputFilled: {
    backgroundColor: Colors.blue500 + '12',
  },
  codeInputError: {
    backgroundColor: Colors.error + '10',
  },
  resendButton: {
    alignSelf: 'center',
    marginTop: 24,
    padding: 8,
  },
  resendText: {
    fontSize: 15,
    color: Colors.blue500,
    fontWeight: '500',
  },
});
