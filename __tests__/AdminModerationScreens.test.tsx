import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Alert, Text} from 'react-native';
import {AdminReportsScreen} from '../src/screens/admin/AdminReportsScreen';
import {AdminCommentsScreen} from '../src/screens/admin/AdminCommentsScreen';
import {adminReportApi} from '../src/api/adminReport.api';
import {adminCommentApi} from '../src/api/adminComment.api';
import {commentApi} from '../src/api/comment.api';
import {useAuth} from '../src/auth/AuthContext';
import {usePagedList} from '../src/hooks/usePagedList';
import {useSubmission} from '../src/hooks/useSubmission';
import {TextButton} from '../src/components/ui';

jest.mock('../src/auth/AuthContext',()=>({useAuth:jest.fn()}));
jest.mock('../src/hooks/usePagedList',()=>({usePagedList:jest.fn()}));
jest.mock('../src/hooks/useSubmission',()=>({useSubmission:jest.fn()}));
const navigation={goBack:jest.fn()} as never;
const report={id:1,reporterId:2,reporterName:'Reporter',targetType:'comment',targetId:3,targetContent:'Content',targetAuthorName:'Author',reason:'Spam',status:'pending',createdAt:null,resolvedAt:null,adminNote:null};
const comment={id:3,postId:4,postTitle:'Post',parentId:null,authorId:2,authorName:'Author',content:'Content',hidden:false,createdAt:null};
const list={items:[report],mode:'ready',error:'',failedMode:null,reload:jest.fn(),retry:jest.fn(),retryMore:jest.fn(),loadMore:jest.fn()};
const mutation={busy:false,error:'',submit:jest.fn(async (action:()=>Promise<void>)=>{await action();})};
const labels=(tree:ReactTestRenderer.ReactTestRenderer)=>tree.root.findAllByType(TextButton).map(n=>n.props.label);
beforeEach(()=>{
 jest.clearAllMocks();
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:2,name:'Admin',email:'a@test',role:'admin'}}} as ReturnType<typeof useAuth>);
 jest.mocked(usePagedList).mockReturnValue(list as unknown as ReturnType<typeof usePagedList>);
 jest.mocked(useSubmission).mockReturnValue(mutation as unknown as ReturnType<typeof useSubmission>);
 list.items=[report];list.error='';mutation.error='';
});
afterEach(()=>jest.restoreAllMocks());
test('regular user sees no admin items or actions',async()=>{
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:4,name:'User',email:'u@test',role:'user'}}} as ReturnType<typeof useAuth>);
 let tree!:ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async()=>{tree=ReactTestRenderer.create(<AdminReportsScreen navigation={navigation} route={{key:'r',name:'AdminReports'}}/>);});
 expect(labels(tree)).not.toContain('Xem chi tiết báo cáo');
 await ReactTestRenderer.act(async()=>tree.unmount());
});
test('report screen offers comment actions only and reloads after confirmed success',async()=>{
 const resolve=jest.spyOn(adminReportApi,'resolve').mockResolvedValue(undefined);
 const alert=jest.spyOn(Alert,'alert').mockImplementation((_title,_message,buttons)=>{buttons?.find(b=>b.text==='Xác nhận')?.onPress?.();});
 let tree!:ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async()=>{tree=ReactTestRenderer.create(<AdminReportsScreen navigation={navigation} route={{key:'r',name:'AdminReports'}}/>);});
 await ReactTestRenderer.act(async()=>{tree.root.findAllByType(TextButton).find(n=>n.props.label==='Xem chi tiết báo cáo')!.props.onPress();});
 expect(labels(tree)).toContain('Ẩn bình luận');expect(labels(tree)).not.toContain('Ẩn bài viết');
 await ReactTestRenderer.act(async()=>{tree.root.findAllByType(TextButton).find(n=>n.props.label==='Ẩn bình luận')!.props.onPress();});
 expect(resolve).toHaveBeenCalledWith(1,{action:'hide_comment'});expect(list.reload).toHaveBeenCalledTimes(1);expect(alert).toHaveBeenCalled();
 await ReactTestRenderer.act(async()=>tree.unmount());
});
test('failed comment deletion preserves list and does not reload',async()=>{
 list.items=[comment as never];
 const remove=jest.spyOn(adminCommentApi,'remove').mockRejectedValue(new Error('403'));
 mutation.submit=jest.fn(async action=>{try{await action();}catch{mutation.error='403';}});
 jest.spyOn(Alert,'alert').mockImplementation((_title,_message,buttons)=>{buttons?.find(b=>b.text==='Xóa')?.onPress?.();});
 let tree!:ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async()=>{tree=ReactTestRenderer.create(<AdminCommentsScreen navigation={navigation} route={{key:'c',name:'AdminComments'}}/>);});
 await ReactTestRenderer.act(async()=>{tree.root.findAllByType(TextButton).find(n=>n.props.label==='Xóa bình luận #3')!.props.onPress();});
 expect(remove).toHaveBeenCalledWith(3);expect(list.reload).not.toHaveBeenCalled();expect(list.items).toHaveLength(1);
 await ReactTestRenderer.act(async()=>tree.unmount());
});
test('changing report filter during mutation does not reload old filter',async()=>{
 let finish!:()=>void;
 jest.spyOn(adminReportApi,'resolve').mockImplementation(()=>new Promise<void>(resolve=>{finish=resolve;}));
 const alert=jest.spyOn(Alert,'alert').mockImplementation((_title,_message,buttons)=>{buttons?.find(b=>b.text==='Xác nhận')?.onPress?.();});
 let tree!:ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async()=>{tree=ReactTestRenderer.create(<AdminReportsScreen navigation={navigation} route={{key:'r',name:'AdminReports'}}/>);});
 await ReactTestRenderer.act(async()=>{tree.root.findAllByType(TextButton).find(n=>n.props.label==='Xem chi tiết báo cáo')!.props.onPress();});
 await ReactTestRenderer.act(async()=>{tree.root.findAllByType(TextButton).find(n=>n.props.label==='Ẩn bình luận')!.props.onPress();});
 await ReactTestRenderer.act(async()=>{tree.root.findAllByType(TextButton).find(n=>n.props.label==='Đã xử lý')!.props.onPress();});
 await ReactTestRenderer.act(async()=>{finish();});
 expect(list.reload).not.toHaveBeenCalled();expect(alert).toHaveBeenCalled();
 await ReactTestRenderer.act(async()=>tree.unmount());
});

test('d20f099: admin can show a hidden comment again (no confirm) and the list reloads',async()=>{
 list.items=[{...comment,hidden:true} as never];
 mutation.submit=jest.fn(async (action:()=>Promise<void>)=>{await action();});
 const toggle=jest.spyOn(commentApi,'toggleHide').mockResolvedValue(undefined);
 let tree!:ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async()=>{tree=ReactTestRenderer.create(<AdminCommentsScreen navigation={navigation} route={{key:'c',name:'AdminComments'}}/>);});
 await ReactTestRenderer.act(async()=>{tree.root.findAllByType(TextButton).find(n=>n.props.label==='Hiện bình luận #3')!.props.onPress();});
 expect(toggle).toHaveBeenCalledTimes(1);expect(toggle).toHaveBeenCalledWith(3);expect(list.reload).toHaveBeenCalledTimes(1);
 await ReactTestRenderer.act(async()=>tree.unmount());
});
test('d20f099: admin hide asks for confirmation and a failed PATCH is not retried nor reloaded',async()=>{
 list.items=[comment as never];
 mutation.submit=jest.fn(async action=>{try{await action();}catch{mutation.error='Network Error';}});
 const toggle=jest.spyOn(commentApi,'toggleHide').mockRejectedValue(new Error('Network Error'));
 const alert=jest.spyOn(Alert,'alert').mockImplementation((_title,_message,buttons)=>{buttons?.find(b=>b.text==='Ẩn')?.onPress?.();});
 let tree!:ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async()=>{tree=ReactTestRenderer.create(<AdminCommentsScreen navigation={navigation} route={{key:'c',name:'AdminComments'}}/>);});
 await ReactTestRenderer.act(async()=>{tree.root.findAllByType(TextButton).find(n=>n.props.label==='Ẩn bình luận #3')!.props.onPress();});
 expect(alert).toHaveBeenCalledTimes(1);expect(toggle).toHaveBeenCalledTimes(1);expect(list.reload).not.toHaveBeenCalled();
 await ReactTestRenderer.act(async()=>tree.unmount());
});
test('report cards show the status in Vietnamese',async()=>{
 list.items=[report,{...report,id:2,status:'resolved'},{...report,id:3,status:'dismissed'}] as never;
 let tree!:ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async()=>{tree=ReactTestRenderer.create(<AdminReportsScreen navigation={navigation} route={{key:'r',name:'AdminReports'}}/>);});
 const texts=tree.root.findAllByType(Text).map((n:ReactTestRenderer.ReactTestInstance)=>[n.props.children].flat().join(''));
 expect(texts.filter((t:string)=>t.includes(' · ')).map((t:string)=>t.split(' · ')[0])).toEqual(['Chờ xử lý','Đã xử lý','Đã bỏ qua']);
 expect(texts.some((t:string)=>/^(pending|resolved|dismissed) ·/.test(t))).toBe(false);
 await ReactTestRenderer.act(async()=>tree.unmount());
});
