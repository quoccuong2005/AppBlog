import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Video, { ViewType } from 'react-native-video';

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
});
