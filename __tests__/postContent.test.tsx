import React from 'react';
import { ScrollView, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { categoryApi } from '../src/api/category.api';
import type { Category } from '../src/api/content.models';
import { PostContent } from '../src/components/PostContent';
import { PostForm } from '../src/components/PostForm';
import { Field } from '../src/components/ui';
import { isHtmlContent, tabsToTables, toHtml } from '../src/utils/postFormat';

jest.mock('react-native-image-picker', () => ({ launchImageLibrary: jest.fn() }));

describe('toHtml: Markdown', () => {
  test('tiêu đề, đậm, code trong câu và danh sách', () => {
    expect(toHtml('## Các bước\n\n**Đậm** và `x`\n\n- a\n- b')).toBe(
      '<h2>Các bước</h2>\n<p><strong>Đậm</strong> và <code>x</code></p>\n<ul>\n<li>a</li>\n<li>b</li>\n</ul>\n',
    );
  });

  test('khối code giữ thụt lề và ghi tên ngôn ngữ', () => {
    expect(toHtml('```js\nif (a < b) {\n    go();\n}\n```')).toBe(
      '<pre data-lang="js">if (a &lt; b) {\n    go();\n}</pre>\n',
    );
    expect(toHtml('```\nx\n```')).toBe('<pre>x</pre>\n');
  });

  test('dấu < > trong bài thường không bị hiểu thành thẻ HTML', () => {
    expect(toHtml('Dùng List<String> và Map<K, V>')).toBe(
      '<p>Dùng List&lt;String&gt; và Map&lt;K, V&gt;</p>\n',
    );
    expect(toHtml('Nếu a<b và c>d thì sao')).toBe('<p>Nếu a&lt;b và c&gt;d thì sao</p>\n');
    expect(isHtmlContent('Dùng List<String>')).toBe(false);
  });

  test('bảng Markdown giữ căn lề cột', () => {
    const html = toHtml('| Tên | Tuổi |\n|---|--:|\n| An | 20 |');
    expect(html).toContain('<th>Tên</th>');
    expect(html).toContain('<td style="text-align:right">20</td>');
  });

  test('bảng dán từ Excel (Tab) thành bảng, trừ trong khối code', () => {
    expect(tabsToTables('Ghi chú\nTên\tTuổi\nAn\t20\nHết')).toBe(
      'Ghi chú\n\n| Tên | Tuổi |\n| --- | --- |\n| An | 20 |\n\nHết',
    );
    expect(tabsToTables('a|b\tc\nd\te')).toBe('\n| a\\|b | c |\n| --- | --- |\n| d | e |\n');
    const fenced = '```\nx\ty\nz\tw\n```';
    expect(tabsToTables(fenced)).toBe(fenced);
    expect(tabsToTables('chỉ một dòng\tcó tab')).toBe('chỉ một dòng\tcó tab');
  });

  test('HTML từ web editor giữ nguyên; HTML gõ trong Markdown và link javascript bị chặn', () => {
    expect(toHtml('<p>Xin <b>chào</b></p>')).toBe('<p>Xin <b>chào</b></p>');
    expect(toHtml('<h2>A</h2>')).toBe('<h2>A</h2>');
    const unsafe = toHtml('[x](javascript:alert(1)) <script>alert(1)</script>');
    expect(unsafe).not.toContain('<script>');
    expect(unsafe).not.toContain('href="javascript');
  });

  test('văn bản thuần vẫn giữ xuống dòng như trước', () => {
    expect(toHtml('dòng 1\ndòng 2\n\nđoạn 2')).toBe('<p>dòng 1<br>\ndòng 2</p>\n<p>đoạn 2</p>\n');
  });
});

describe('PostContent', () => {
  let view: ReactTestRenderer.ReactTestRenderer;
  afterEach(async () => {
    await ReactTestRenderer.act(async () => view.unmount());
  });

  test('vẽ bảng có nhãn VoiceOver theo hàng và khối code cuộn ngang', async () => {
    await ReactTestRenderer.act(async () => {
      view = ReactTestRenderer.create(
        <PostContent
          width={350}
          bleed={20}
          content={'| Cách | Trùng bài |\n|---|---|\n| Offset | Có |\n\n```js\nconst a = 1;\n```'}
        />,
      );
    });
    expect(
      view.root.findAll(
        n => n.props.accessibilityLabel === 'Bảng 2 hàng. Hàng 1: Cách, Trùng bài. Hàng 2: Offset, Có',
      ).length,
    ).toBeGreaterThan(0);
    const code = view.root
      .findAllByType(ScrollView)
      .find(n => n.props.accessibilityLabel === 'Đoạn code js');
    expect(code?.props.horizontal).toBe(true);
  });
});

test('đậm, nghiêng và khối code khai báo style rõ ràng (iOS bỏ qua style mặc định của thẻ)', async () => {
  let view!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    view = ReactTestRenderer.create(
      <PostContent width={300} content={'A **b** *c*\n\n```\nx\n  y\n```'} />,
    );
  });
  const styleOf = (label: string) =>
    Object.assign(
      {},
      ...[view.root.findAllByType(Text).find(t => t.props.children === label)?.props.style].flat(),
    );
  expect(styleOf('b').fontWeight).toBe('700');
  expect(styleOf('c').fontStyle).toBe('italic');
  expect(styleOf('x\n  y').fontFamily).toBe('Menlo');
  await ReactTestRenderer.act(async () => view.unmount());
});

describe('PostForm: Soạn / Xem trước', () => {
  const category: Category = { id: 1, name: 'Tech', slug: 'tech', description: null, post_count: 1 };
  let form: ReactTestRenderer.ReactTestRenderer;

  beforeEach(() => {
    jest.spyOn(categoryApi, 'list').mockResolvedValue([category]);
  });
  afterEach(async () => {
    await ReactTestRenderer.act(async () => form.unmount());
    jest.restoreAllMocks();
  });

  async function tab(label: string) {
    const node = form.root.findAll(
      n => n.props.accessibilityRole === 'tab' && typeof n.props.onPress === 'function' &&
        n.findAllByType(Text).some(t => t.props.children === label),
    )[0];
    expect(node).toBeDefined();
    await ReactTestRenderer.act(async () => node.props.onPress());
  }

  test('xem trước hiển thị Markdown, quay lại Soạn giữ nguyên nội dung', async () => {
    const onSubmit = jest.fn().mockResolvedValue('ok');
    await ReactTestRenderer.act(async () => {
      form = ReactTestRenderer.create(
        <PostForm heading="Viết bài" subtitle="" submitLabel="Gửi" submitIcon="send" onSubmit={onSubmit} />,
      );
    });
    const content = () => form.root.findAllByType(Field).find(n => n.props.label === 'Nội dung *');
    expect(content()?.props.helper).toContain('Hỗ trợ Markdown');

    await tab('Xem trước');
    expect(content()).toBeUndefined();
    expect(form.root.findAllByType(Text).some(t => t.props.children === 'Chưa có nội dung để xem trước.')).toBe(true);

    await tab('Soạn');
    await ReactTestRenderer.act(async () => content()!.props.onChangeText('## Xin chào'));
    await tab('Xem trước');
    const boxes = form.root.findAll(
      n => typeof n.props.onLayout === 'function' && n.props.style?.[0]?.minHeight === 190,
    );
    const box = boxes[0];
    await ReactTestRenderer.act(async () =>
      box.props.onLayout({ nativeEvent: { layout: { width: 342, height: 190, x: 0, y: 0 } } }),
    );
    const preview = form.root.findAll(n => n.props.bleed === 16 && typeof n.props.content === 'string')[0];
    expect(preview.props.content).toBe('## Xin chào');
    expect(preview.props.width).toBe(342 - 32 - 2);

    await tab('Soạn');
    expect(content()?.props.value).toBe('## Xin chào');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
