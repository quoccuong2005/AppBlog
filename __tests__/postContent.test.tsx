import React from 'react';
import { Alert, Linking, ScrollView, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { categoryApi } from '../src/api/category.api';
import type { Category } from '../src/api/content.models';
import { PostContent, isLoadableImage, openContentLink } from '../src/components/PostContent';
import { PostForm } from '../src/components/PostForm';
import { Field } from '../src/components/ui';
import { isHtmlContent, sanitizeHtml, tabsToTables, tidyMarkdown, toHtml } from '../src/utils/postFormat';
import { latexToHtml } from '../src/utils/latex';
import { parseFlowchart } from '../src/utils/mermaid';
import { tokenize } from '../src/components/content/CodeHighlight';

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

describe('tidyMarkdown: làm gọn nội dung dán từ nơi khác', () => {
  test('ký hiệu • ● ▪ và số 1) thành danh sách', () => {
    expect(toHtml('• Một\n● Hai\n▪ Ba')).toBe('<ul>\n<li>Một</li>\n<li>Hai</li>\n<li>Ba</li>\n</ul>\n');
    expect(toHtml('1) Mở app\n2) Đăng nhập')).toBe('<ol>\n<li>Mở app</li>\n<li>Đăng nhập</li>\n</ol>\n');
  });

  test('lời thoại bằng gạch ngang trong truyện không thành danh sách', () => {
    expect(toHtml('– Anh đi đâu?\n— Về nhà.')).not.toContain('<li>');
  });

  test('dòng kẻ tự gõ thành đường phân cách, không biến dòng trên thành tiêu đề', () => {
    expect(toHtml('Đoạn văn\n-----\nTiếp theo')).toBe('<p>Đoạn văn</p>\n<hr>\n<p>Tiếp theo</p>\n');
    expect(toHtml('A\n──────\nB')).toContain('<hr>');
  });

  test('thụt lề do dán không biến đoạn văn thành khối code; danh sách lồng nhau vẫn giữ', () => {
    expect(toHtml('Mở đầu\n\n        Đoạn bị thụt lề')).toBe('<p>Mở đầu</p>\n<p>Đoạn bị thụt lề</p>\n');
    expect(toHtml('- a\n  - b')).toContain('<ul>\n<li>b</li>');
    expect(toHtml('```\n    giữ thụt lề\n```')).toBe('<pre>    giữ thụt lề</pre>\n');
  });

  test('sửa lỗi gõ Markdown hay gặp', () => {
    expect(toHtml('##Tiêu đề')).toBe('<h2>Tiêu đề</h2>\n');
    expect(toHtml('Rất ** quan trọng ** nhé')).toBe('<p>Rất <strong>quan trọng</strong> nhé</p>\n');
    expect(toHtml('2024. Một năm nhiều thay đổi')).toBe('<p>2024. Một năm nhiều thay đổi</p>\n');
    expect(toHtml('- [ ] Việc cần làm\n- [x] Đã xong')).toBe('<p>☐ Việc cần làm<br>\n☑ Đã xong</p>\n');
    expect(toHtml('#hashtag #khác')).toBe('<p>#hashtag #khác</p>\n');
  });

  test('ký tự escape hiện nguyên văn', () => {
    expect(toHtml('\\*Không in nghiêng\\*')).toBe('<p>*Không in nghiêng*</p>\n');
    expect(toHtml('\\**Không in đậm\\**')).toBe('<p>**Không in đậm**</p>\n');
    expect(toHtml('\\# Không phải tiêu đề')).toBe('<p># Không phải tiêu đề</p>\n');
  });

  test('bỏ ký tự ẩn, dòng trống thừa và khoảng trắng lạ', () => {
    expect(tidyMarkdown('\n\nA\u200B\u00A0B   \n\n\n\n\nC\n\n')).toBe('A B\n\nC');
  });

  test('JSON một dòng dán giữa bài thành khối json thụt lề chuẩn', () => {
    expect(tidyMarkdown('Kết quả:\n{"id":1,"tags":["a","b"]}\nHết')).toBe(
      'Kết quả:\n\n```json\n{\n  "id": 1,\n  "tags": [\n    "a",\n    "b"\n  ]\n}\n```\n\nHết',
    );
    expect(toHtml('[{"a":1}]')).toContain('<pre data-lang="json">');
  });

  test('JSON nhiều dòng thụt lề lung tung và khối ```json được thụt lề lại', () => {
    expect(tidyMarkdown('{\n"a":   1,\n      "b":2}')).toBe('```json\n{\n  "a": 1,\n  "b": 2\n}\n```');
    expect(tidyMarkdown('```json\n{"a":1}\n```')).toBe('```json\n{\n  "a": 1\n}\n```');
    expect(tidyMarkdown('```\n{"a":1}\n```')).toBe('```json\n{\n  "a": 1\n}\n```');
  });

  test('không đụng tới link, chữ trong ngoặc, JSON hỏng và khối code ngôn ngữ khác', () => {
    expect(tidyMarkdown('[Link](https://x.com) và [ghi chú]')).toBe('[Link](https://x.com) và [ghi chú]');
    expect(tidyMarkdown('{"a": 1,}')).toBe('{"a": 1,}');
    expect(tidyMarkdown('```js\n{"a":1}\n```')).toBe('```js\n{"a":1}\n```');
    expect(tidyMarkdown('[] và {}')).toBe('[] và {}');
  });

  test('bảng dán từ Excel có ô trống đầu/cuối vẫn đủ cột', () => {
    expect(toHtml('\tQ1\tQ2\nAn\t1\t')).toContain('<th>Q1</th>');
  });
});

describe('link và cú pháp mở rộng', () => {
  test('mọi kiểu link đều thành thẻ a bấm được', () => {
    expect(toHtml('[Trang](https://markdown.org)')).toContain('<a href="https://markdown.org">Trang</a>');
    expect(toHtml('Xem https://markdown.org/tools nhé')).toContain('<a href="https://markdown.org/tools">');
    expect(toHtml('Vào www.google.com xem')).toContain('<a href="http://www.google.com">www.google.com</a>');
    expect(toHtml('Tự động <https://example.com>')).toContain('<a href="https://example.com">');
    expect(toHtml('Mail: hello@example.com')).toContain('href="mailto:hello@example.com"');
    expect(toHtml('[Tham chiếu][1]\n\n[1]: https://x.com')).toContain('<a href="https://x.com">Tham chiếu</a>');
    expect(toHtml('| A |\n|---|\n| [x](https://x.com) |')).toContain('<td><a href="https://x.com">x</a></td>');
  });

  test('tên file và tên thư viện không thành link', () => {
    for (const name of ['README.md', 'main.rs', 'app.py', 'index.ts', 'Socket.IO', 'Next.js', 'Character.ai']) {
      expect(toHtml(`Mở file ${name}`)).not.toContain('<a');
    }
  });

  test('tô sáng, chỉ số trên/dưới; gạch ngang và dấu ~ trong câu vẫn như cũ', () => {
    expect(toHtml('==quan trọng==')).toBe('<p><mark>quan trọng</mark></p>\n');
    expect(toHtml('H~2~O và x^2^')).toBe('<p>H<sub>2</sub>O và x<sup>2</sup></p>\n');
    expect(toHtml('~~gạch~~')).toBe('<p><s>gạch</s></p>\n');
    expect(toHtml('khoảng 5~10 người, a ^ b')).toBe('<p>khoảng 5~10 người, a ^ b</p>\n');
    expect(toHtml('`a == b`')).toBe('<p><code>a == b</code></p>\n');
  });

  test('chú thích [^1] thành số nhỏ và gom xuống cuối bài', () => {
    expect(toHtml('Câu A[^a] và B[^b]\n\n[^b]: Nguồn B\n[^a]: Nguồn A')).toBe(
      '<p>Câu A¹ và B²</p>\n<hr>\n<p><strong>Chú thích</strong></p>\n<ol>\n<li>Nguồn A</li>\n<li>Nguồn B</li>\n</ol>\n',
    );
  });

  test('hộp ghi chú > [!NOTE] và mã emoji', () => {
    expect(toHtml('> [!WARNING]\n> Cẩn thận')).toBe('<blockquote>\n<p><strong>Cảnh báo</strong><br>\nCẩn thận</p>\n</blockquote>\n');
    expect(toHtml('Tuyệt :fire: :+1: :khong_co:')).toBe('<p>Tuyệt 🔥 👍 :khong_co:</p>\n');
  });

  test('link không phải địa chỉ web đầy đủ thì báo rõ, không mở', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await openContentLink('/tools');
    expect(open).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith('Không mở được liên kết', expect.stringContaining('/tools'));
    await openContentLink('https://markdown.org');
    expect(open).toHaveBeenCalledWith('https://markdown.org');
    alert.mockRestore();
    open.mockRestore();
  });
});

describe('HTML chèn trong Markdown, công thức toán, Mermaid', () => {
  test('thẻ định dạng HTML hiển thị đúng; bài mở đầu bằng <u> vẫn là Markdown', () => {
    expect(toHtml('<u>Gạch chân</u>\n\n**đậm**')).toBe('<p><u>Gạch chân</u></p>\n<p><strong>đậm</strong></p>\n');
    expect(toHtml('H<sub>2</sub>O, x<sup>2</sup>, <mark>đánh dấu</mark>')).toBe(
      '<p>H<sub>2</sub>O, x<sup>2</sup>, <mark>đánh dấu</mark></p>\n',
    );
    expect(toHtml('<span style="color: red;">Đỏ</span>')).toBe('<p><span style="color: red">Đỏ</span></p>\n');
    expect(isHtmlContent('<u>a</u>\n\n## Tiêu đề')).toBe(false);
  });

  test('thẻ và thuộc tính nguy hiểm bị đổi thành chữ', () => {
    expect(sanitizeHtml('<img src=x onerror="alert(1)">')).toBe('<img>');
    expect(sanitizeHtml('<img src="https://x.com/a.png" alt="Ảnh" onload="a()">')).toBe('<img src="https://x.com/a.png" alt="Ảnh">');
    expect(sanitizeHtml('<span style="background:url(x)" onclick="a()">x</span>')).toBe('<span>x</span>');
    expect(sanitizeHtml('<iframe src="https://x"></iframe>')).toBe('&lt;iframe src="https://x"&gt;&lt;/iframe&gt;');
    expect(toHtml('<a href="javascript:alert(1)">x</a>')).not.toContain('<a ');
  });

  test('<details> giữ cấu trúc để app vẽ phần thu gọn', () => {
    expect(toHtml('<details>\n<summary>Mở</summary>\n\nNội dung\n\n</details>')).toBe(
      '<details>\n<summary>Mở</summary>\n<p>Nội dung</p>\n</details>',
    );
  });

  test('công thức trong dòng và khối $$', () => {
    expect(toHtml('Năng lượng $E = mc^2$')).toBe(
      '<p>Năng lượng <span class="math"><i>E</i> = <i>m</i><i>c</i>²</span></p>\n',
    );
    expect(toHtml('$$\n\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}\n$$')).toBe(
      '<div class="math-block">(−<i>b</i> ± √(<i>b</i>²−4<i>a</i><i>c</i>))/(2<i>a</i>)</div>\n',
    );
    expect(toHtml('$$a^2 + b^2 = c^2$$')).toContain('class="math-block"');
    expect(toHtml('Giá $100 và $200')).toBe('<p>Giá $100 và $200</p>\n');
  });

  test('LaTeX thường gặp đổi sang ký hiệu đọc được', () => {
    expect(latexToHtml('\\alpha + \\beta \\le \\gamma')).toBe('α + β ≤ γ');
    expect(latexToHtml('\\sum_{i=1}^{n} i^2')).toBe('∑ᵢ₌₁ⁿ <i>i</i>²');
    expect(latexToHtml('\\sqrt[3]{x}')).toBe('³√<i>x</i>');
    expect(latexToHtml('\\text{Tổng} = 10')).toBe('Tổng = 10');
  });

  test('Mermaid flowchart: nút, hình, cạnh, nhãn và cạnh quay lại', () => {
    const chart = parseFlowchart(
      'flowchart TD\n  A[Mobile App] --> B[REST API]\n  B --> C[Backend]\n  C --> D[(PostgreSQL)]\n  C --> E[Socket.IO]\n  E --> A',
    )!;
    expect(chart.levels).toEqual([['A'], ['B'], ['C'], ['D', 'E']]);
    expect(chart.nodes.find(node => node.id === 'D')).toEqual({ id: 'D', label: 'PostgreSQL', shape: 'database' });
    expect(chart.backEdges).toEqual([{ from: 'E', to: 'A', label: '', dashed: false }]);
    const labelled = parseFlowchart('graph LR\nA -- có --> B{Hỏi}\nB -.->|không| C((Hết))')!;
    expect(labelled.edges).toEqual([
      { from: 'A', to: 'B', label: 'có', dashed: false },
      { from: 'B', to: 'C', label: 'không', dashed: true },
    ]);
    expect(parseFlowchart('sequenceDiagram\nA->>B: Hi')).toBeNull();
  });

  test('tô màu code: từ khóa, chuỗi, số, chú thích', () => {
    const parts = tokenize("const a = 'x'; // note\nreturn 42;", 'js');
    expect(parts.filter(part => part.kind).map(part => [part.kind, part.value])).toEqual([
      ['keyword', 'const'],
      ['string', "'x'"],
      ['comment', '// note'],
      ['keyword', 'return'],
      ['number', '42'],
    ]);
    expect(tokenize('SELECT id FROM posts', 'sql').filter(part => part.kind).map(part => part.value)).toEqual(['SELECT', 'FROM']);
  });
});

describe('PostContent', () => {
  let view: ReactTestRenderer.ReactTestRenderer;
  afterEach(async () => {
    await ReactTestRenderer.act(async () => view.unmount());
  });

  test('ảnh đường dẫn tương đối/rỗng hiện ô thay thế, không tải about:blank', async () => {
    expect(isLoadableImage('https://x.com/a.png')).toBe(true);
    expect(isLoadableImage('data:image/png;base64,AAAA')).toBe(true);
    for (const src of ['', 'anh.png', '/uploads/a.png', 'about:///blank', ['java', 'script:x'].join(''), undefined]) {
      expect(isLoadableImage(src)).toBe(false);
    }
    await ReactTestRenderer.act(async () => {
      view = ReactTestRenderer.create(
        <PostContent width={350} content={'![Sơ đồ hệ thống](images/arch.png)\n\n<img src="">'} />,
      );
    });
    const texts = view.root.findAllByType(Text).map(node => node.props.children);
    expect(texts).toContain('Không hiển thị được ảnh: Sơ đồ hệ thống');
    expect(texts).toContain('Không hiển thị được ảnh');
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
      n => typeof n.props.onLayout === 'function' && n.props.style?.[0]?.height === 260,
    );
    const box = boxes[0];
    await ReactTestRenderer.act(async () =>
      box.props.onLayout({ nativeEvent: { layout: { width: 342, height: 190, x: 0, y: 0 } } }),
    );
    const preview = form.root.findAll(n => n.props.bleed === 16 && typeof n.props.content === 'string')[0];
    expect(preview.props.content).toBe('## Xin chào');
    expect(preview.props.width).toBe(342 - 32 - 2);
    // Ô xem trước cao cố định như ô Soạn; nội dung dài cuộn dọc bên trong.
    const scroller = form.root.findAll(n => n.props.accessibilityLabel === 'Xem trước nội dung' && n.props.showsVerticalScrollIndicator === true);
    expect(scroller.length).toBeGreaterThan(0);

    await tab('Soạn');
    expect(content()?.props.value).toBe('## Xin chào');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('plainExcerpt', () => {
  const { plainExcerpt } = require('../src/utils/postFormat');
  test('drops Markdown, HTML, code and math from list previews', () => {
    expect(
      plainExcerpt(
        '# Tiêu đề\n\nĐoạn **đậm** và *nghiêng* với [liên kết](https://a.b).\n\n```js\nconst a = 1;\n```\n\n$$x^2$$\n\n- mục <b>một</b>',
      ),
    ).toBe('Tiêu đề Đoạn đậm và nghiêng với liên kết. mục một');
  });
  test('handles empty values and truncates long text', () => {
    expect(plainExcerpt(null)).toBe('');
    expect(plainExcerpt('a'.repeat(300), 10)).toBe(`${'a'.repeat(10)}…`);
  });
});
