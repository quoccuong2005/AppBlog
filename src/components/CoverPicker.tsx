// [TV3] Cover image chosen from the photo library. Remote covers (existing
// posts) are shown as-is; a newly picked photo stays local until the form
// submits and uploads it (see PostForm).
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import type { LocalImage } from '../api/upload.api';
import { ev, text } from '../design/tokens';
import { PostImage } from './feed/PostImage';
import { Icon, TextButton } from './ui';

export type Cover =
  | { kind: 'remote'; url: string }
  | { kind: 'local'; image: LocalImage; uploadedUrl?: string };

export const COVER_MAX_BYTES = 4 * 1024 * 1024;
const COVER_TYPE_ERROR = 'Vui lòng chọn ảnh JPG, PNG hoặc WebP.';
const COVER_SIZE_ERROR = 'Ảnh quá lớn. Vui lòng chọn ảnh dưới 4 MB.';
const PICKER_ERROR = 'Không thể mở thư viện ảnh. Vui lòng thử lại.';

/** Opens the library; resolves null on cancel, throws a user-facing message on failure. */
export async function pickCover(): Promise<LocalImage | null> {
  const result = await launchImageLibrary({
    mediaType: 'photo',
    selectionLimit: 1,
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 0.8,
    assetRepresentationMode: 'compatible',
  });
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    throw new Error(PICKER_ERROR);
  }
  const photo = result.assets?.[0];
  // iOS reports re-encoded JPEGs as image/jpg; normalise to the standard type.
  const type = photo?.type?.toLowerCase().replace('image/jpg', 'image/jpeg');
  if (!photo?.uri || !type || !/^image\/(jpeg|png|webp)$/.test(type)) {
    throw new Error(COVER_TYPE_ERROR);
  }
  if (photo.fileSize && photo.fileSize > COVER_MAX_BYTES) {
    throw new Error(COVER_SIZE_ERROR);
  }
  const extension = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
  return {
    uri: photo.uri,
    type,
    fileName: photo.fileName || `cover.${extension}`,
  };
}

export function CoverPicker({
  value,
  onChange,
  disabled = false,
  error,
}: {
  value: Cover | null;
  onChange: (cover: Cover | null) => void;
  disabled?: boolean;
  error?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [pickError, setPickError] = useState('');
  const message = pickError || error;

  async function choose() {
    if (disabled || busy) {
      return;
    }
    setBusy(true);
    setPickError('');
    try {
      const image = await pickCover();
      if (image) {
        onChange({ kind: 'local', image });
      }
    } catch (failure) {
      setPickError(failure instanceof Error ? failure.message : PICKER_ERROR);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.root}>
      <Text style={styles.label}>Ảnh bìa</Text>
      {value ? (
        <>
          {value.kind === 'local' ? (
            <Image
              source={{ uri: value.image.uri }}
              style={styles.preview}
              accessibilityIgnoresInvertColors
              accessible
              accessibilityLabel="Ảnh bìa đã chọn"
            />
          ) : (
            <PostImage uri={value.url} style={styles.preview} />
          )}
          <View style={styles.actions}>
            <TextButton
              label="Đổi ảnh"
              icon="image"
              onPress={choose}
              disabled={disabled || busy}
            />
            <TextButton
              label="Gỡ ảnh"
              icon="trash-2"
              tone="danger"
              onPress={() => {
                setPickError('');
                onChange(null);
              }}
              disabled={disabled || busy}
            />
          </View>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chọn ảnh bìa"
          accessibilityHint="Mở thư viện ảnh trên máy"
          accessibilityState={{ disabled: disabled || busy, busy }}
          disabled={disabled || busy}
          onPress={choose}
          style={({ pressed }) => [
            styles.empty,
            !!message && styles.emptyError,
            pressed && styles.pressed,
          ]}
        >
          <Icon name="image" size={24} color={ev.accent} />
          <Text style={styles.emptyTitle}>Chọn ảnh bìa</Text>
          <Text style={styles.caption}>
            Không bắt buộc. JPG, PNG hoặc WebP, dưới 4 MB.
          </Text>
        </Pressable>
      )}
      {message ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: ev.ink },
  preview: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    backgroundColor: ev.neutralBg,
  },
  actions: { flexDirection: 'row', gap: 20 },
  empty: {
    minHeight: 132,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: ev.controlBorder,
    backgroundColor: ev.subtleSurface,
  },
  emptyError: { borderColor: ev.danger },
  pressed: { opacity: 0.6 },
  emptyTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    color: ev.accent,
  },
  caption: {
    ...StyleSheet.flatten(text.caption),
    color: ev.muted,
    textAlign: 'center',
  },
  error: { ...StyleSheet.flatten(text.caption), color: ev.danger },
});
