import * as SecureStore from 'expo-secure-store';

const WELCOME_DONE_KEY = 'stylo.welcome-done';

/** Device-only flags. SecureStore has no web implementation, so failures fall back to defaults. */
export async function loadWelcomeDone(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(WELCOME_DONE_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function saveWelcomeDone(): Promise<void> {
  try {
    await SecureStore.setItemAsync(WELCOME_DONE_KEY, '1');
  } catch {
    // Not persisted (web): the sign-in screen shows again on the next launch.
  }
}
