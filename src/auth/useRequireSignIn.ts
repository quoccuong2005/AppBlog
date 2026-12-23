import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParams } from '../navigation/types';
import { useAuth } from './AuthContext';

/**
 * Guests can read everything; actions that save data need an account.
 * Returns a guard: true when signed in, otherwise it opens the sign-in sheet
 * with `reason` and returns false. After signing in the sheet closes and the
 * reader is back where they were.
 */
export function useRequireSignIn() {
  const { state } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  const signedIn = state.status === 'signedIn';
  return useCallback(
    (reason: string) => {
      if (signedIn) {
        return true;
      }
      navigation.navigate('Auth', { screen: 'Login', params: { reason } });
      return false;
    },
    [navigation, signedIn],
  );
}
