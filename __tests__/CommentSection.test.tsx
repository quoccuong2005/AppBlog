import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Alert, Text, TextInput} from 'react-native';
import {CommentSection} from '../src/components/comments/CommentSection';
import {ReasonSheet} from '../src/components/feed/ReasonSheet';
import {Button, TextButton} from '../src/components/ui';
import {ActionSheet} from '../src/components/feed/ActionSheet';
import {useComments} from '../src/hooks/useComments';
import {useAuth} from '../src/auth/AuthContext';

jest.mock('../src/hooks/useComments', () => ({useComments: jest.fn()}));
jest.mock('../src/hooks/useCommentSocket', () => ({useCommentSocket: () => 'idle'}));
jest.mock('../src/auth/AuthContext', () => ({useAuth: jest.fn()}));
const sample = {id:1,postId:9,parentId:null,authorId:7,authorName:'Author',authorAvatar:null,content:'Hi',createdAt:null,updatedAt:null,hidden:false,replies:[{id:2,postId:9,parentId:1,authorId:8,authorName:'Reply',authorAvatar:null,content:'Hello',createdAt:null,updatedAt:null,hidden:false,replies:[]}]};
const state = () => ({items:[sample],total:2,count:2 as number|null,loadedRoots:1,hasLoaded:true,mode:'ready',error:'',busy:false,refresh:jest.fn(),retry:jest.fn(),loadMore:jest.fn(),hasNext:false,create:jest.fn().mockResolvedValue(true),edit:jest.fn().mockResolvedValue(true),remove:jest.fn().mockResolvedValue(true),toggleHide:jest.fn().mockResolvedValue(true),report:jest.fn().mockResolvedValue(true)});
let comments = state();
beforeEach(() => {comments=state();jest.mocked(useComments).mockImplementation(() => comments as unknown as ReturnType<typeof useComments>);jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:7,name:'Author',email:'a@test',role:'user'}}} as ReturnType<typeof useAuth>);});
afterEach(() => jest.clearAllMocks());
// Reply stays a visible TextButton; the other actions are in each comment's "…" menu.
const menu = (screen: ReactTestRenderer.ReactTestRenderer) => screen.root.findAllByType(ActionSheet).flatMap(sheet => sheet.props.actions as Array<{label: string; onPress: () => void}>);
const labels = (screen: ReactTestRenderer.ReactTestRenderer) => [...screen.root.findAllByType(TextButton).map(item => item.props.label), ...menu(screen).map(action => action.label)];
const send = (screen: ReactTestRenderer.ReactTestRenderer) => screen.root.findAll(item => item.props.accessibilityLabel === 'Gửi bình luận' && typeof item.props.onPress === 'function')[0];
const header = (screen: ReactTestRenderer.ReactTestRenderer) => screen.root.findAllByProps({accessibilityRole:'header'}).map(item=>item.props.accessibilityLabel);

test('renders nested replies; comment author may hide own comment only (d20f099)', async () => {
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 expect(screen.root.findAllByType(TextInput)).toHaveLength(1);
 expect(labels(screen)).toContain('Trả lời');
 expect(labels(screen)).toContain('Sửa');
 expect(labels(screen).filter(label=>label==='Ẩn')).toHaveLength(1);
 expect(screen.root.findAll(node=>node.props.children==='Hello').length).toBeGreaterThan(0);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('locked comments remain readable and cannot submit or reply', async () => {
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked/>);});
 expect(labels(screen)).not.toContain('Trả lời');
 expect(screen.root.findAllByType(TextInput)).toHaveLength(0);
 expect(screen.root.findAllByType(Button)).toHaveLength(0);
 expect(send(screen)).toBeUndefined();
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('failed create keeps draft for retry and sends reply parent ID', async () => {
 comments.create.mockRejectedValueOnce(new Error('network'));
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 await ReactTestRenderer.act(async () => {screen.root.findAllByType(TextButton).find(item=>item.props.label==='Trả lời')!.props.onPress();});
 await ReactTestRenderer.act(async () => {screen.root.findByType(TextInput).props.onChangeText('Draft');});
 await ReactTestRenderer.act(async () => {send(screen).props.onPress();});
 expect(screen.root.findByType(TextInput).props.value).toBe('Draft');
 expect(comments.create).toHaveBeenCalledWith('Draft',1);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('report remains open and does not claim success when mutation is locked', async () => {
 comments.report.mockResolvedValueOnce(false);
 const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 await ReactTestRenderer.act(async () => {menu(screen).find(item=>item.label==='Báo cáo')!.onPress();});
 const sheet = screen.root.findByType(ReasonSheet);
 await expect(sheet.props.onSubmit('spam')).rejects.toThrow('Đang xử lý thao tác khác');
 expect(screen.root.findByType(ReasonSheet).props.visible).toBe(true);
 expect(comments.report).toHaveBeenCalledWith(2,'spam');
 expect(alert).not.toHaveBeenCalled();
 await ReactTestRenderer.act(async () => screen.unmount());
 alert.mockRestore();
});

test('shows no fabricated count until Comments GET succeeds', async () => {
 comments.hasLoaded = false;
 comments.total = 0;
 comments.count = null;
 comments.mode = 'initial';
 const onCountChange = jest.fn();
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false} onCountChange={onCountChange}/>);});
 expect(header(screen)).toContain('Bình luận');
 expect(onCountChange).not.toHaveBeenCalled();
 comments.hasLoaded = true;
 comments.count = 0;
 comments.mode = 'ready';
 await ReactTestRenderer.act(async () => {screen.update(<CommentSection postId={9} commentLocked={false} onCountChange={onCountChange}/>);});
 expect(header(screen)).toContain('Bình luận (0)');
 expect(onCountChange).toHaveBeenCalledWith(0);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('shows loaded/total roots instead of a partial count when root pages remain', async () => {
 comments.hasLoaded = true; comments.mode = 'ready'; comments.total = 25; comments.loadedRoots = 20; comments.count = null;
 const onCountChange = jest.fn();
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false} onCountChange={onCountChange}/>);});
 const texts = screen.root.findAllByType(Text).map(item=>item.props.children);
 expect(texts).toContain('Bình luận');
 expect(texts).toContain('Đã tải 20/25 bình luận gốc');
 expect(texts.some(t=>typeof t==='string'&&/^Bình luận \(/.test(t))).toBe(false);
 expect(onCountChange).not.toHaveBeenCalled();
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('d20f099: reply-to-reply sends the exact direct parent_id', async () => {
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 const replies = screen.root.findAllByType(TextButton).filter(item=>item.props.label==='Trả lời');
 expect(replies).toHaveLength(2);
 await ReactTestRenderer.act(async () => {replies[1].props.onPress();});
 await ReactTestRenderer.act(async () => {screen.root.findByType(TextInput).props.onChangeText('Nested');});
 await ReactTestRenderer.act(async () => {send(screen).props.onPress();});
 expect(comments.create).toHaveBeenCalledWith('Nested',2);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('d20f099: Backend 400 for an invalid or hidden parent keeps the draft and shows the error', async () => {
 comments.create.mockRejectedValueOnce(new Error('Bình luận cha không hợp lệ'));
 const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 await ReactTestRenderer.act(async () => {screen.root.findAllByType(TextButton).filter(item=>item.props.label==='Trả lời')[1].props.onPress();});
 await ReactTestRenderer.act(async () => {screen.root.findByType(TextInput).props.onChangeText('Draft');});
 await ReactTestRenderer.act(async () => {send(screen).props.onPress();});
 expect(comments.create).toHaveBeenCalledTimes(1);
 expect(screen.root.findByType(TextInput).props.value).toBe('Draft');
 const shown = [...screen.root.findAllByType(Text).map(item=>String(item.props.children)), ...alert.mock.calls.map(call=>`${call[0]} ${call[1]}`)].join(' | ');
 expect(shown).toContain('Bình luận cha không hợp lệ');
 await ReactTestRenderer.act(async () => screen.unmount());
 alert.mockRestore();
});

test('d20f099: post author sees Ẩn on others\' comments; hiding asks for confirmation first', async () => {
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:5,name:'Owner',email:'o@test',role:'user'}}} as ReturnType<typeof useAuth>);
 const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} postAuthorId={5} commentLocked={false}/>);});
 const hide = menu(screen).filter(item=>item.label==='Ẩn');
 expect(hide).toHaveLength(2);
 await ReactTestRenderer.act(async () => {hide[0].onPress();});
 expect(comments.toggleHide).not.toHaveBeenCalled();
 const confirm = (alert.mock.calls[0][2] ?? []).find(button=>button.text==='Ẩn');
 await ReactTestRenderer.act(async () => {confirm?.onPress?.();});
 expect(comments.toggleHide).toHaveBeenCalledTimes(1);
 expect(comments.toggleHide).toHaveBeenCalledWith(1);
 await ReactTestRenderer.act(async () => screen.unmount());
 alert.mockRestore();
});

test('d20f099: unrelated signed-in user sees no Ẩn action', async () => {
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:42,name:'Other',email:'x@test',role:'user'}}} as ReturnType<typeof useAuth>);
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} postAuthorId={5} commentLocked={false}/>);});
 expect(labels(screen)).not.toContain('Ẩn');
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('send button appears only once there is text', async () => {
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 expect(send(screen)).toBeUndefined();
 await ReactTestRenderer.act(async () => {screen.root.findByType(TextInput).props.onChangeText('   ');});
 expect(send(screen)).toBeUndefined();
 await ReactTestRenderer.act(async () => {screen.root.findByType(TextInput).props.onChangeText('Xin chào');});
 expect(send(screen)).toBeDefined();
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('reply opens one composer under the target; cancel brings the top composer back', async () => {
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 await ReactTestRenderer.act(async () => {screen.root.findAllByType(TextButton).filter(item=>item.props.label==='Trả lời')[1].props.onPress();});
 const inputs = screen.root.findAllByType(TextInput);
 expect(inputs).toHaveLength(1);
 expect(inputs[0].props.placeholder).toBe('Trả lời Reply…');
 const cancel = screen.root.findAll(item=>item.props.accessibilityLabel==='Hủy trả lời'&&typeof item.props.onPress==='function')[0];
 await ReactTestRenderer.act(async () => {cancel.props.onPress();});
 expect(screen.root.findByType(TextInput).props.placeholder).toBe('Viết bình luận…');
 await ReactTestRenderer.act(async () => screen.unmount());
});

// Post detail: the list and the composer pinned under the screen share one thread.
jest.mock('react-native-safe-area-context', () => ({useSafeAreaInsets: () => ({top: 0, bottom: 34, left: 0, right: 0})}));
test('docked: the list has no composer; replies retarget the pinned one and send', async () => {
 const {useCommentThread, CommentThreadView, CommentDock} = require('../src/components/comments/CommentSection');
 function Docked() {
  const thread = useCommentThread({postId: 9, commentLocked: false});
  return <><CommentThreadView thread={thread} docked /><CommentDock thread={thread} /></>;
 }
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Docked/>);});
 expect(screen.root.findAllByType(TextInput)).toHaveLength(1);
 expect(screen.root.findByType(TextInput).props.placeholder).toBe('Viết bình luận…');
 await ReactTestRenderer.act(async () => {screen.root.findAllByType(TextButton).filter(item=>item.props.label==='Trả lời')[1].props.onPress();});
 expect(screen.root.findAllByType(TextInput)).toHaveLength(1);
 expect(screen.root.findByType(TextInput).props.placeholder).toBe('Trả lời Reply…');
 await ReactTestRenderer.act(async () => {screen.root.findByType(TextInput).props.onChangeText('Draft');});
 await ReactTestRenderer.act(async () => {send(screen).props.onPress();});
 expect(comments.create).toHaveBeenCalledWith('Draft', 2);
 expect(screen.root.findByType(TextInput).props.placeholder).toBe('Viết bình luận…');
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('docked: guests get a sign-in pill instead of an input', async () => {
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedOut',user:null}} as unknown as ReturnType<typeof useAuth>);
 const {useCommentThread, CommentThreadView, CommentDock} = require('../src/components/comments/CommentSection');
 const onSignIn = jest.fn();
 function Docked() {
  const thread = useCommentThread({postId: 9, commentLocked: false});
  return <><CommentThreadView thread={thread} docked onSignIn={onSignIn} /><CommentDock thread={thread} onSignIn={onSignIn} /></>;
 }
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<Docked/>);});
 expect(screen.root.findAllByType(TextInput)).toHaveLength(0);
 const pills = screen.root.findAll(item=>item.props.accessibilityLabel==='Đăng nhập để bình luận'&&typeof item.props.onPress==='function');
 expect(pills).toHaveLength(1);
 await ReactTestRenderer.act(async () => {pills[0].props.onPress();});
 expect(onSignIn).toHaveBeenCalledTimes(1);
 await ReactTestRenderer.act(async () => screen.unmount());
});
