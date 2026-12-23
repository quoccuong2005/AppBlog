import React, { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LogoMark } from '../components/LogoMark';
import { Icon, type IconName } from '../design/Icon';
import { HEADING_FONT_SCALE, ev } from '../design/tokens';
import { useReducedMotion } from '../design/useReducedMotion';
import type { RootStackParams } from '../navigation/types';
import { markWelcomeSeen } from '../storage/firstRun';
import { colors } from '../theme';
import { AuthButton, AuthLink } from './auth/AuthFrame';

/**
 * First launch for someone not signed in: three short intro steps, then the
 * start screen ("Đăng nhập", "Tạo tài khoản mới", "Xem bài viết trước").
 * The pictures only explain what the app already does; they are drawings,
 * not data, and are hidden from VoiceOver.
 */
const STEPS: { title: string; body: string; art: ReactNode }[] = [
  {
    title: 'Đọc theo chuyên mục',
    body: 'Chọn chủ đề bạn quan tâm và đọc các bài viết đã được duyệt, không cần đăng nhập.',
    art: <ReadArt />,
  },
  {
    title: 'Viết bài, Admin duyệt',
    body: 'Bài của bạn được Admin xem trước khi hiện công khai. Nếu bị từ chối, bạn sẽ thấy lý do để sửa.',
    art: <WriteArt />,
  },
  {
    title: 'Bình luận và nhận thông báo',
    body: 'Trao đổi dưới mỗi bài viết. Bạn được báo khi bài được duyệt hoặc có bình luận mới.',
    art: <TalkArt />,
  },
];

export function WelcomeScreen({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<'intro' | 'start'>('intro');
  return phase === 'intro' ? (
    <IntroSteps onFinish={() => setPhase('start')} />
  ) : (
    <StartScreen onBrowse={onDone} />
  );
}

function IntroSteps({ onFinish }: { onFinish: () => void }) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const pager = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [page, setPage] = useState(0);
  const last = STEPS.length - 1;

  const next = () => {
    if (page >= last) {
      onFinish();
      return;
    }
    pager.current?.scrollTo({ x: (page + 1) * width, animated: !reduced });
    setPage(page + 1);
  };
  const onSwipe = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) =>
      setPage(Math.round(e.nativeEvent.contentOffset.x / width)),
    [width],
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <AuthLink label="Bỏ qua" muted onPress={onFinish} />
      </View>
      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onSwipe}
        style={styles.pager}
      >
        {STEPS.map(step => (
          <ScrollView
            key={step.title}
            style={{ width }}
            contentContainerStyle={styles.page}
          >
            <View
              style={styles.art}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              {step.art}
            </View>
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={HEADING_FONT_SCALE}
              style={styles.stepTitle}
            >
              {step.title}
            </Text>
            <Text style={styles.stepBody}>{step.body}</Text>
          </ScrollView>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <View
          accessible
          accessibilityLabel={`Bước ${page + 1} trên ${STEPS.length}`}
          style={styles.dots}
        >
          {STEPS.map((step, i) => (
            <View
              key={step.title}
              style={[styles.dot, i === page && styles.dotActive]}
            />
          ))}
        </View>
        <AuthButton
          label={page >= last ? 'Bắt đầu' : 'Tiếp tục'}
          onPress={next}
        />
      </View>
    </SafeAreaView>
  );
}

function StartScreen({ onBrowse }: { onBrowse: () => void }) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  // Opening sign-in counts as having seen the welcome: if the sheet is closed
  // the welcome stays for now, but the next launch opens the app directly.
  const signIn = () => {
    markWelcomeSeen();
    navigation.navigate('Auth', { screen: 'Login', params: {} });
  };
  const register = () => {
    markWelcomeSeen();
    navigation.navigate('Auth', { screen: 'Register' });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.start}>
        <LogoMark size={48} />
        <View style={styles.startBottom}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={HEADING_FONT_SCALE}
            style={styles.display}
          >
            Blog của cộng đồng, do cộng đồng viết.
          </Text>
          <Text style={styles.lead}>
            Đọc bài theo chuyên mục, viết bài gửi Admin duyệt và bình luận cùng
            mọi người.
          </Text>
          <View style={styles.actions}>
            <AuthButton label="Đăng nhập" onPress={signIn} />
            <AuthButton label="Tạo tài khoản mới" outline onPress={register} />
            <AuthLink label="Xem bài viết trước" onPress={onBrowse} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ---- Step pictures ---------------------------------------------------- */

function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

function Chip({ label, on = false }: { label: string; on?: boolean }) {
  return (
    <View style={[styles.chip, on && styles.chipOn]}>
      {on ? <Icon name="check" size={13} color={colors.surface} /> : null}
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </View>
  );
}

function IconLine({
  icon,
  label,
  color = colors.muted,
}: {
  icon: IconName;
  label: string;
  color?: string;
}) {
  return (
    <View style={styles.row}>
      <Icon name={icon} size={18} color={color} />
      <Text style={[styles.caption, styles.strong, { color }]}>{label}</Text>
    </View>
  );
}

function Avatar({ initial }: { initial: string }) {
  return (
    <View style={styles.avatar}>
      <Text style={styles.avatarText}>{initial}</Text>
    </View>
  );
}

function ReadArt() {
  return (
    <>
      <View style={styles.chips}>
        <Chip label="Backend" />
        <Chip label="Bảo mật" />
        <Chip label="Trí tuệ nhân tạo" on />
        <Chip label="Lập trình web" />
        <Chip label="DevOps & Cloud" />
      </View>
      <Card>
        <View style={styles.row}>
          <Avatar initial="Y" />
          <Text style={[styles.caption, styles.strong, styles.ink]}>
            YoungTruong
          </Text>
          <Text style={styles.caption}>Trí tuệ nhân tạo</Text>
        </View>
        <Text style={styles.cardTitle}>
          Embedding và tìm kiếm ngữ nghĩa: hiểu bằng ví dụ đơn giản
        </Text>
        <View style={styles.row}>
          <Icon name="heart" size={16} color={colors.muted} />
          <Text style={styles.caption}>24</Text>
          <Icon name="message-circle" size={16} color={colors.muted} />
          <Text style={styles.caption}>6</Text>
        </View>
      </Card>
    </>
  );
}

function WriteArt() {
  return (
    <>
      <Card>
        <IconLine icon="file-text" label="Bài viết của bạn" />
        <Text style={styles.cardTitle}>
          Phân quyền theo vai trò (RBAC) cho ứng dụng nhỏ
        </Text>
        <View style={styles.status}>
          <Text style={[styles.caption, styles.strong, styles.ink]}>
            Chờ duyệt
          </Text>
        </View>
      </Card>
      <Icon name="arrow-down" size={18} color={colors.muted} />
      <Card>
        <IconLine
          icon="check-circle"
          label="Admin đã duyệt"
          color={colors.success}
        />
        <Text style={styles.cardBody}>
          Bài viết hiện trên Trang chủ và trong chuyên mục của nó.
        </Text>
      </Card>
    </>
  );
}

function TalkArt() {
  return (
    <>
      <Card>
        <Comment
          initial="M"
          name="Minh Anh"
          time="5 phút trước"
          text="Ví dụ về embedding dễ hiểu quá, cảm ơn bạn!"
        />
        <Comment
          initial="Y"
          name="YoungTruong"
          time="Vừa xong"
          text="Mình sẽ viết thêm phần so sánh các mô hình."
        />
      </Card>
      <Card>
        <View style={styles.row}>
          <View style={styles.bell}>
            <Icon name="bell" size={18} color={colors.ink} />
          </View>
          <Text style={[styles.cardBody, styles.flex]}>
            Minh Anh đã bình luận bài viết của bạn.
          </Text>
        </View>
      </Card>
    </>
  );
}

function Comment(props: {
  initial: string;
  name: string;
  time: string;
  text: string;
}) {
  return (
    <View style={styles.comment}>
      <Avatar initial={props.initial} />
      <View style={styles.flex}>
        <Text style={styles.caption}>
          <Text style={[styles.strong, styles.ink]}>{props.name}</Text>
          {'  '}
          {props.time}
        </Text>
        <Text style={styles.cardBody}>{props.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
  },
  pager: { flex: 1 },
  page: { paddingHorizontal: 24, paddingBottom: 16, gap: 10 },
  art: {
    backgroundColor: ev.subtleSurface,
    borderRadius: 24,
    padding: 20,
    gap: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 360,
    marginBottom: 18,
  },
  stepTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: colors.ink,
  },
  stepBody: { fontSize: 15, lineHeight: 21, color: colors.muted },
  footer: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 12, gap: 20 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: ev.hairline,
  },
  dotActive: { width: 20, backgroundColor: colors.ink },

  start: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 12,
    gap: 40,
  },
  startBottom: { gap: 12 },
  display: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    color: colors.ink,
  },
  lead: { fontSize: 15, lineHeight: 21, color: colors.muted },
  actions: { gap: 12, marginTop: 12 },

  card: {
    alignSelf: 'stretch',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ev.hairline,
    padding: 16,
    gap: 10,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignSelf: 'stretch',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: ev.hairline,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  chipTextOn: { color: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  caption: { fontSize: 13, lineHeight: 18, color: colors.muted },
  strong: { fontWeight: '600' },
  ink: { color: colors.ink },
  cardTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
    color: colors.ink,
  },
  cardBody: { fontSize: 15, lineHeight: 20, color: colors.ink },
  status: {
    alignSelf: 'flex-start',
    backgroundColor: ev.highlight,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: ev.highlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  comment: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ev.highlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
});
