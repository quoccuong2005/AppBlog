import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Video, { ViewType } from 'react-native-video';
import { colors } from '../theme';

const introSource = { uri: require('../assets/devlog-intro.mp4') };
const introTimeoutMs = 7000;
const introBackground = '#F9F7FD';

export function StartupIntro({ onFinish }: { onFinish: () => void }) {
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(onFinish, introTimeoutMs);
    return () => clearTimeout(timeout);
  }, [onFinish]);

  return (
    <View style={styles.screen}>
      <Video
        source={introSource}
        style={StyleSheet.absoluteFill}
        resizeMode="contain"
        viewType={ViewType.TEXTURE}
        muted
        disableFocus
        disableAudioSessionManagement
        onReadyForDisplay={() => setVideoReady(true)}
        onEnd={onFinish}
        onError={onFinish}
      />
      {!videoReady && (
        <View pointerEvents="none" style={styles.placeholder}>
          <Image
            accessible={false}
            source={require('../assets/devlog-icon.png')}
            style={styles.mark}
          />
        </View>
      )}
      <SafeAreaView edges={['right', 'bottom']} style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bỏ qua intro"
          onPress={onFinish}
          style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
        >
          <Text style={styles.skipLabel}>Bỏ qua</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: introBackground },
  placeholder: {
    ...StyleSheet.absoluteFill,
    backgroundColor: introBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { width: 72, height: 72, borderRadius: 36 },
  actions: { position: 'absolute', right: 18, bottom: 18 },
  skip: {
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 18,
    justifyContent: 'center',
    backgroundColor: colors.lavender,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pressed: { opacity: 0.75 },
  skipLabel: { color: colors.accentDark, fontSize: 14, fontWeight: '700' },
});
