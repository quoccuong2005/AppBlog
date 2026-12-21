const {test, afterEach} = require('node:test');
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {createApp} = require('../app');
const {database,reset} = require('../database');
const {resetTokens} = require('../auth');
afterEach(()=>{reset();resetTokens();});
async function withApi(run){
 const server=createServer(createApp({delayMs:0}));await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const base=`http://127.0.0.1:${server.address().port}/api`;
 const request=async(path,{method='GET',token,body}={})=>{const res=await fetch(base+path,{method,headers:{...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});return {status:res.status,data:await res.json()};};
 try{const login=async email=>(await request('/auth/login',{method:'POST',body:{email,password:'Demo123!'}})).data.access_token;const admin=await login('admin@demo.local');const user=await login('user@demo.local');await run({request,admin,user});}finally{await new Promise(ok=>server.close(ok));}
}
test('admin GET reports and comments: authorization, filter, pagination',()=>withApi(async({request,admin,user})=>{
 assert.equal((await request('/admin/reports')).status,401);
 assert.equal((await request('/admin/reports',{token:user})).status,403);
 const reports=await request('/admin/reports?status=pending&page=1&limit=2',{token:admin});assert.equal(reports.status,200);assert.equal(reports.data.reports.length,2);assert.equal(reports.data.total,5);
 assert.equal((await request('/admin/reports?status=bad',{token:admin})).status,400);
 const comments=await request('/admin/comments?post_id=1&page=2&limit=2',{token:admin});assert.equal(comments.status,200);assert.equal(comments.data.comments.length,2);assert.equal(comments.data.comments[0].post_id,1);
 assert.equal((await request('/admin/comments?post_id=bad',{token:admin})).status,400);
}));
test('report action validates type, note, missing and already handled; failure keeps pending',()=>withApi(async({request,admin})=>{
 const patch=(id,body)=>request(`/admin/reports/${id}/resolve`,{method:'PATCH',token:admin,body});
 assert.equal((await patch(999,{action:'dismiss'})).status,404);
 assert.equal((await patch(1,{action:'hide_comment'})).status,400);
 assert.equal((await patch(1,{action:'dismiss',admin_note:'x'.repeat(501)})).status,400);
 assert.equal(database().reports[0].status,'pending');
 const done=await patch(1,{action:'dismiss',admin_note:'Checked'});assert.equal(done.status,200);assert.equal(done.data.report.status,'dismissed');assert.equal(done.data.report.admin_note,'Checked');
 assert.equal((await patch(1,{action:'dismiss'})).status,409);
}));
for(const [action,type] of [['hide_post','post'],['delete_post','post'],['hide_comment','comment'],['delete_comment','comment']]){
 test(`${action} moderates target only after successful resolve`,()=>withApi(async({request,admin})=>{
  const report=database().reports.find(r=>r.status==='pending'&&r.target_type===type);
  const result=await request(`/admin/reports/${report.id}/resolve`,{method:'PATCH',token:admin,body:{action}});
  assert.equal(result.status,200);assert.equal(report.status,'resolved');
  if(action==='hide_post')assert.equal(database().posts.find(p=>p.id===report.target_id).status,'hidden');
  if(action==='delete_post')assert.equal(database().posts.some(p=>p.id===report.target_id),false);
  if(action==='hide_comment')assert.equal(database().comments.find(c=>c.id===report.target_id).is_hidden,true);
  if(action==='delete_comment')assert.equal(database().comments.some(c=>c.id===report.target_id),false);
 }));
}
test('admin delete comment requires role and returns 404 when repeated',()=>withApi(async({request,admin,user})=>{
 assert.equal((await request('/admin/comments/1',{method:'DELETE',token:user})).status,403);
 assert.equal((await request('/admin/comments/1',{method:'DELETE',token:admin})).status,200);
 assert.equal(database().comments.some(c=>c.id===1),false);
 assert.equal((await request('/admin/comments/1',{method:'DELETE',token:admin})).status,404);
}));
