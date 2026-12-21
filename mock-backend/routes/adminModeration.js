const express = require('express');
const {database} = require('../database');
const {requireAuth, requireAdmin} = require('../auth');
const router = express.Router();
router.use(requireAuth,requireAdmin);
const fail=(res,status,message)=>res.status(status).json({message});
const positive=value=>{const n=Number(value);return Number.isSafeInteger(n)&&n>0?n:null;};
const pageArgs=req=>{const page=req.query.page===undefined?1:positive(req.query.page);const limit=req.query.limit===undefined?20:positive(req.query.limit);return page&&limit&&limit<=100?{page,limit}:null;};
const user=id=>database().users.find(item=>item.id===id);
const commentView=item=>{const author=user(item.user_id),post=database().posts.find(p=>p.id===item.post_id);return {id:item.id,content:item.content,is_hidden:item.is_hidden,created_at:item.created_at,user_id:item.user_id,user_name:author?.name??null,post_id:item.post_id,post_title:post?.title??null};};
function reportView(item) {
 const reporter=user(item.reporter_id);
 const target=item.target_type==='post'?database().posts.find(p=>p.id===item.target_id):database().comments.find(c=>c.id===item.target_id);
 return {id:item.id,reason:item.reason,status:item.status,admin_note:item.admin_note,created_at:item.created_at,resolved_at:item.resolved_at??null,
  reporter_name:reporter?.name??null,reporter_email:reporter?.email??null,
  post_id:item.target_type==='post'?item.target_id:null,post_title:item.target_type==='post'?target?.title??null:null,
  comment_id:item.target_type==='comment'?item.target_id:null,comment_content:item.target_type==='comment'?target?.content??null:null,
  resolved_by_name:null};
}
function removeComment(id) {
 const item=database().comments.find(c=>c.id===id); if(!item)return null;
 const ids=new Set([id]);let changed=true;
 while(changed){changed=false;for(const child of database().comments)if(ids.has(child.parent_id)&&!ids.has(child.id)){ids.add(child.id);changed=true;}}
 database().comments=database().comments.filter(c=>!ids.has(c.id));return item;
}
router.get('/admin/reports',(req,res)=>{
 const paging=pageArgs(req);if(!paging)return fail(res,400,'Phân trang không hợp lệ.');
 const status=req.query.status;if(status&&!['pending','resolved','dismissed'].includes(status))return fail(res,400,'Trạng thái không hợp lệ.');
 const all=database().reports.filter(item=>!status||item.status===status);
 const {page,limit}=paging;res.json({reports:all.slice((page-1)*limit,page*limit).map(reportView),total:all.length,page,limit});
});
router.patch('/admin/reports/:id/resolve',(req,res)=>{
 const id=positive(req.params.id);if(!id)return fail(res,400,'ID không hợp lệ.');
 const report=database().reports.find(item=>item.id===id);if(!report)return fail(res,404,'Không tìm thấy báo cáo.');
 if(report.status!=='pending')return fail(res,409,'Báo cáo đã được xử lý.');
 const action=req.body?.action;
 const allowed=report.target_type==='post'?['dismiss','hide_post','delete_post']:['dismiss','hide_comment','delete_comment'];
 if(!allowed.includes(action))return fail(res,400,'Action không phù hợp đối tượng.');
 if(req.body?.admin_note!==undefined&&(typeof req.body.admin_note!=='string'||req.body.admin_note.length>500))return fail(res,400,'Ghi chú không hợp lệ.');
 if(action!=='dismiss') {
  if(report.target_type==='post') {
   const post=database().posts.find(item=>item.id===report.target_id);if(!post)return fail(res,404,'Bài viết không tồn tại.');
   if(action==='hide_post')post.status='hidden';
   else {database().posts=database().posts.filter(item=>item.id!==post.id);database().comments=database().comments.filter(item=>item.post_id!==post.id);}
  } else {
   const target=database().comments.find(item=>item.id===report.target_id);if(!target)return fail(res,404,'Bình luận không tồn tại.');
   if(action==='hide_comment')target.is_hidden=true;
   else removeComment(target.id);
   req.app.locals.emitPostEvent?.(target.post_id,'delete_comment',{id:target.id});
  }
 }
 report.status=action==='dismiss'?'dismissed':'resolved';report.admin_note=req.body.admin_note?.trim()||null;report.resolved_at=new Date().toISOString();
 res.json({report:reportView(report)});
});
router.get('/admin/comments',(req,res)=>{
 const paging=pageArgs(req);if(!paging)return fail(res,400,'Phân trang không hợp lệ.');
 const postId=req.query.post_id===undefined?null:positive(req.query.post_id);
 if(req.query.post_id!==undefined&&!postId)return fail(res,400,'ID bài viết không hợp lệ.');
 const all=database().comments.filter(item=>!postId||item.post_id===postId);
 const {page,limit}=paging;res.json({comments:all.slice((page-1)*limit,page*limit).map(commentView),total:all.length,page,limit});
});
router.delete('/admin/comments/:id',(req,res)=>{
 const id=positive(req.params.id);if(!id)return fail(res,400,'ID không hợp lệ.');
 const target=removeComment(id);if(!target)return fail(res,404,'Không tìm thấy bình luận.');
 req.app.locals.emitPostEvent?.(target.post_id,'delete_comment',{id:target.id});
 res.json({message:'Đã xóa bình luận.'});
});
module.exports=router;
