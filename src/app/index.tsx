import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { loginSchema, registerSchema } from '../utils/validation';

export default function AuthScreen() {
  const { colors, login, register, continueDemoMode } = useApp();
  const onPrimaryColor =
    (colors as { onPrimary?: string }).onPrimary ?? '#111111';
  const router = useRouter();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('you@gmail.com');
  const [password, setPassword] = useState('Fridgely@123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError(null);

    if (isRegisterMode) {
      const parsed = registerSchema.safeParse({ fullName, email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Please check registration fields.');
        return;
      }
      setSubmitting(true);
      const res = await register(parsed.data.fullName, parsed.data.email, parsed.data.password);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error ?? 'Could not create account.');
        return;
      }
      router.replace('/(tabs)');
    } else {
      const parsed = loginSchema.safeParse({ email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Please check email and password.');
        return;
      }
      setSubmitting(true);
      const res = await login(parsed.data.email, parsed.data.password);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error ?? 'Login failed.');
        return;
      }
      router.replace('/(tabs)');
    }
  };

  const handleDemo = async () => {
    setSubmitting(true);
    await continueDemoMode();
    setSubmitting(false);
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandBlock}>
          <View style={[styles.logoBadge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.logoLetter, { color: onPrimaryColor }]}>F</Text>
          </View>
          <Text style={[styles.appName, { color: colors.text }]}>Fridgely</Text>
          <Text style={[styles.tagline, { color: colors.textSecondary }]}>
            Cook smart. Waste less.
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {isRegisterMode ? 'Create your account' : 'Welcome back'}
          </Text>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: colors.expiredBg }]}>
              <Ionicons name="alert-circle" size={16} color={colors.expiredText} />
              <Text style={[styles.errorText, { color: colors.expiredText }]}>
                {error}
              </Text>
            </View>
          ) : null}

          {isRegisterMode ? (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Full Name
              </Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="e.g., Syeda Yamna Batool"
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              />
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@gmail.com"
              placeholderTextColor={colors.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Password
            </Text>
            <View
              style={[
                styles.passwordWrapper,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                style={[styles.passwordInput, { color: colors.text }]}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.showBtn}
              >
                <Text style={[styles.showText, { color: colors.primary }]}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1 },
            ]}
          >
            <Text style={[styles.primaryBtnText, { color: onPrimaryColor }]}>
              {submitting
                ? 'Please wait...'
                : isRegisterMode
                  ? 'Create Account'
                  : 'Login'}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleDemo}
            disabled={submitting}
            style={[
              styles.demoBtn,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.demoBtnText, { color: colors.text }]}>
              Continue with Demo Mode
            </Text>
          </Pressable>
          <Text style={[styles.demoHint, { color: colors.textSecondary }]}>
            Try the app offline with sample data (no account required)
          </Text>

          <Pressable
            onPress={() => {
              setError(null);
              setIsRegisterMode((prev) => !prev);
            }}
            style={styles.switchLink}
          >
            <Text style={[styles.switchText, { color: colors.textSecondary }]}>
              {isRegisterMode ? 'Already have an account? ' : 'New here? '}
              <Text style={{ color: colors.primary, fontWeight: '700' }}>
                {isRegisterMode ? 'Login' : 'Create account'}
              </Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 32,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  logoLetter: {
    fontSize: 24,
    fontWeight: '800',
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 14,
    marginTop: 4,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
  },
  showBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  showText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    marginTop: 4,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  demoBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  demoBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  demoHint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: -6,
  },
  switchLink: {
    alignItems: 'center',
    paddingTop: 4,
  },
  switchText: {
    fontSize: 13,
  },
});