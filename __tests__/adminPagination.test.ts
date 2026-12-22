import {apiClient} from '../src/api/client';
import {adminReportApi} from '../src/api/adminReport.api';
import {adminCommentApi} from '../src/api/adminComment.api';
import {likedPostApi} from '../src/api/likedPost.api';
import {guardedHasNext} from '../src/api/pageGuard';
const report=(id:number)=>({id,reason:'redacted',status:'pending',post_id:id,comment_id:null});
const comment=(id:number)=>({id,content:'redacted'});
const post=(id:number)=>({id,title:'redacted',slug:`p${id}`,thumbnail:null,view_count:0,created_at:'2026-01-01T00:00:00Z',author_name:'redacted',author_avatar:null,category_name:'redacted'});
const signal=new AbortController().signal;
afterEach(()=>jest.restoreAllMocks());

test('guardedHasNext stops on short or empty pages even when total says more',()=>{
 expect(guardedHasNext(20,1,20,45)).toBe(true);
 expect(guardedHasNext(20,3,20,60)).toBe(false);
 expect(guardedHasNext(7,1,20,45)).toBe(false);
 expect(guardedHasNext(0,1,20,45)).toBe(false);
 expect(guardedHasNext(20,1,20,undefined)).toBe(true);
});

test('admin reports send explicit limit 20 and stop on a short page',async()=>{
 const get=jest.spyOn(apiClient,'get')
  .mockResolvedValueOnce({data:{reports:Array.from({length:20},(_,i)=>report(i+1)),total:30,page:1}})
  .mockResolvedValueOnce({data:{reports:Array.from({length:5},(_,i)=>report(i+21)),total:30,page:2}});
 expect((await adminReportApi.list(1,20,'pending',signal)).hasNext).toBe(true);
 expect((await adminReportApi.list(2,20,'pending',signal)).hasNext).toBe(false);
 expect(get).toHaveBeenNthCalledWith(1,'/admin/reports',{params:{page:1,limit:20,status:'pending'},signal});
});

test('admin comments send explicit limit 20 with optional post filter and stop on a short page',async()=>{
 const get=jest.spyOn(apiClient,'get')
  .mockResolvedValueOnce({data:{comments:Array.from({length:12},(_,i)=>comment(i+1)),total:15,page:1}});
 expect((await adminCommentApi.list(1,20,'9',signal)).hasNext).toBe(false);
 expect(get).toHaveBeenCalledWith('/admin/comments',{params:{page:1,limit:20,post_id:'9'},signal});
});

test('liked posts stop on a short page although total (non-approved likes) claims more',async()=>{
 jest.spyOn(apiClient,'get')
  .mockResolvedValueOnce({data:{posts:Array.from({length:10},(_,i)=>post(i+1)),total:14,page:1}})
  .mockResolvedValueOnce({data:{posts:Array.from({length:2},(_,i)=>post(i+11)),total:14,page:2}})
  .mockResolvedValueOnce({data:{posts:[],total:14,page:3}});
 expect((await likedPostApi.list(1,10,signal)).hasNext).toBe(true);
 expect((await likedPostApi.list(2,10,signal)).hasNext).toBe(false);
 expect((await likedPostApi.list(3,10,signal)).hasNext).toBe(false);
});

test('admin lists preserve pagination metadata in data envelopes',async()=>{
 jest.spyOn(apiClient,'get')
  .mockResolvedValueOnce({data:{data:{reports:[report(1)],pagination:{total_pages:3}}}})
  .mockResolvedValueOnce({data:{data:{comments:[comment(1)],pagination:{total:2,limit:1}}}});
 expect((await adminReportApi.list(1,20,'pending',signal)).hasNext).toBe(true);
 expect((await adminCommentApi.list(1,20,'9',signal)).hasNext).toBe(true);
});
