export const APP_DATA_MODE = 'production' as 'mock' | 'production';
export const MOCK_API_URL = 'http://localhost:4000/api';
export const PRODUCTION_API_URL = 'https://blogbackend-weld.vercel.app/api';
export const API_URL =
  APP_DATA_MODE === 'mock' ? MOCK_API_URL : PRODUCTION_API_URL;

export const MOCK_SOCKET_URL = 'http://localhost:4000';
export const PRODUCTION_SOCKET_URL = 'https://blogbackend-weld.vercel.app';
export const SOCKET_URL =
  APP_DATA_MODE === 'mock' ? MOCK_SOCKET_URL : PRODUCTION_SOCKET_URL;

export const BLOG_URL = 'https://blog-lac-six-10.vercel.app';
