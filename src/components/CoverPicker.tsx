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
    <View style={[styles.root, value ? styles.rootFull : null]}>
      {value ? (
        <>
          <View>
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gỡ ảnh"
              accessibilityHint="Bỏ ảnh bìa khỏi bài viết"
              disabled={disabled || busy}
              hitSlop={8}
              onPress={() => {
                setPickError('');
                onChange(null);
              }}
              style={({ pressed }) => [
                styles.remove,
                (pressed || disabled || busy) && styles.pressed,
              ]}
            >
              <Icon name="x" size={14} color="#FFFFFF" />
            </Pressable>
          </View>
          <View style={styles.actions}>
            <TextButton
              label="Đổi ảnh"
              icon="image"
              onPress={choose}
              disabled={disabled || busy}
            />
          </View>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chọn ảnh bìa"
          accessibilityHint="Không bắt buộc. JPG, PNG hoặc WebP, dưới 4 MB."
          accessibilityState={{ disabled: disabled || busy, busy }}
          disabled={disabled || busy}
          onPress={choose}
          hitSlop={6}
          style={({ pressed }) => [
            styles.add,
            !!message && styles.addError,
            pressed && styles.pressed,
          ]}
        >
          <Icon name="image" size={20} color={ev.muted} />
          <Text style={styles.addText}>Ảnh bìa</Text>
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
  root: { gap: 6, flexShrink: 1 },
  rootFull: { width: '100%' },
  preview: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#D1D1D6',
    backgroundColor: ev.neutralBg,
  },
  // Round dark "x" on the cover's corner, like removing an attachment.
  remove: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  actions: { flexDirection: 'row', gap: 20 },
  add: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    alignSelf: 'flex-start',
  },
  addError: { borderColor: ev.danger },
  addText: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: ev.ink },
  pressed: { opacity: 0.6 },
  error: { ...StyleSheet.flatten(text.caption), color: ev.danger },
});
