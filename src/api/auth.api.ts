import { apiClient, publicClient } from './client';
import { parseTokens, parseUser } from './models';

export const authApi = {
  async login(email: string, password: string) {
    const { data } = await publicClient.post('/auth/login', {
      email,
      password,
    });
    return parseTokens(data);
  },
  async logout(refreshToken: string) {
    await publicClient.post('/auth/logout', { refresh_token: refreshToken });
  },
  async me() {
    const { data } = await apiClient.get('/auth/me');
    return parseUser(data);
  },
  async register(name: string, email: string, password: string) {
    await publicClient.post('/auth/register', { name, email, password });
  },
  async verifyEmail(email: string, otp: string) {
    await publicClient.post('/auth/verify-email', { email, otp });
  },
  async resendOtp(email: string) {
    await publicClient.post('/auth/resend-otp', { email });
  },
  async forgotPassword(email: string) {
    await publicClient.post('/auth/forgot-password', { email });
  },
  async resetPassword(token: string, newPassword: string) {
    await publicClient.post('/auth/reset-password', {
      token,
      new_password: newPassword,
    });
  },
};
