import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeRichHtml } from '../src/utils/htmlSanitizer.js';

test('sanitizeRichHtml preserves safe formatting, tables, checklists, and media URLs', () => {
  const input = `
    <h2 style="text-align:center">Heading</h2>
    <p><span style="color:#3B66D4;font-size:18px">Styled</span> text and <mark data-color="#FEF08A">highlight</mark></p>
    <table><thead><tr><th>Col</th></tr></thead><tbody><tr><td>Cell</td></tr></tbody></table>
    <img src="/uploads/sample.jpg" alt="Sample" data-width="50%" data-align="center" style="width: 50%; max-width: 100%; height: auto; display: block; margin: 0.75rem auto;" />
    <ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked" /></label><div>Done</div></li></ul>
  `;
  const output = sanitizeRichHtml(input);
  assert.match(output, /<h2[^>]*text-align:center[^>]*>Heading<\/h2>/);
  assert.match(output, /<table>/);
  assert.match(output, /src="\/uploads\/sample\.jpg"/);
  assert.match(output, /data-width="50%"/);
  assert.match(output, /data-type="taskList"/);
});

test('sanitizeRichHtml strips scripts, inline event handlers, and javascript: links', () => {
  const dirty = `
    <p onclick="alert(1)">Hello</p>
    <script>fetch('https://evil.test')</script>
    <img src="/uploads/pic.png" onerror="alert(2)" />
    <img src="data:image/png;base64,iVBORw0KGgo=" />
    <a href="javascript:alert(3)">Click</a>
    <a href="https://example.com" target="_blank">Safe</a>
  `;
  const clean = sanitizeRichHtml(dirty);
  assert.ok(!clean.includes('<script>'));
  assert.ok(!clean.includes('onclick'));
  assert.ok(!clean.includes('onerror'));
  assert.ok(!clean.includes('javascript:'));
  assert.ok(!clean.includes('data:image/png'));
  assert.match(clean, /src="\/uploads\/pic\.png"/);
  assert.match(clean, /rel="noopener noreferrer nofollow"/);
});
