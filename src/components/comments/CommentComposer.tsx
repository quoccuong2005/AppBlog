import React from 'react';
import {KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View} from 'react-native';
import {Button, TextButton} from '../ui';
import {colors, type} from '../../theme';

export const COMMENT_MAX_LENGTH = 2000; // Client guard; Production limit is not documented.
export function CommentComposer({value, onChange, onSubmit, onCancel, target, busy, disabled}: {
  value: string; onChange: (value: string) => void; onSubmit: () => void; onCancel: () => void;
  target: string | null; busy: boolean; disabled: boolean;
}) {
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    {target && <View style={styles.target}><Text style={type.small}>{target}</Text><TextButton label="Hủy" onPress={onCancel} /></View>}
    <TextInput accessibilityLabel="Nội dung bình luận" multiline placeholder="Viết bình luận..." value={value} onChangeText={onChange} maxLength={COMMENT_MAX_LENGTH} editable={!busy && !disabled} style={styles.input} />
    <View style={styles.actions}><Text style={type.small}>{value.length}/{COMMENT_MAX_LENGTH}</Text><Button label="Gửi bình luận" onPress={onSubmit} busy={busy} disabled={disabled || !value.trim() || value.length > COMMENT_MAX_LENGTH} /></View>
  </KeyboardAvoidingView>;
}
const styles = StyleSheet.create({target:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},input:{borderColor:colors.line,borderWidth:1,borderRadius:14,minHeight:85,textAlignVertical:'top',padding:12,color:colors.ink,backgroundColor:colors.surface},actions:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:8}});
