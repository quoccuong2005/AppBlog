export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  post_count: number;
}

export interface Post {
  id: number;
  title: string;
  content: string;
  category_id: number;
  thumbnail: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'hidden';
  author_id: number;
  reject_reason: string | null;
  comment_locked: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreatePostPayload {
  title: string;
  content: string;
  category_id: number;
  thumbnail?: string | null;
}

export type UpdatePostPayload = Partial<CreatePostPayload>;
export type MyPostStatus = NonNullable<Post['status']>;
