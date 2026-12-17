import {actionsForReport, parseAdminReport, parseAdminReportsPage} from '../src/api/adminReport.models';
import {parseAdminComment, parseAdminCommentsPage} from '../src/api/adminComment.models';

const report = {id:'7',reporter_id:2,target_type:'comment',target_id:'12',reason:'Spam',status:'pending',created_at:null};
const comment = {id:12,post_id:'4',parent_id:null,user_id:'2',content:'Hello',is_hidden:false};

test('report parser handles numeric/string IDs and nullable details', () => {
  expect(parseAdminReport(report)).toMatchObject({id:'7',reporterId:2,targetId:'12',reporterName:null,targetContent:null,createdAt:null});
  expect(() => parseAdminReport({...report,target_type:'other'})).toThrow();
  expect(() => parseAdminReport({...report,id:0})).toThrow();
});
test('parses redacted Production report shapes without target_type', () => {
  const common = {id:1,reason:'redacted',status:'pending',admin_note:null,created_at:'2026-01-01T00:00:00Z',resolved_at:null,reporter_name:'redacted',reporter_email:'redacted',resolved_by_name:null};
  expect(parseAdminReport({...common,post_id:4,post_title:'redacted',comment_id:null,comment_content:null})).toMatchObject({targetType:'post',targetId:4,targetContent:'redacted'});
  expect(parseAdminReport({...common,post_id:null,post_title:null,comment_id:5,comment_content:'redacted'})).toMatchObject({targetType:'comment',targetId:5,targetContent:'redacted'});
});
test('report pagination handles nested envelope and total pages', () => {
  expect(parseAdminReportsPage({data:{reports:[report],pagination:{total_pages:3}}},1,20)).toMatchObject({hasNext:true,items:[{id:'7'}]});
  expect(parseAdminReportsPage({reports:[report],total:1},1,20).hasNext).toBe(false);
  expect(() => parseAdminReportsPage({data:{}},1,20)).toThrow();
});
test('actions are constrained by report target', () => {
  expect(actionsForReport('post')).toEqual(['dismiss','hide_post','delete_post']);
  expect(actionsForReport('comment')).toEqual(['dismiss','hide_comment','delete_comment']);
});
test('comment parser handles IDs, hidden status and missing optional data', () => {
  expect(parseAdminComment(comment)).toMatchObject({id:12,postId:'4',parentId:null,authorId:'2',postTitle:null,hidden:false});
  expect(parseAdminComment({...comment,status:'hidden'}).hidden).toBe(true);
  expect(() => parseAdminComment({...comment,content:null})).toThrow();
});
test('comment pagination handles nested envelope and total pages', () => {
  expect(parseAdminCommentsPage({data:{comments:[comment],pagination:{total_pages:2}}},1,20).hasNext).toBe(true);
  expect(parseAdminCommentsPage({comments:[comment],total:1},1,20).hasNext).toBe(false);
  expect(() => parseAdminCommentsPage({},1,20)).toThrow();
});
