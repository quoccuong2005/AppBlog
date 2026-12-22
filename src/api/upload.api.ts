// [TV3] Cover image upload. Contract proposed to Backend in
// docs/BACKEND_REQUEST_IMAGE_UPLOAD.md: POST /uploads/image (multipart, field
// `image`) -> 201 { url }. Posts still receive `thumbnail` as an https URL.
import { apiClient, statusOf } from './client';
import { record } from './models';

export interface LocalImage {
  uri: string;
  type: string;
  fileName: string;
}

export const UPLOAD_UNSUPPORTED = 'Máy chủ chưa hỗ trợ tải ảnh bìa.';
export const UPLOAD_TOO_LARGE = 'Ảnh quá lớn. Vui lòng chọn ảnh dưới 4 MB.';

export function parseUploadedUrl(data: unknown): string {
  const payload = record(data);
  const nested = payload.data === undefined ? null : record(payload.data);
  const url = payload.url ?? nested?.url;
  if (typeof url !== 'string' || !/^https:\/\/\S+$/i.test(url)) {
    throw new Error('Máy chủ trả về địa chỉ ảnh không hợp lệ.');
  }
  return url;
}

export const uploadApi = {
  async image(image: LocalImage, signal?: AbortSignal): Promise<string> {
    const form = new FormData();
    // React Native's FormData takes a { uri, name, type } file descriptor.
    form.append('image', {
      uri: image.uri,
      name: image.fileName,
      type: image.type,
    } as unknown as Blob);
    try {
      const { data } = await apiClient.post('/uploads/image', form, {
        signal,
        timeout: 60000,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return parseUploadedUrl(data);
    } catch (failure) {
      const status = statusOf(failure);
      if (status === 404 || status === 405) {
        throw new Error(UPLOAD_UNSUPPORTED);
      }
      if (status === 413) {
        throw new Error(UPLOAD_TOO_LARGE);
      }
      throw failure;
    }
  },
};
