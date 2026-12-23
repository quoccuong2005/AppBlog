import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { authApi } from '../../api/auth.api';
import { statusOf } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { validateNewPassword } from '../../auth/validation';
import { Notice } from '../../components/ui';
import { useSubmission } from '../../hooks/useSubmission';
import type { AuthStackParams } from '../../navigation/types';
import { colors } from '../../theme';
import { AuthButton, AuthField, AuthFrame, AuthLink } from './AuthFrame';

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
    <AuthField
      label="Địa chỉ email"
      placeholder="ban@vidu.com"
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
      detail={
        route.params?.reason ?? 'Đăng nhập để thích, bình luận và viết bài.'
      }
      onClose={close}
      footer={
        <AuthButton
          label="Tạo tài khoản mới"
          outline
          disabled={busy}
          onPress={() => navigation.navigate('Register')}
        />
      }
    >
      <EmailField
        value={email}
        editable={!busy}
        update={value => {
          setEmail(value);
          setNeedsVerification(false);
        }}
      />
      <AuthField
        label="Mật khẩu"
        placeholder="Mật khẩu"
        password
        autoComplete="current-password"
        autoCapitalize="none"
        editable={!busy}
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={login}
      />
      {error ? (
        <Notice message={error} />
      ) : (
        route.params?.message && (
          <Notice message={route.params.message} tone="success" />
        )
      )}
      {needsVerification && (
        <AuthLink
          label="Xác thực email"
          onPress={() =>
            navigation.navigate('VerifyOTP', {
              email: normalizedEmail(email),
            })
          }
        />
      )}
      <View style={styles.primary}>
        <AuthButton label="Đăng nhập" busy={busy} onPress={login} />
      </View>
      <AuthLink
        label="Quên mật khẩu?"
        disabled={busy}
        onPress={() => navigation.navigate('ForgotPassword')}
      />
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
      footer={
        <View style={styles.switchRow}>
          <Text style={styles.switchText}>Đã có tài khoản?</Text>
          <AuthLink
            label="Đăng nhập"
            disabled={busy}
            onPress={() => navigation.navigate('Login')}
          />
        </View>
      }
    >
      <AuthField
        label="Tên hiển thị"
        placeholder="Tên mọi người sẽ thấy"
        autoComplete="name"
        autoCapitalize="words"
        value={name}
        onChangeText={setName}
        editable={!busy}
      />
      <EmailField value={email} update={setEmail} editable={!busy} />
      <AuthField
        label="Mật khẩu"
        placeholder="Ít nhất 6 ký tự"
        password
        autoComplete="new-password"
        autoCapitalize="none"
        value={password}
        onChangeText={setPassword}
        editable={!busy}
      />
      <AuthField
        label="Nhập lại mật khẩu"
        placeholder="Nhập lại mật khẩu"
        password
        autoCapitalize="none"
        value={confirmation}
        onChangeText={setConfirmation}
        editable={!busy}
        onSubmitEditing={register}
      />
      {error && <Notice message={error} />}
      <View style={styles.primary}>
        <AuthButton label="Đăng ký" busy={busy} onPress={register} />
      </View>
    </AuthFrame>
  );
}

const CODE_LENGTH = 6;

/**
 * Six digit boxes over one real input: the input (transparent, on top) keeps
 * the number pad, paste and one-time-code autofill; the boxes only draw the
 * digits and mark the next one while typing.
 */
function CodeBoxes({
  value,
  editable,
  onChange,
  onSubmit,
}: {
  value: string;
  editable: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
}) {
  const [focused, setFocused] = useState(false);
  const digits = Array.from({ length: CODE_LENGTH }, (_, i) => value[i] ?? '');
  return (
    <View style={styles.codeWrap}>
      <View
        style={styles.codeRow}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {digits.map((digit, index) => {
          const current =
            focused &&
            (index === value.length ||
              (value.length === CODE_LENGTH && index === CODE_LENGTH - 1));
          return (
            <View
              key={index}
              style={[styles.codeBox, current && styles.codeBoxCurrent]}
            >
              <Text allowFontScaling={false} style={styles.codeDigit}>
                {digit}
              </Text>
            </View>
          );
        })}
      </View>
      <TextInput
        accessibilityLabel="Mã xác thực"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={CODE_LENGTH}
        editable={editable}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        caretHidden
        style={styles.codeInput}
      />
    </View>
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
      detail={
        <>
          Nhập mã 6 số được gửi đến <Text style={styles.strong}>{email}</Text>.
        </>
      }
      back={navigation.goBack}
    >
      <CodeBoxes
        value={otp}
        editable={!busy}
        onChange={value => setOtp(value.replace(/[^0-9]/g, ''))}
        onSubmit={verify}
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
      <View style={styles.primary}>
        <AuthButton label="Xác thực" busy={busy} onPress={verify} />
      </View>
      <AuthLink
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
      <View style={styles.primary}>
        <AuthButton
          label="Gửi liên kết"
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
      </View>
      <AuthLink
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
      <AuthField
        label="Liên kết hoặc mã"
        placeholder="Dán vào đây"
        value={link}
        onChangeText={setLink}
        editable={!busy}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <AuthField
        label="Mật khẩu mới"
        placeholder="Ít nhất 6 ký tự"
        password
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        editable={!busy}
      />
      <AuthField
        label="Nhập lại mật khẩu"
        placeholder="Nhập lại mật khẩu mới"
        password
        value={confirmation}
        onChangeText={setConfirmation}
        editable={!busy}
      />
      {error && <Notice message={error} />}
      <View style={styles.primary}>
        <AuthButton
          label="Lưu mật khẩu mới"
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
      </View>
    </AuthFrame>
  );
}

const styles = StyleSheet.create({
  primary: { marginTop: 8 },
  switchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: 4,
  },
  switchText: { fontSize: 15, lineHeight: 20, color: colors.muted },
  strong: { color: colors.ink, fontWeight: '600' },
  codeWrap: { position: 'relative' },
  codeRow: { flexDirection: 'row', gap: 8 },
  codeBox: {
    flex: 1,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    borderWidth: 2,
    borderColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxCurrent: { borderColor: colors.ink },
  codeDigit: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  // Covers the boxes so a tap anywhere focuses it; its own text is invisible.
  codeInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    color: 'transparent',
    fontSize: 1,
    opacity: 0.02,
  },
});
