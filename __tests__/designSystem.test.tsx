import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  AccessibilityInfo,
  Animated,
  Modal,
  Text,
  TextInput,
} from 'react-native';
import { setReducedMotionOverride } from '../src/design/useReducedMotion';
import { EVButton } from '../src/design/Button';
import { FilterChips } from '../src/design/FilterChips';
import { FormField } from '../src/design/FormField';
import { StatusBadge } from '../src/design/Badge';
import { AnimatedNotice, StateView } from '../src/design/Feedback';
import { BottomSheet } from '../src/design/BottomSheet';
import { ListSkeleton } from '../src/design/Skeleton';
import { FadeIn, Pop, PressableScale } from '../src/design/Motion';
import { isLargeText } from '../src/design/useLargeText';

type Renderer = ReactTestRenderer.ReactTestRenderer;

const mounted: Renderer[] = [];

async function render(element: React.ReactElement): Promise<Renderer> {
  let tree!: Renderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(element);
  });
  mounted.push(tree);
  return tree;
}

const texts = (tree: Renderer) =>
  tree.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat(3).join(''));

const byLabel = (tree: Renderer, label: string) =>
  tree.root.find(
    node =>
      node.props.accessibilityLabel === label &&
      typeof node.props.onPress === 'function',
  );

afterEach(async () => {
  // Unmount first: mounted trees would otherwise react to the override reset
  // (and a skeleton could start an endless loop that keeps Jest alive).
  await ReactTestRenderer.act(async () => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
  setReducedMotionOverride(null);
  jest.restoreAllMocks();
});

describe('EVButton', () => {
  test('busy keeps a label, announces busy and blocks presses', async () => {
    const onPress = jest.fn();
    const tree = await render(
      <EVButton label="Gửi bài" busyLabel="Đang gửi…" busy onPress={onPress} />,
    );
    const button = byLabel(tree, 'Gửi bài');
    expect(button.props.accessibilityState).toEqual({
      disabled: true,
      busy: true,
    });
    expect(button.props.disabled).toBe(true);
    expect(texts(tree)).toContain('Đang gửi…');
  });

  test('press calls onPress once', async () => {
    const onPress = jest.fn();
    const tree = await render(<EVButton label="Lưu" onPress={onPress} />);
    await ReactTestRenderer.act(async () =>
      byLabel(tree, 'Lưu').props.onPress(),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('FilterChips', () => {
  const options = [
    { key: 'pending', label: 'Chờ xử lý' },
    { key: 'resolved', label: 'Đã xử lý', count: 3 },
  ] as const;

  test('selected chip is announced as selected, not disabled', async () => {
    const tree = await render(
      <FilterChips options={options} value="pending" onChange={jest.fn()} />,
    );
    expect(byLabel(tree, 'Chờ xử lý').props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    expect(byLabel(tree, 'Đã xử lý · 3').props.accessibilityState).toEqual({
      selected: false,
      disabled: false,
    });
  });

  test('changes only when another chip is pressed', async () => {
    const onChange = jest.fn();
    const tree = await render(
      <FilterChips options={options} value="pending" onChange={onChange} />,
    );
    await ReactTestRenderer.act(async () =>
      byLabel(tree, 'Chờ xử lý').props.onPress(),
    );
    expect(onChange).not.toHaveBeenCalled();
    await ReactTestRenderer.act(async () =>
      byLabel(tree, 'Đã xử lý · 3').props.onPress(),
    );
    expect(onChange).toHaveBeenCalledWith('resolved');
  });
});

describe('FormField', () => {
  test('shows the error under the field and as the input hint', async () => {
    const tree = await render(
      <FormField
        label="Tiêu đề"
        required
        value="abc"
        error="Tiêu đề quá ngắn"
      />,
    );
    const input = tree.root.findByType(TextInput);
    expect(input.props.accessibilityLabel).toBe('Tiêu đề');
    expect(input.props.accessibilityHint).toBe('Tiêu đề quá ngắn');
    expect(texts(tree)).toContain('Tiêu đề quá ngắn');
  });

  test('counts characters by code point', async () => {
    const tree = await render(
      <FormField label="Nội dung" value="Việt 👏" counterMax={5} />,
    );
    expect(texts(tree)).toContain('6/5');
  });
});

test('StatusBadge exposes its state as text', async () => {
  const tree = await render(
    <StatusBadge label="Bị từ chối" tone="danger" icon="x-circle" />,
  );
  expect(
    tree.root.findByProps({ accessibilityLabel: 'Trạng thái: Bị từ chối' }),
  ).toBeTruthy();
});

test('AnimatedNotice is announced to VoiceOver', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await render(<AnimatedNotice message="Đã lưu thay đổi" tone="success" />);
  expect(announce).toHaveBeenCalledWith('Đã lưu thay đổi');
});

test('StateView renders an action only when both label and handler exist', async () => {
  const onAction = jest.fn();
  const tree = await render(
    <StateView
      icon="wifi-off"
      title="Không tải được"
      tone="error"
      actionLabel="Thử lại"
      onAction={onAction}
    />,
  );
  await ReactTestRenderer.act(async () =>
    byLabel(tree, 'Thử lại').props.onPress(),
  );
  expect(onAction).toHaveBeenCalledTimes(1);
});

describe('BottomSheet', () => {
  test('ignores close requests while not dismissible', async () => {
    const onClose = jest.fn();
    const tree = await render(
      <BottomSheet
        visible
        title="Báo cáo"
        onClose={onClose}
        dismissible={false}
      >
        <Text>Nội dung</Text>
      </BottomSheet>,
    );
    expect(tree.root.findByType(Modal).props.visible).toBe(true);
    await ReactTestRenderer.act(async () =>
      tree.root.findByType(Modal).props.onRequestClose(),
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  test('is not mounted before it is opened', async () => {
    const tree = await render(
      <BottomSheet visible={false} title="Báo cáo" onClose={jest.fn()}>
        <Text>Nội dung</Text>
      </BottomSheet>,
    );
    expect(tree.root.findByType(Modal).props.visible).toBe(false);
  });
});

describe('Reduce Motion', () => {
  test('skeleton does not pulse', async () => {
    setReducedMotionOverride(true);
    const loop = jest.spyOn(Animated, 'loop');
    const tree = await render(<ListSkeleton variant="post" />);
    expect(loop).not.toHaveBeenCalled();
    expect(
      tree.root.findByProps({ accessibilityLabel: 'Đang tải dữ liệu' }).props
        .accessibilityState,
    ).toEqual({ busy: true });
  });

  test('skeleton pulses otherwise and stops on unmount', async () => {
    setReducedMotionOverride(false);
    const stop = jest.fn();
    jest
      .spyOn(Animated, 'loop')
      .mockReturnValue({ start: jest.fn(), stop, reset: jest.fn() });
    const tree = await render(<ListSkeleton variant="comment" />);
    await ReactTestRenderer.act(async () => tree.unmount());
    expect(stop).toHaveBeenCalled();
  });

  test('press uses an opacity dim instead of a scale animation', async () => {
    setReducedMotionOverride(true);
    const timing = jest.spyOn(Animated, 'timing');
    const tree = await render(
      <PressableScale accessibilityLabel="Thẻ" onPress={jest.fn()}>
        <Text>Thẻ</Text>
      </PressableScale>,
    );
    const pressable = byLabel(tree, 'Thẻ');
    await ReactTestRenderer.act(async () => {
      pressable.props.onPressIn?.({});
      pressable.props.onPressOut?.({});
    });
    expect(timing).not.toHaveBeenCalled();
  });

  test('pop does not spring and fade-in does not translate', async () => {
    setReducedMotionOverride(true);
    const spring = jest.spyOn(Animated, 'spring');
    const tree = await render(
      <FadeIn>
        <Pop active={false}>
          <Text>♥</Text>
        </Pop>
      </FadeIn>,
    );
    await ReactTestRenderer.act(async () => {
      tree.update(
        <FadeIn>
          <Pop active>
            <Text>♥</Text>
          </Pop>
        </FadeIn>,
      );
    });
    expect(spring).not.toHaveBeenCalled();
    const style = [tree.root.findAllByType(Animated.View)[0].props.style].flat(
      3,
    );
    expect(style.some(item => item?.transform?.[0]?.translateY === 0)).toBe(
      true,
    );
  });

  test('pop springs when turned on with motion allowed', async () => {
    setReducedMotionOverride(false);
    const spring = jest.spyOn(Animated, 'spring');
    const tree = await render(
      <Pop active={false}>
        <Text>♥</Text>
      </Pop>,
    );
    await ReactTestRenderer.act(async () =>
      tree.update(
        <Pop active>
          <Text>♥</Text>
        </Pop>,
      ),
    );
    expect(spring).toHaveBeenCalledTimes(1);
  });
});

test('isLargeText switches at accessibility text sizes', () => {
  expect(isLargeText(1)).toBe(false);
  expect(isLargeText(1.35)).toBe(false);
  expect(isLargeText(1.5)).toBe(true);
  expect(isLargeText(3.1)).toBe(true);
});
