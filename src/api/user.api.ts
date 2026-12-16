import { apiClient, publicClient } from './client';
import { record, responseData } from './models';

export interface ProfileFields {
  name: string;
  bio: string;
  avatar?: string;
}

export interface PublicProfile {
  name: string;
  avatar: string | null;
  bio: string | null;
}

export const userApi = {
  async getPublicProfile(
    id: number,
    signal?: AbortSignal,
  ): Promise<PublicProfile> {
    const { data } = await publicClient.get(`/users/${id}`, { signal });
    const payload = record(responseData(data));
    const user = record(payload.user ?? payload);
    if (
      String(user.id) !== String(id) ||
      typeof user.name !== 'string' ||
      !user.name.trim()
    ) {
      throw new Error('Không đọc được hồ sơ tác giả.');
    }
    return {
      name: user.name,
      avatar: typeof user.avatar === 'string' ? user.avatar : null,
      bio: typeof user.bio === 'string' ? user.bio.trim() : null,
    };
  },
  async updateProfile(profile: ProfileFields) {
    await apiClient.patch('/users/me', profile);
  },
  async changePassword(currentPassword: string, newPassword: string) {
    await apiClient.patch('/users/me/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },
};
