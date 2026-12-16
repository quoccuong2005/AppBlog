import { apiClient } from './client';

export interface ProfileFields {
  name: string;
  bio: string;
  avatar?: string;
}

export const userApi = {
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
