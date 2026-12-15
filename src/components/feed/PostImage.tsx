// [TV2] Ảnh bìa bài viết: ẩn khung lỗi, hiện màu nền khi ảnh hỏng.
import React, { useState } from 'react';
import { Image, View, type ImageStyle, type StyleProp } from 'react-native';
import { colors } from '../../theme';

export function isImageUrl(uri: string | null | undefined): uri is string {
  return !!uri && /^https?:\/\//i.test(uri);
}

export function PostImage({
  uri,
  style,
}: {
  uri: string | null;
  style: StyleProp<ImageStyle>;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!isImageUrl(uri) || failed === uri) {
    return <View style={[style, { backgroundColor: colors.lavender }]} />;
  }
  return (
    <Image
      accessible={false}
      source={{ uri }}
      onError={() => setFailed(uri)}
      style={[style, { backgroundColor: colors.lavender }]}
    />
  );
}
