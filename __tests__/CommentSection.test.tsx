import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {TextInput} from 'react-native';
import {CommentSection} from '../src/components/comments/CommentSection';
import {Button, TextButton} from '../src/components/ui';
import {useComments} from '../src/hooks/useComments';
import {useAuth} from '../src/auth/AuthContext';

jest.mock('../src/hooks/useComments', () => ({useComments: jest.fn()}));
jest.mock('../src/auth/AuthContext', () => ({useAuth: jest.fn()}));
const sample = {id:1,postId:9,parentId:null,authorId:7,authorName:'Author',authorAvatar:null,content:'Hi',createdAt:null,updatedAt:null,hidden:false,replies:[{id:2,postId:9,parentId:1,authorId:8,authorName:'Reply',authorAvatar:null,content:'Hello',createdAt:null,updatedAt:null,hidden:false,replies:[]}]};
const state = () => ({items:[sample],total:2,mode:'ready',error:'',busy:false,refresh:jest.fn(),retry:jest.fn(),loadMore:jest.fn(),hasNext:false,create:jest.fn().mockResolvedValue(true),edit:jest.fn().mockResolvedValue(true),remove:jest.fn().mockResolvedValue(true),toggleHide:jest.fn().mockResolvedValue(true),report:jest.fn().mockResolvedValue(true)});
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
