import {dedupeComments, parseCommentPage} from '../src/api/comment.models';

const item = (id: number | string, replies: unknown[] = []) => ({id, post_id:'9', user_id:'7', user_name:'Author', user_avatar:null, content:'Hello', parent_id:null, created_at:'2026-12-16T00:00:00Z', updated_at:null, is_hidden:false, replies});

test('parses nested comments and normalizes comparable IDs', () => {
  const page = parseCommentPage({comments:[item('1',[{...item(2),parent_id:'1'}])],total:2,page:1},1,20);
  expect(page.items[0].id).toBe('1');
  expect(page.items[0].authorId).toBe('7');
  expect(page.items[0].replies[0].parentId).toBe('1');
  expect(page.hasNext).toBe(false);
});
test('deduplicates IDs across roots and replies', () => {
  const page = parseCommentPage({comments:[item(1,[item(2)]),item('2'),item(3)],total:3,page:1},1,2);
  expect(page.items.map(comment=>String(comment.id))).toEqual(['1','3']);
  expect(page.hasNext).toBe(true);
  expect(dedupeComments([...page.items,page.items[0]])).toHaveLength(2);
});
test('rejects invalid list and invalid comment while allowing hidden null content', () => {
  expect(() => parseCommentPage({comments:{}},1,20)).toThrow();
  expect(() => parseCommentPage({comments:[{id:1}]},1,20)).toThrow();
  const page = parseCommentPage({comments:[{id:1,content:null,is_hidden:true}],total:1},1,20);
  expect(page.items[0].hidden).toBe(true);
});
