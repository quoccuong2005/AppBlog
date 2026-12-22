import {apiClient} from './client';
import {parseFeedPage, type FeedPost} from './feed.models';
import type {Page} from './models';
import {guardedHasNext} from './pageGuard';

export const likedPostApi = {
  /**
   * GET /users/me/liked-posts (limit 10, liked_at desc). `total` may count likes on
   * non-approved posts, so a short or empty page ends paging regardless of total.
   */
  async list(page:number, limit:number, signal:AbortSignal):Promise<Page<FeedPost>> {
    const {data}=await apiClient.get('/users/me/liked-posts',{params:{page,limit},signal});
    const result=parseFeedPage(data,limit);
    return {items:result.items,hasNext:guardedHasNext(result.items.length,page,limit,result.total)};
  },
};
