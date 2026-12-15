export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  post_count: number;
}

export type PostStatus = 'pending' | 'approved' | 'rejected' | 'hidden';

export interface PostSummary {
  id: number;
  title: string;
  slug?: string;
  content?: string;
  category_id?: number;
  category_name?: string | null;
  thumbnail: string | null;
  status: PostStatus;
  author_id?: number;
  reject_reason?: string | null;
  comment_locked?: boolean;
  view_count?: number;
  is_pinned?: boolean;
  comment_count?: number;
  created_at: string;
  updated_at?: string;
}

export interface PostMutationResult {
  id: number;
  title: string;
  slug?: string;
  status: PostStatus;
  content?: string;
  category_id?: number;
  thumbnail?: string | null;
  author_id?: number;
  reject_reason?: string | null;
  comment_locked?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PostDetail {
  id: number;
  title: string;
  content: string;
  category_id: number;
  thumbnail: string | null;
  status: PostStatus;
  reject_reason: string | null;
  author_id?: number;
  comment_locked?: boolean;
  created_at: string;
  updated_at?: string;
}

export type Post = PostSummary;

export interface CreatePostPayload {
  title: string;
  content: string;
  category_id: number;
  thumbnail?: string | null;
}

export type UpdatePostPayload = Partial<CreatePostPayload>;
export type MyPostStatus = PostStatus;
