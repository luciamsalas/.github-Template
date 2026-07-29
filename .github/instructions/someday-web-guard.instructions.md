---
description: "Use for Someday UI code that may run on web, especially native-only modules."
name: "Someday Web Guard"
applyTo:
  - "src/**/*.tsx"
  - "src/**/*.ts"
---

# Someday — Web Guard Rules

React Native code in Someday also runs in the browser via Expo web. Native-only modules must be guarded.

## Native module guard list

Before using these modules, check `Platform.OS === 'web'` and provide a fallback:

- `expo-sharing` / `Share.share`
- `expo-notifications`
- `expo-image-picker` (when saving to the native library)
- Any future native-only Expo API

## Required fallback for share on web

```tsx
import { Platform, Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard'; // or navigator.clipboard

async function shareOrCopyInvite(message: string) {
  if (Platform.OS === 'web') {
    await Clipboard.setStringAsync(message); // or navigator.clipboard.writeText(message)
    Alert.alert(t('groups.inviteCopied'));
    return;
  }
  await Share.share({ message });
}
```

## Rules

1. Do not call a native-only API unconditionally in a component that renders on web.
2. Fallbacks must be i18n-compliant: use `t()` for any text shown to the user.
3. If no fallback exists, render a disabled state or informational message instead of throwing.
