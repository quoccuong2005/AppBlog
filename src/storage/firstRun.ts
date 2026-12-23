import * as Keychain from 'react-native-keychain';

/**
 * Remembers on this device that the first-run welcome (3-step intro and the
 * start screen) has been seen, so it shows only once. The flag holds no
 * account data; it sits in its own keychain service, apart from the session.
 */
const SERVICE = 'com.appblog.firstRun';

export async function hasSeenWelcome(): Promise<boolean> {
  try {
    return Boolean(await Keychain.getGenericPassword({ service: SERVICE }));
  } catch {
    // If the keychain cannot be read, open the app normally rather than
    // showing the welcome on every launch.
    return true;
  }
}

export async function markWelcomeSeen(): Promise<void> {
  try {
    await Keychain.setGenericPassword('welcome', 'seen', {
      service: SERVICE,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  } catch {
    // Not saved: the welcome shows again next launch, nothing else breaks.
  }
}
