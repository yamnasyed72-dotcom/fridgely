import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';

const DIETARY_OPTIONS = [
  'Vegetarian',
  'Vegan',
  'Halal',
  'Keto',
  'Gluten-Free',
] as const;

const ALLERGY_OPTIONS = ['Nuts', 'Dairy', 'Eggs', 'Seafood'] as const;

const THEME_OPTIONS = ['Light', 'Dark', 'System'] as const;
type ThemeChoice = (typeof THEME_OPTIONS)[number];

function getInitials(fullName?: string): string {
  if (!fullName || !fullName.trim()) return 'YB';
  const parts = fullName.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default function ProfileScreen() {
  const app = useApp();
  const { colors, user, theme, isDark, toggleTheme, logout } = app;
  const systemScheme = useColorScheme();
  const router = useRouter();

  const [dietaryPrefs, setDietaryPrefs] = useState<string[]>(['Halal']);
  const [allergies, setAllergies] = useState<string[]>(['Nuts']);
  const [expiryReminders, setExpiryReminders] = useState<boolean>(true);
  const [selectedTheme, setSelectedTheme] = useState<ThemeChoice>(
    theme === 'dark' ? 'Dark' : 'Light'
  );

  useEffect(() => {
    if (selectedTheme !== 'System') {
      setSelectedTheme(isDark ? 'Dark' : 'Light');
    }
  }, [isDark, selectedTheme]);

  const displayName = user?.fullName || 'Syeda Yamna Batool';
  const displayEmail = user?.email || 'demo@fridgely.app';
  const onPrimaryText = isDark ? '#121212' : '#FFFFFF';

  function toggleListValue(
    list: string[],
    value: string,
    setter: (next: string[]) => void
  ) {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  }

  async function handleThemeSelect(choice: ThemeChoice) {
    setSelectedTheme(choice);

    const maybeContext = app as unknown as {
      setThemeMode?: (mode: 'light' | 'dark' | 'system') => Promise<void> | void;
    };

    if (maybeContext.setThemeMode) {
      await maybeContext.setThemeMode(
        choice.toLowerCase() as 'light' | 'dark' | 'system'
      );
      return;
    }

    if (choice === 'Dark' && !isDark) {
      await toggleTheme();
    } else if (choice === 'Light' && isDark) {
      await toggleTheme();
    } else if (choice === 'System') {
      const targetDark = systemScheme === 'dark';
      if (targetDark !== isDark) {
        await toggleTheme();
      }
    }
  }

  function handleLogout() {
    Alert.alert('Logout', 'Do you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/');
        },
      },
    ]);
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account and local profile data?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/');
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>Profile</Text>

        <View
          style={[
            styles.profileCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={[styles.avatarText, { color: onPrimaryText }]}>
              {getInitials(displayName)}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.userName, { color: colors.text }]}>
              {displayName}
            </Text>
            <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
              {displayEmail}
            </Text>
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Dietary preferences
          </Text>
          <View style={styles.chipsWrap}>
            {DIETARY_OPTIONS.map((option) => {
              const active = dietaryPrefs.includes(option);
              return (
                <TouchableOpacity
                  key={option}
                  onPress={() =>
                    toggleListValue(dietaryPrefs, option, setDietaryPrefs)
                  }
                  style={[
                    styles.choiceChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      { color: active ? onPrimaryText : colors.text },
                    ]}
                  >
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Allergies
          </Text>
          <View style={styles.chipsWrap}>
            {ALLERGY_OPTIONS.map((option) => {
              const active = allergies.includes(option);
              return (
                <TouchableOpacity
                  key={option}
                  onPress={() => toggleListValue(allergies, option, setAllergies)}
                  style={[
                    styles.choiceChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      { color: active ? onPrimaryText : colors.text },
                    ]}
                  >
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setExpiryReminders((prev) => !prev)}
          style={[
            styles.reminderCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.reminderLabel, { color: colors.text }]}>
            Expiry reminders
          </Text>
          <View
            style={[
              styles.reminderBox,
              {
                borderColor: expiryReminders ? colors.primary : colors.border,
                backgroundColor: expiryReminders ? colors.primary : 'transparent',
              },
            ]}
          >
            {expiryReminders ? (
              <Ionicons name="checkmark" size={15} color={onPrimaryText} />
            ) : null}
          </View>
        </TouchableOpacity>

        <View
          style={[
            styles.themeCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.themeTitle, { color: colors.text }]}>Theme</Text>
          <View style={styles.themeRow}>
            {THEME_OPTIONS.map((mode) => {
              const active = selectedTheme === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  onPress={() => handleThemeSelect(mode)}
                  style={[
                    styles.themeChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      { color: active ? onPrimaryText : colors.text },
                    ]}
                  >
                    {mode}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={[styles.logoutBtn, { backgroundColor: colors.primary }]}
            onPress={handleLogout}
          >
            <Text style={[styles.logoutText, { color: onPrimaryText }]}>
              Logout
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.deleteAccountBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.expiredText,
              },
            ]}
            onPress={handleDeleteAccount}
          >
            <Text
              style={[styles.deleteAccountText, { color: colors.expiredText }]}
            >
              Delete Account
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '800' },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '800' },
  profileInfo: { flex: 1 },
  userName: { fontSize: 17, fontWeight: '800' },
  userEmail: { fontSize: 13, marginTop: 2 },
  sectionBlock: { gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  choiceChipText: { fontSize: 13, fontWeight: '600' },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  reminderLabel: { fontSize: 15, fontWeight: '700' },
  reminderBox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  themeTitle: { fontSize: 15, fontWeight: '700' },
  themeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  themeChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  bottomActions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  logoutBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: { fontSize: 14, fontWeight: '700' },
  deleteAccountBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteAccountText: { fontSize: 14, fontWeight: '700' },
});