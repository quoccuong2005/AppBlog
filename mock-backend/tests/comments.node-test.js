const {test, afterEach} = require('node:test');
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {createApp} = require('../app');
const {database, reset} = require('../database');
const {resetTokens} = require('../auth');
afterEach(() => {reset(); resetTokens();});
async function scenario(run) {
 const server = createServer(createApp({delayMs:0}));
 await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
 const base = `http://127.0.0.1:${server.address().port}/api`;
 const request = async (path, method='GET', token, body) => {
  const response = await fetch(base+path,{method,headers:{...(token?{Authorization:`Bearer ${token}`}:{}) ,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,data:await response.json()};
 };
 try {
  const user=(await request('/auth/login','POST',null,{email:'user@demo.local',password:'Demo123!'})).data.access_token;
  const admin=(await request('/auth/login','POST',null,{email:'admin@demo.local',password:'Demo123!'})).data.access_token;
  await run(request,user,admin);
 } finally {await new Promise(resolve=>server.close(resolve));}
}
test('comments GET paginates roots and nests replies', () => scenario(async request => {
 const result=await request('/posts/1/comments?page=1&limit=2');
 assert.equal(result.status,200); assert.equal(result.data.page,1); assert.equal(result.data.comments.length,2);
 assert.ok(Array.isArray(result.data.comments[0].replies));
 assert.equal((await request('/posts/1/comments?page=2&limit=2')).status,200);
 assert.equal((await request('/posts/1/comments?page=0')).status,400);
}));
test('create, reply, edit, hide, report, delete and lock enforce mock rules', () => scenario(async (request,user,admin) => {
 const created=await request('/posts/1/comments','POST',user,{content:'hello'});
 assert.equal(created.status,201); const id=created.data.comment.id;
 const reply=await request('/posts/1/comments','POST',user,{content:'reply',parent_id:id});
 assert.equal(reply.status,201); assert.equal(reply.data.comment.parent_id,id);
 const nested=await request('/posts/1/comments','POST',user,{content:'nested',parent_id:reply.data.comment.id});
 assert.equal(nested.status,201); assert.equal(nested.data.comment.parent_id,reply.data.comment.id);
 assert.equal((await request(`/comments/${id}`,'PATCH',admin,{content:'other'})).status,403);
 assert.equal((await request(`/comments/${id}`,'PATCH',user,{content:'changed'})).data.comment.content,'changed');
 assert.equal((await request(`/comments/${id}/hide`,'PATCH',user)).status,200);
 assert.equal((await request(`/comments/${id}/hide`,'PATCH',admin)).status,200);
 assert.equal((await request(`/comments/${id}/report`,'POST',admin,{reason:'spam'})).status,201);
 assert.equal((await request(`/comments/${id}/report`,'POST',admin,{reason:'spam'})).status,409);
 database().posts.find(post=>post.id===1).comment_locked=true;
 assert.equal((await request('/posts/1/comments','POST',user,{content:'blocked'})).status,403);
 assert.equal((await request('/posts/1/comments')).status,200);
 assert.equal((await request(`/comments/${id}`,'DELETE',user)).status,200);
 assert.equal(database().comments.some(item=>item.id===reply.data.comment.id),false);
}));

const ids = tree => tree.flatMap(item => [item.id, ...ids(item.replies)]);
test('d20f099: reply to a reply at any depth keeps the direct parent_id and nests three levels', () => scenario(async (request,user) => {
 const root=(await request('/posts/1/comments','POST',user,{content:'root'})).data.comment;
 let parent=root; const chain=[];
 for (const level of [1,2,3]) {
  const created=await request('/posts/1/comments','POST',user,{content:`level ${level}`,parent_id:parent.id});
  assert.equal(created.status,201); assert.equal(created.data.comment.parent_id,parent.id);
  chain.push(created.data.comment.id); parent=created.data.comment;
 }
 const all=[]; for (let page=1;;page+=1) { const r=await request(`/posts/1/comments?page=${page}&limit=50`); all.push(...r.data.comments); if (r.data.comments.length<50) break; }
 const node=all.find(item=>item.id===root.id);
 assert.equal(node.replies[0].id,chain[0]); assert.equal(node.replies[0].replies[0].id,chain[1]); assert.equal(node.replies[0].replies[0].replies[0].id,chain[2]);
}));
test('d20f099: parent from another post, unknown or hidden parent is rejected', () => scenario(async (request,user,admin) => {
 const other=(await request('/posts/1/comments','POST',user,{content:'root'})).data.comment;
 const approvedOther=database().posts.find(post=>post.id!==1&&post.status==='approved'&&!post.comment_locked);
 assert.equal((await request(`/posts/${approvedOther.id}/comments`,'POST',user,{content:'x',parent_id:other.id})).status,400);
 assert.equal((await request('/posts/1/comments','POST',user,{content:'x',parent_id:999999})).status,400);
 assert.equal((await request(`/comments/${other.id}/hide`,'PATCH',admin)).status,200);
 assert.equal((await request('/posts/1/comments','POST',user,{content:'x',parent_id:other.id})).status,400);
}));
test('d20f099: hide toggles for comment author, post author and admin; others get 403; public GET omits hidden', () => scenario(async (request,user,admin) => {
 const adminPost=database().posts.find(post=>post.id===10); adminPost.status='approved'; // seed has no approved admin post
 const userPost=database().posts.find(post=>post.author_id===1&&post.status==='approved'&&!post.comment_locked);
 const adminOnAdminPost=(await request(`/posts/${adminPost.id}/comments`,'POST',admin,{content:'a'})).data.comment;
 assert.equal((await request(`/comments/${adminOnAdminPost.id}/hide`,'PATCH',user)).status,403);
 const adminOnUserPost=(await request(`/posts/${userPost.id}/comments`,'POST',admin,{content:'b'})).data.comment;
 const hidden=await request(`/comments/${adminOnUserPost.id}/hide`,'PATCH',user);
 assert.equal(hidden.status,200); assert.equal(hidden.data.comment.is_hidden,true);
 const listing=await request(`/posts/${userPost.id}/comments?limit=100`);
 assert.equal(ids(listing.data.comments).includes(adminOnUserPost.id),false);
 assert.equal('limit' in listing.data,false);
 const shown=await request(`/comments/${adminOnUserPost.id}/hide`,'PATCH',admin);
 assert.equal(shown.data.comment.is_hidden,false);
 const own=(await request(`/posts/${adminPost.id}/comments`,'POST',user,{content:'mine'})).data.comment;
 assert.equal((await request(`/comments/${own.id}/hide`,'PATCH',user)).status,200);
}));
