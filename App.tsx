import React, { useCallback, useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/auth/AuthContext';
import { StartupIntro } from './src/components/StartupIntro';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const finishIntro = useCallback(() => setShowIntro(false), []);

  return (
    <SafeAreaProvider>
      <StatusBar hidden={showIntro} barStyle="dark-content" />
      <AuthProvider>
        {showIntro ? (
          <StartupIntro onFinish={finishIntro} />
        ) : (
          <RootNavigator />
        )}
      </AuthProvider>
    </SafeAreaProvider>
  );
}
