import {apiClient} from '../src/api/client';
import {likedPostApi} from '../src/api/likedPost.api';

test('parses redacted Production liked-post shape and sends authorized page parameters',async()=>{
 const get=jest.spyOn(apiClient,'get').mockResolvedValue({data:{posts:[{id:4,title:'redacted',slug:'redacted',thumbnail:null,view_count:1,created_at:'2026-01-01T00:00:00Z',author_name:'redacted',author_avatar:null,category_name:'redacted',liked_at:'2026-01-02T00:00:00Z'}],total:1,page:1}});
 const signal=new AbortController().signal;
 const page=await likedPostApi.list(1,10,signal);
 expect(get).toHaveBeenCalledWith('/users/me/liked-posts',{params:{page:1,limit:10},signal});
 expect(page.items).toMatchObject([{id:4,slug:'redacted'}]);
 expect(page.hasNext).toBe(false);
 get.mockRestore();
});
