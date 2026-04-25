import { Stack } from 'expo-router';

export default function SetupLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="role-select" />
      <Stack.Screen name="parent-profile" />
      <Stack.Screen name="sitter-profile" />
    </Stack>
  );
}
