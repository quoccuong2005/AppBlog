import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {commentApi} from '../src/api/comment.api';
import {useComments} from '../src/hooks/useComments';
import type {CommentPage} from '../src/api/comment.models';

const empty = (page = 1): CommentPage => ({items:[],total:0,page,limit:20,hasNext:false});
let current: ReturnType<typeof useComments>;
function Harness({postId}: {postId:number}) { current = useComments(postId); return null; }
const deferred = <T,>() => { let resolve!: (value:T)=>void; let reject!: (error:Error)=>void; const promise = new Promise<T>((yes,no)=>{resolve=yes;reject=no;}); return {promise,resolve,reject}; };
afterEach(() => jest.restoreAllMocks());

test('loads, retries failed refresh and preserves visible data', async () => {
 const list = jest.spyOn(commentApi,'list').mockResolvedValueOnce({...empty(),items:[{id:1,postId:9,parentId:null,authorId:1,authorName:'A',authorAvatar:null,content:'one',createdAt:null,updatedAt:null,hidden:false,replies:[]}],total:1}).mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(empty());
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 expect(current.items).toHaveLength(1);
 await ReactTestRenderer.act(async () => {await current.refresh();});
 expect(current.items).toHaveLength(1); expect(current.error).toBe('network');
 await ReactTestRenderer.act(async () => {await current.retry();});
 expect(current.items).toHaveLength(0); expect(list).toHaveBeenCalledTimes(3);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('ignores stale response after post change and cancels prior signal', async () => {
 const old = deferred<CommentPage>();
 const list = jest.spyOn(commentApi,'list').mockReturnValueOnce(old.promise).mockResolvedValueOnce(empty());
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 const signal = list.mock.calls[0][3];
 await ReactTestRenderer.act(async () => {screen.update(<Harness postId={8}/>);});
 expect(signal?.aborted).toBe(true);
 await ReactTestRenderer.act(async () => old.resolve({...empty(),total:5}));
 expect(current.total).toBe(0);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('locks concurrent mutation submissions', async () => {
 jest.spyOn(commentApi,'list').mockResolvedValue(empty());
 const pending = deferred<void>();
 const create = jest.spyOn(commentApi,'create').mockReturnValue(pending.promise);
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 let first!: Promise<boolean>;
 await ReactTestRenderer.act(async () => {first=current.create('one'); expect(await current.create('two')).toBe(false);});
 expect(create).toHaveBeenCalledTimes(1);
 await ReactTestRenderer.act(async () => pending.resolve());
 await first;
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('never exposes previous post comments during the first render of a new post', async () => {
 const seen: Array<{postId:number; ids:string[]}> = [];
 const first = {...empty(),items:[{id:17,postId:9,parentId:null,authorId:1,authorName:'A',authorAvatar:null,content:'old',createdAt:null,updatedAt:null,hidden:false,replies:[]}],total:1};
 jest.spyOn(commentApi,'list').mockResolvedValueOnce(first).mockResolvedValueOnce(empty());
 function Capture({postId}: {postId:number}) {
  const result = useComments(postId);
  seen.push({postId,ids:result.items.map(item=>String(item.id))});
  return null;
 }
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Capture postId={9}/>);});
 await ReactTestRenderer.act(async () => {screen.update(<Capture postId={8}/>);});
 expect(seen.filter(entry=>entry.postId===8).every(entry=>!entry.ids.includes('17'))).toBe(true);
 await ReactTestRenderer.act(async () => screen.unmount());
});
