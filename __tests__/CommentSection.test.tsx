import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Alert, TextInput} from 'react-native';
import {CommentSection} from '../src/components/comments/CommentSection';
import {ReasonSheet} from '../src/components/feed/ReasonSheet';
import {Button, TextButton} from '../src/components/ui';
import {useComments} from '../src/hooks/useComments';
import {useAuth} from '../src/auth/AuthContext';

jest.mock('../src/hooks/useComments', () => ({useComments: jest.fn()}));
jest.mock('../src/auth/AuthContext', () => ({useAuth: jest.fn()}));
const sample = {id:1,postId:9,parentId:null,authorId:7,authorName:'Author',authorAvatar:null,content:'Hi',createdAt:null,updatedAt:null,hidden:false,replies:[{id:2,postId:9,parentId:1,authorId:8,authorName:'Reply',authorAvatar:null,content:'Hello',createdAt:null,updatedAt:null,hidden:false,replies:[]}]};
const state = () => ({items:[sample],total:2,hasLoaded:true,mode:'ready',error:'',busy:false,refresh:jest.fn(),retry:jest.fn(),loadMore:jest.fn(),hasNext:false,create:jest.fn().mockResolvedValue(true),edit:jest.fn().mockResolvedValue(true),remove:jest.fn().mockResolvedValue(true),toggleHide:jest.fn().mockResolvedValue(true),report:jest.fn().mockResolvedValue(true)});
let comments = state();
beforeEach(() => {comments=state();jest.mocked(useComments).mockImplementation(() => comments as unknown as ReturnType<typeof useComments>);jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:7,name:'Author',email:'a@test',role:'user'}}} as ReturnType<typeof useAuth>);});
afterEach(() => jest.clearAllMocks());
const labels = (screen: ReactTestRenderer.ReactTestRenderer) => screen.root.findAllByType(TextButton).map(item => item.props.label);

test('renders nested replies and permits own edit, while hiding admin action', async () => {
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 expect(screen.root.findAllByType(TextInput)).toHaveLength(1);
 expect(labels(screen)).toContain('Trả lời');
 expect(labels(screen)).toContain('Sửa');
 expect(labels(screen)).not.toContain('Ẩn');
 expect(screen.root.findAll(node=>node.props.children==='Hello').length).toBeGreaterThan(0);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('locked comments remain readable and cannot submit or reply', async () => {
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked/>);});
 expect(labels(screen)).not.toContain('Trả lời');
 expect(screen.root.findAllByType(TextInput)).toHaveLength(0);
 expect(screen.root.findAllByType(Button)).toHaveLength(0);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('failed create keeps draft for retry and sends reply parent ID', async () => {
 comments.create.mockRejectedValueOnce(new Error('network'));
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 await ReactTestRenderer.act(async () => {screen.root.findAllByType(TextButton).find(item=>item.props.label==='Trả lời')!.props.onPress();});
 await ReactTestRenderer.act(async () => {screen.root.findByType(TextInput).props.onChangeText('Draft');});
 await ReactTestRenderer.act(async () => {screen.root.findByType(Button).props.onPress();});
 expect(screen.root.findByType(TextInput).props.value).toBe('Draft');
 expect(comments.create).toHaveBeenCalledWith('Draft',1);
 await ReactTestRenderer.act(async () => screen.unmount());
});

test('report remains open and does not claim success when mutation is locked', async () => {
 comments.report.mockResolvedValueOnce(false);
 const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false}/>);});
 await ReactTestRenderer.act(async () => {screen.root.findAllByType(TextButton).find(item=>item.props.label==='Báo cáo')!.props.onPress();});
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
 comments.mode = 'initial';
 const onCountChange = jest.fn();
 let screen!: ReactTestRenderer.ReactTestRenderer;
 await ReactTestRenderer.act(async () => {screen=ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false} onCountChange={onCountChange}/>);});
 expect(screen.root.findAllByProps({accessibilityRole:'header'}).map(item=>item.props.children)).toContain('Bình luận');
 expect(onCountChange).not.toHaveBeenCalled();
 comments.hasLoaded = true;
 comments.mode = 'ready';
 await ReactTestRenderer.act(async () => {screen.update(<CommentSection postId={9} commentLocked={false} onCountChange={onCountChange}/>);});
 expect(screen.root.findAllByProps({accessibilityRole:'header'}).map(item=>item.props.children)).toContain('Bình luận (0)');
 expect(onCountChange).toHaveBeenCalledWith(0);
 await ReactTestRenderer.act(async () => screen.unmount());
});
