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

const node = (id:number, replies:CommentPage['items'] = [], parentId:number|null = null) => ({id,postId:9,parentId,authorId:1,authorName:'A',authorAvatar:null,content:'c',createdAt:null,updatedAt:null,hidden:false,replies});
const page = (n:number, items:CommentPage['items'], total:number, hasNext:boolean):CommentPage => ({items,total,page:n,limit:20,hasNext});

test('exact count = roots + nested replies once every root is loaded (Production post 9 shape)', async () => {
 // Production GET /posts/9/comments: total=7 counts roots; one root carries one reply (feed comment_count=8).
 const roots = [node(6,[node(7,[],6)]),node(8),node(9),node(10),node(11),node(12),node(15)];
 jest.spyOn(commentApi,'list').mockResolvedValueOnce(page(1,roots,7,false));
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 expect(current.total).toBe(7);
 expect(current.count).toBe(8);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('never derives a count from a partially loaded root list; exact after last page', async () => {
 const first = Array.from({length:20},(_,i)=>node(i+1,i===0?[node(100,[],1)]:[]));
 const second = Array.from({length:5},(_,i)=>node(i+21,i===0?[node(101,[],21),node(102,[],21)]:[]));
 jest.spyOn(commentApi,'list').mockResolvedValueOnce(page(1,first,25,true)).mockResolvedValueOnce(page(2,second,25,false));
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 expect(current.count).toBeNull();
 expect(current.loadedRoots).toBe(20);
 expect(current.total).toBe(25);
 await ReactTestRenderer.act(async () => {current.loadMore();});
 expect(current.loadedRoots).toBe(25);
 expect(current.count).toBe(28);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('Socket.IO sync re-fetches every open page instead of collapsing to page 1', async () => {
 const first = Array.from({length:20},(_,i)=>node(i+1));
 const second = [node(21),node(22)];
 const list = jest.spyOn(commentApi,'list')
  .mockResolvedValueOnce(page(1,first,22,true)).mockResolvedValueOnce(page(2,second,22,false))
  // new_comment from another client: a reply under root 21 and a new root 23
  .mockResolvedValueOnce(page(1,first,23,true)).mockResolvedValueOnce(page(2,[node(21,[node(30,[],21)]),node(22),node(23)],23,false));
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 await ReactTestRenderer.act(async () => {current.loadMore();});
 expect(current.count).toBe(22);
 await ReactTestRenderer.act(async () => {current.handleNewComment({id:30,content:'r',parentId:21,createdAt:null,authorName:'B',authorAvatar:null} as never);});
 expect(list).toHaveBeenCalledTimes(4);
 expect(list.mock.calls.slice(2).map(call=>call[1])).toEqual([1,2]);
 expect(current.loadedRoots).toBe(23);
 expect(current.count).toBe(24);
 expect(current.hasNext).toBe(false);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('a known realtime event does not re-fetch or change the count', async () => {
 const list = jest.spyOn(commentApi,'list').mockResolvedValueOnce(page(1,[node(1,[node(2,[],1)])],1,false));
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 await ReactTestRenderer.act(async () => {current.handleNewComment({id:2} as never);});
 expect(list).toHaveBeenCalledTimes(1);
 expect(current.count).toBe(2);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('d20f099: delete_comment (hide) of a parent re-syncs REST and the hidden subtree leaves the tree', async () => {
 const list = jest.spyOn(commentApi,'list')
  .mockResolvedValueOnce(page(1,[node(1,[node(2,[node(3,[],2)],1)])],1,false))
  // public GET omits hidden comment 2 together with its descendants
  .mockResolvedValueOnce(page(1,[node(1)],1,false));
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 expect(current.count).toBe(3);
 await ReactTestRenderer.act(async () => {current.handleDeleteComment({id:2});});
 expect(list).toHaveBeenCalledTimes(2);
 expect(current.count).toBe(1);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('d20f099: show_comment for an unknown (previously hidden) id re-syncs REST and restores it', async () => {
 const list = jest.spyOn(commentApi,'list')
  .mockResolvedValueOnce(page(1,[node(1)],1,false))
  .mockResolvedValueOnce(page(1,[node(1,[node(2,[],1)])],1,false));
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 await ReactTestRenderer.act(async () => {current.handleShowComment({id:2});});
 expect(list).toHaveBeenCalledTimes(2);
 expect(current.count).toBe(2);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('d20f099: toggleHide is sent once, never retried on network error, and resyncs only on success', async () => {
 const list = jest.spyOn(commentApi,'list').mockResolvedValue(page(1,[node(1)],1,false));
 const hide = jest.spyOn(commentApi,'toggleHide').mockRejectedValueOnce(new Error('Network Error'));
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 let failure: unknown;
 await ReactTestRenderer.act(async () => {await current.toggleHide(1).catch((error: unknown) => {failure = error;});});
 expect(failure).toBeInstanceOf(Error);
 expect(hide).toHaveBeenCalledTimes(1);
 expect(list).toHaveBeenCalledTimes(1);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('d20f099: a duplicate hide tap while the first PATCH is pending is ignored', async () => {
 jest.spyOn(commentApi,'list').mockResolvedValue(page(1,[node(1)],1,false));
 const pending = deferred<void>();
 const hide = jest.spyOn(commentApi,'toggleHide').mockReturnValueOnce(pending.promise);
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Harness postId={9}/>);});
 let first!: Promise<boolean>; let second!: boolean;
 await ReactTestRenderer.act(async () => {first = current.toggleHide(1); second = await current.toggleHide(1);});
 expect(second).toBe(false);
 expect(hide).toHaveBeenCalledTimes(1);
 await ReactTestRenderer.act(async () => {pending.resolve(); await first;});
 await ReactTestRenderer.act(async () => screen.unmount());
});
