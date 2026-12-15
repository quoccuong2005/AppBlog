// [TV2] Đồng bộ danh sách bài viết giữa các màn hình.
// Màn nào làm thay đổi bài viết (admin ghim/ẩn/xoá/duyệt...) gọi invalidateFeed().
// Màn danh sách dùng useReloadOnFeedChange(reload): khi quay lại, nếu feed đã thay đổi
// kể từ lần trước thì tải lại; nếu không thì giữ nguyên (không mất vị trí cuộn).
import { useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';

let feedVersion = 0;

export function invalidateFeed() {
  feedVersion += 1;
}

export function getFeedVersion() {
  return feedVersion;
}

export function useReloadOnFeedChange(reload: () => void) {
  const seen = useRef(feedVersion);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  useFocusEffect(
    useCallback(() => {
      if (seen.current === feedVersion) {
        return;
      }
      seen.current = feedVersion;
      reloadRef.current();
    }, []),
  );

  // Màn hình tự thay đổi feed và đã cập nhật tại chỗ -> đánh dấu đã thấy để khỏi tải lại thừa.
  return useCallback(() => {
    seen.current = feedVersion;
  }, []);
}
