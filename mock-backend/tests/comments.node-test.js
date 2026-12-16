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
 assert.equal((await request('/posts/1/comments','POST',user,{content:'nested',parent_id:reply.data.comment.id})).status,400);
 assert.equal((await request(`/comments/${id}`,'PATCH',admin,{content:'other'})).status,403);
 assert.equal((await request(`/comments/${id}`,'PATCH',user,{content:'changed'})).data.comment.content,'changed');
 assert.equal((await request(`/comments/${id}/hide`,'PATCH',user)).status,403);
 assert.equal((await request(`/comments/${id}/hide`,'PATCH',admin)).status,200);
 assert.equal((await request(`/comments/${id}/report`,'POST',admin,{reason:'spam'})).status,201);
 assert.equal((await request(`/comments/${id}/report`,'POST',admin,{reason:'spam'})).status,409);
 database().posts.find(post=>post.id===1).comment_locked=true;
 assert.equal((await request('/posts/1/comments','POST',user,{content:'blocked'})).status,403);
 assert.equal((await request('/posts/1/comments')).status,200);
 assert.equal((await request(`/comments/${id}`,'DELETE',user)).status,200);
 assert.equal(database().comments.some(item=>item.id===reply.data.comment.id),false);
}));
