import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { authApi } from '../../api/auth.api';
import { statusOf } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { validateNewPassword } from '../../auth/validation';
import { Button, Field, Notice, TextButton } from '../../components/ui';
import { useSubmission } from '../../hooks/useSubmission';
import type { AuthStackParams } from '../../navigation/types';
import { colors, type } from '../../theme';
import { AuthFrame } from './AuthFrame';

type Props<T extends keyof AuthStackParams> = NativeStackScreenProps<
  AuthStackParams,
  T
>;

function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email);
}

function normalizedEmail(email: string) {
  return email.trim().toLowerCase();
}

function EmailField({
  value,
  update,
  editable,
}: {
  value: string;
  update: (value: string) => void;
  editable: boolean;
}) {
  return (
    <Field
      label="Địa chỉ email"
      icon="mail"
      placeholder="ban@example.com"
      value={value}
      onChangeText={update}
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      editable={editable}
    />
  );
}

export function LoginScreen({ navigation, route }: Props<'Login'>) {
  const { signIn } = useAuth();
  const { busy, error, setError, submit } = useSubmission();
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [password, setPassword] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const prefilledEmail = route.params?.email;
  // Opened from the app as a guest: the sheet can close without signing in.
  const root = navigation.getParent();
  const close = root?.canGoBack() ? () => root.goBack() : undefined;

  useEffect(() => {
    if (prefilledEmail) {
      setEmail(prefilledEmail);
      setError('');
    }
  }, [prefilledEmail, setError]);

  function login() {
    submit(async () => {
      setNeedsVerification(false);
      const address = normalizedEmail(email);
      if (!validEmail(address) || !password) {
        throw new Error('Nhập địa chỉ email hợp lệ và mật khẩu.');
      }
      try {
        await signIn(address, password);
      } catch (failure) {
        setNeedsVerification(statusOf(failure) === 401);
        throw failure;
      }
    });
  }

  return (
    <AuthFrame
      cover
      title="Đăng nhập"
      detail={route.params?.reason ?? 'Dùng tài khoản Blog của bạn.'}
      onClose={close}
    >
      <View style={styles.form}>
        <EmailField
          value={email}
          editable={!busy}
          update={value => {
            setEmail(value);
            setNeedsVerification(false);
          }}
        />
        <Field
          label="Mật khẩu"
          icon="lock"
          placeholder="Nhập mật khẩu"
          password
          autoComplete="current-password"
          autoCapitalize="none"
          editable={!busy}
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={login}
        />
        <View style={styles.forgot}>
          <TextButton
            label="Quên mật khẩu?"
            disabled={busy}
            onPress={() => navigation.navigate('ForgotPassword')}
          />
        </View>
        {error ? (
          <Notice message={error} />
        ) : (
          route.params?.message && (
            <Notice message={route.params.message} tone="success" />
          )
        )}
        {needsVerification && (
          <TextButton
            label="Xác thực email"
            onPress={() =>
              navigation.navigate('VerifyOTP', {
                email: normalizedEmail(email),
              })
            }
          />
        )}
        <Button
          label="Đăng nhập"
          icon="arrow-right"
          busy={busy}
          onPress={login}
        />
      </View>
      <View style={styles.footer}>
        <Text style={type.muted}>Chưa có tài khoản?</Text>
        <TextButton
          label="Tạo tài khoản"
          disabled={busy}
          onPress={() => navigation.navigate('Register')}
        />
      </View>
    </AuthFrame>
  );
}

export function RegisterScreen({ navigation }: Props<'Register'>) {
  const { busy, error, submit } = useSubmission();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');

  function register() {
    submit(async () => {
      const address = normalizedEmail(email);
      if (!name.trim() || !validEmail(address)) {
        throw new Error('Nhập tên hiển thị và địa chỉ email hợp lệ.');
      }
      validateNewPassword(password, confirmation);
      await authApi.register(name.trim(), address, password);
      navigation.replace('VerifyOTP', { email: address });
    });
  }

  return (
    <AuthFrame
      title="Tạo tài khoản"
      detail="Dùng email bạn có thể truy cập để nhận mã xác thực."
      back={navigation.goBack}
    >
      <Field
        label="Tên hiển thị"
        icon="user"
        placeholder="Tên của bạn"
        autoComplete="name"
        autoCapitalize="words"
        value={name}
        onChangeText={setName}
        editable={!busy}
      />
      <EmailField value={email} update={setEmail} editable={!busy} />
      <Field
        label="Mật khẩu"
        icon="lock"
        placeholder="Ít nhất 6 ký tự"
        password
        autoComplete="new-password"
        autoCapitalize="none"
        value={password}
        onChangeText={setPassword}
        editable={!busy}
      />
      <Field
        label="Nhập lại mật khẩu"
        icon="lock"
        placeholder="Xác nhận mật khẩu"
        password
        autoCapitalize="none"
        value={confirmation}
        onChangeText={setConfirmation}
        editable={!busy}
        onSubmitEditing={register}
      />
      {error && <Notice message={error} />}
      <Button
        label="Đăng ký"
        icon="arrow-right"
        busy={busy}
        onPress={register}
      />
    </AuthFrame>
  );
}

export function VerifyOTPScreen({ navigation, route }: Props<'VerifyOTP'>) {
  const { email } = route.params;
  const { busy, error, submit } = useSubmission();
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);

  function verify() {
    submit(async () => {
      if (otp.length !== 6) {
        throw new Error('Nhập đủ 6 chữ số trong email.');
      }
      await authApi.verifyEmail(email, otp);
      navigation.popTo('Login', {
        email,
        message: 'Email đã được xác thực. Bạn có thể đăng nhập.',
      });
    });
  }

  return (
    <AuthFrame
      title="Xác thực email"
      detail={`Nhập mã 6 số được gửi đến ${email}.`}
      back={navigation.goBack}
    >
      <Field
        label="Mã xác thực"
        icon="hash"
        placeholder="000000"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        maxLength={6}
        editable={!busy}
        value={otp}
        onChangeText={value => setOtp(value.replace(/[^0-9]/g, ''))}
        style={styles.code}
      />
      {error ? (
        <Notice message={error} />
      ) : (
        sent && (
          <Notice
            tone="success"
            message="Mã mới đã được gửi. Hãy kiểm tra hộp thư."
          />
        )
      )}
      <Button label="Xác thực" icon="check" busy={busy} onPress={verify} />
      <TextButton
        label="Gửi lại mã"
        disabled={busy}
        onPress={() =>
          submit(async () => {
            setSent(false);
            await authApi.resendOtp(email);
            setSent(true);
          })
        }
      />
    </AuthFrame>
  );
}

export function ForgotPasswordScreen({ navigation }: Props<'ForgotPassword'>) {
  const { busy, error, submit } = useSubmission();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <AuthFrame
      title="Quên mật khẩu"
      detail="Nhập email để nhận liên kết đặt lại mật khẩu."
      back={navigation.goBack}
    >
      <EmailField
        value={email}
        update={value => {
          setEmail(value);
          setSent(false);
        }}
        editable={!busy}
      />
      {error ? (
        <Notice message={error} />
      ) : (
        sent && (
          <Notice
            tone="success"
            message="Hãy kiểm tra email để lấy liên kết đặt lại mật khẩu."
          />
        )
      )}
      <Button
        label="Gửi liên kết"
        icon="send"
        busy={busy}
        onPress={() =>
          submit(async () => {
            const address = normalizedEmail(email);
            if (!validEmail(address)) {
              throw new Error('Nhập địa chỉ email hợp lệ.');
            }
            await authApi.forgotPassword(address);
            setSent(true);
          })
        }
      />
      <TextButton
        label="Tôi đã có liên kết đặt lại"
        disabled={busy}
        onPress={() => navigation.navigate('ResetPassword')}
      />
    </AuthFrame>
  );
}

function resetToken(input: string) {
  const value = input.trim();
  if (!/^https?:\/\//i.test(value)) {
    return value;
  }
  try {
    return new URL(value).searchParams.get('token') ?? '';
  } catch {
    return '';
  }
}

export function ResetPasswordScreen({ navigation }: Props<'ResetPassword'>) {
  const { busy, error, submit } = useSubmission();
  const [link, setLink] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  return (
    <AuthFrame
      title="Đặt lại mật khẩu"
      detail="Dán liên kết hoặc mã nhận được từ email đặt lại mật khẩu."
      back={navigation.goBack}
    >
      <Field
        label="Liên kết hoặc mã"
        icon="link"
        placeholder="Dán từ email"
        value={link}
        onChangeText={setLink}
        editable={!busy}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Field
        label="Mật khẩu mới"
        icon="lock"
        placeholder="Ít nhất 6 ký tự"
        password
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        editable={!busy}
      />
      <Field
        label="Nhập lại mật khẩu"
        icon="lock"
        placeholder="Xác nhận mật khẩu"
        password
        value={confirmation}
        onChangeText={setConfirmation}
        editable={!busy}
      />
      {error && <Notice message={error} />}
      <Button
        label="Lưu mật khẩu mới"
        icon="check"
        busy={busy}
        onPress={() =>
          submit(async () => {
            const token = resetToken(link);
            if (!token) {
              throw new Error('Liên kết hoặc mã đặt lại chưa hợp lệ.');
            }
            validateNewPassword(password, confirmation);
            await authApi.resetPassword(token, password);
            navigation.popTo('Login', {
              message: 'Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.',
            });
          })
        }
      />
    </AuthFrame>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  forgot: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: -10,
    marginBottom: -6,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 6,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 4,
  },
  code: {
    ...type.mono,
    color: colors.ink,
    letterSpacing: 10,
    fontSize: 22,
    lineHeight: 28,
  },
});
