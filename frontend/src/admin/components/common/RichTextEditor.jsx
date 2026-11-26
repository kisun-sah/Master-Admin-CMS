import React, { useEffect, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import CharacterCount from '@tiptap/extension-character-count';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  RemoveFormatting,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  ListChecks,
  Indent,
  Outdent,
  Quote,
  FileCode2,
  Minus,
  Link as LinkIcon,
  Unlink,
  ExternalLink,
  Image as ImageIcon,
  Table as TableIcon,
  Undo2,
  Redo2,
  Highlighter,
  Palette,
  Trash2,
  Plus,
  Sparkles,
} from 'lucide-react';
import { MediaPickerModal } from './MediaPickerModal.jsx';
import { AiWritingPanel } from './AiWritingPanel.jsx';
import { resolveMediaUrl } from '../../lib/api.js';
import './RichTextEditor.css';

// FontSize & FontFamily attribute extensions attached to TextStyle
const FontSize = Extension.create({
  name: 'fontSize',
  addOptions() {
    return { types: ['textStyle'] };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (el) => el.style.fontSize?.replace(/['"]+/g, '') || null,
            renderHTML: (attrs) => (attrs.fontSize ? { style: `font-size: ${attrs.fontSize}` } : {}),
          },
          fontFamily: {
            default: null,
            parseHTML: (el) => el.style.fontFamily || null,
            renderHTML: (attrs) => (attrs.fontFamily ? { style: `font-family: ${attrs.fontFamily}` } : {}),
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize:
        (fontSize) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize }).run(),
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
      setFontFamily:
        (fontFamily) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontFamily }).run(),
      unsetFontFamily:
        () =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontFamily: null }).removeEmptyTextStyle().run(),
    };
  },
});

// Block indentation extension for paragraphs and headings
const IndentExtension = Extension.create({
  name: 'indent',
  addOptions() {
    return { types: ['paragraph', 'heading'], maxLevel: 4 };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (el) => {
              const pl = el.style.paddingLeft || '';
              const rem = parseFloat(pl);
              return Number.isFinite(rem) && rem > 0 ? Math.min(4, Math.round(rem / 1.5)) : 0;
            },
            renderHTML: (attrs) =>
              attrs.indent && attrs.indent > 0
                ? { style: `padding-left: ${attrs.indent * 1.5}rem` }
                : {},
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      increaseIndent:
        () =>
        ({ tr, state, dispatch }) => {
          const { selection } = state;
          let changed = false;
          state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
            if (this.options.types.includes(node.type.name)) {
              const next = Math.min(this.options.maxLevel, (node.attrs.indent || 0) + 1);
              if (next !== node.attrs.indent) {
                tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
                changed = true;
              }
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      decreaseIndent:
        () =>
        ({ tr, state, dispatch }) => {
          const { selection } = state;
          let changed = false;
          state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
            if (this.options.types.includes(node.type.name)) {
              const next = Math.max(0, (node.attrs.indent || 0) - 1);
              if (next !== node.attrs.indent) {
                tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
                changed = true;
              }
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
    };
  },
});

// Resizable + Alignable Image extension persisting clean HTML attributes/styles
const RichImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: '100%',
        parseHTML: (el) => el.getAttribute('data-width') || el.style.width || el.getAttribute('width') || '100%',
        renderHTML: () => ({}),
      },
      align: {
        default: 'center',
        parseHTML: (el) => el.getAttribute('data-align') || 'center',
        renderHTML: () => ({}),
      },
      style: {
        default: null,
        parseHTML: (el) => el.getAttribute('style'),
        renderHTML: (attrs) => {
          const width = attrs.width || '100%';
          const align = attrs.align || 'center';
          let marginStyle = 'display: block; margin: 0.75rem auto;';
          if (align === 'left') marginStyle = 'display: block; margin: 0.75rem auto 0.75rem 0;';
          if (align === 'right') marginStyle = 'display: block; margin: 0.75rem 0 0.75rem auto;';
          return {
            'data-width': width,
            'data-align': align,
            style: `width: ${width}; max-width: 100%; height: auto; ${marginStyle}`,
          };
        },
      },
    };
  },
});

const TEXT_COLORS = ['#0F172A', '#3B66D4', '#0EA5E9', '#16A34A', '#D97706', '#DC2626', '#7C3AED', '#64748B'];
const HIGHLIGHT_COLORS = ['#FEF08A', '#BBF7D0', '#BAE6FD', '#E9D5FF', '#FECDD3', '#FED7AA'];
const FONT_SIZES = [
  { label: 'Size: Default', value: '' },
  { label: '12px (Small)', value: '12px' },
  { label: '14px (Body)', value: '14px' },
  { label: '16px (Medium)', value: '16px' },
  { label: '18px (Large)', value: '18px' },
  { label: '22px (Subhead)', value: '22px' },
  { label: '28px (Display)', value: '28px' },
];
const FONT_FAMILIES = [
  { label: 'Font: Default', value: '' },
  { label: 'Inter (Sans)', value: 'Inter, sans-serif' },
  { label: 'Georgia (Serif)', value: 'Georgia, serif' },
  { label: 'Roboto', value: 'Roboto, sans-serif' },
  { label: 'Poppins', value: 'Poppins, sans-serif' },
  { label: 'Monospace', value: 'Consolas, monospace' },
];

export function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Write your article content here...',
  enableAiAssistant = false,
  articleContext = {},
  onApplyMetadata = null,
  renderToolbarEnd = null,
  onEditorReady = null,
}) {
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [mediaMode, setMediaMode] = useState('insert'); // 'insert' | 'replace'
  const [activePopover, setActivePopover] = useState(null); // null | 'link' | 'color' | 'highlight'
  const [linkUrl, setLinkUrl] = useState('');
  const [linkNewTab, setLinkNewTab] = useState(true);
  const [customColor, setCustomColor] = useState('#3B66D4');
  const [, setForceRender] = useState(0);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      Underline,
      TextStyle,
      FontSize,
      IndentExtension,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer nofollow',
        },
      }),
      RichImage.configure({
        allowBase64: false,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      CharacterCount,
      Placeholder.configure({ placeholder }),
    ],
    content: value || '',
    onUpdate: ({ editor: ed }) => {
      onChange?.(ed.getHTML());
    },
    onSelectionUpdate: () => {
      setForceRender((n) => n + 1);
    },
    onTransaction: () => {
      setForceRender((n) => n + 1);
    },
  });

  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  // Sync external value changes (e.g., loading a different blog post or AI draft acceptance)
  useEffect(() => {
    if (!editor) return;
    const incoming = value || '';
    const current = editor.getHTML();
    if (incoming !== current) {
      editor.commands.setContent(incoming, false);
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="rte-wrapper" style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '13px' }}>
        Initializing rich text editor...
      </div>
    );
  }

  const getHeadingValue = () => {
    for (let lvl = 1; lvl <= 6; lvl++) {
      if (editor.isActive('heading', { level: lvl })) return `h${lvl}`;
    }
    return 'paragraph';
  };

  const handleHeadingChange = (val) => {
    if (val === 'paragraph') {
      editor.chain().focus().setParagraph().run();
    } else {
      const level = Number(val.replace('h', ''));
      editor.chain().focus().toggleHeading({ level }).run();
    }
  };

  const currentFontSize = editor.getAttributes('textStyle')?.fontSize || '';
  const currentFontFamily = editor.getAttributes('textStyle')?.fontFamily || '';

  const handleOpenLinkPopover = () => {
    if (activePopover === 'link') {
      setActivePopover(null);
      return;
    }
    const existing = editor.getAttributes('link');
    setLinkUrl(existing.href || '');
    setLinkNewTab(existing.target ? existing.target === '_blank' : true);
    setActivePopover('link');
  };

  const handleApplyLink = (e) => {
    e.preventDefault();
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setActivePopover(null);
      return;
    }
    const safeUrl = /^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed) ? trimmed : `https://${trimmed}`;
    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({
        href: safeUrl,
        target: linkNewTab ? '_blank' : null,
      })
      .run();
    setActivePopover(null);
  };

  const handleMediaSelect = (url) => {
    if (!url) return;
    const resolved = resolveMediaUrl(url);
    if (mediaMode === 'replace' && editor.isActive('image')) {
      editor
        .chain()
        .focus()
        .updateAttributes('image', { src: resolved })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .setImage({
          src: resolved,
          alt: '',
          title: '',
          width: '100%',
          align: 'center',
        })
        .run();
    }
    setIsMediaOpen(false);
  };

  const isImageSelected = editor.isActive('image');
  const imageAttrs = isImageSelected ? editor.getAttributes('image') : {};
  const isInTable = editor.isActive('table');
  const wordCount = editor.storage.characterCount?.words?.() ?? 0;
  const charCount = editor.storage.characterCount?.characters?.() ?? 0;

  return (
    <div className="rte-wrapper">
      {/* Main Grouped Toolbar */}
      <div className="rte-toolbar" role="toolbar" aria-label="Article formatting toolbar">
        {/* History */}
        <div className="rte-toolbar-group">
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().chain().focus().undo().run()}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().chain().focus().redo().run()}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <Redo2 size={15} />
          </button>
        </div>

        {/* Headings & Font Size */}
        <div className="rte-toolbar-group">
          <select
            className="rte-select"
            value={getHeadingValue()}
            onChange={(e) => handleHeadingChange(e.target.value)}
            title="Text Hierarchy"
            aria-label="Paragraph or Heading level"
          >
            <option value="paragraph">Paragraph</option>
            <option value="h1">Heading 1</option>
            <option value="h2">Heading 2</option>
            <option value="h3">Heading 3</option>
            <option value="h4">Heading 4</option>
            <option value="h5">Heading 5</option>
            <option value="h6">Heading 6</option>
          </select>

          <select
            className="rte-select"
            value={currentFontFamily}
            onChange={(e) => {
              if (!e.target.value) editor.chain().focus().unsetFontFamily().run();
              else editor.chain().focus().setFontFamily(e.target.value).run();
            }}
            title="Font Family"
            aria-label="Font Family"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <select
            className="rte-select"
            value={currentFontSize}
            onChange={(e) => {
              if (!e.target.value) editor.chain().focus().unsetFontSize().run();
              else editor.chain().focus().setFontSize(e.target.value).run();
            }}
            title="Font Size"
            aria-label="Font Size"
          >
            {FONT_SIZES.map((s) => (
              <option key={s.label} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* Inline Marks */}
        <div className="rte-toolbar-group">
          <button
            type="button"
            className={`rte-btn ${editor.isActive('bold') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleBold().run()}
            title="Bold (Ctrl+B)"
            aria-label="Bold"
          >
            <Bold size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive('italic') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            title="Italic (Ctrl+I)"
            aria-label="Italic"
          >
            <Italic size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive('underline') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            title="Underline (Ctrl+U)"
            aria-label="Underline"
          >
            <UnderlineIcon size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive('strike') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleStrike().run()}
            title="Strikethrough"
            aria-label="Strikethrough"
          >
            <Strikethrough size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive('code') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleCode().run()}
            title="Inline Code"
            aria-label="Inline Code"
          >
            <Code size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${activePopover === 'color' ? 'is-active' : ''}`}
            onClick={() => setActivePopover(activePopover === 'color' ? null : 'color')}
            title="Text Color"
            aria-label="Text Color"
          >
            <Palette size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive('highlight') || activePopover === 'highlight' ? 'is-active' : ''}`}
            onClick={() => setActivePopover(activePopover === 'highlight' ? null : 'highlight')}
            title="Highlight Color"
            aria-label="Highlight Color"
          >
            <Highlighter size={15} />
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
            title="Clear Formatting"
            aria-label="Clear Formatting"
          >
            <RemoveFormatting size={15} />
          </button>
        </div>

        {/* Alignment */}
        <div className="rte-toolbar-group">
          <button
            type="button"
            className={`rte-btn ${editor.isActive({ textAlign: 'left' }) ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().setTextAlign('left').run()}
            title="Align Left"
            aria-label="Align Left"
          >
            <AlignLeft size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive({ textAlign: 'center' }) ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().setTextAlign('center').run()}
            title="Align Center"
            aria-label="Align Center"
          >
            <AlignCenter size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive({ textAlign: 'right' }) ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().setTextAlign('right').run()}
            title="Align Right"
            aria-label="Align Right"
          >
            <AlignRight size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive({ textAlign: 'justify' }) ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().setTextAlign('justify').run()}
            title="Justify"
            aria-label="Justify"
          >
            <AlignJustify size={15} />
          </button>
        </div>

        {/* Lists & Nesting */}
        <div className="rte-toolbar-group">
          <button
            type="button"
            className={`rte-btn ${editor.isActive('bulletList') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            title="Bulleted List"
            aria-label="Bulleted List"
          >
            <List size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive('orderedList') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            title="Numbered List"
            aria-label="Numbered List"
          >
            <ListOrdered size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive('taskList') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            title="Checklist"
            aria-label="Checklist"
          >
            <ListChecks size={15} />
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => {
              if (editor.can().sinkListItem('listItem')) editor.chain().focus().sinkListItem('listItem').run();
              else if (editor.can().sinkListItem('taskItem')) editor.chain().focus().sinkListItem('taskItem').run();
              else editor.chain().focus().increaseIndent().run();
            }}
            title="Indent"
            aria-label="Indent"
          >
            <Indent size={15} />
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => {
              if (editor.can().liftListItem('listItem')) editor.chain().focus().liftListItem('listItem').run();
              else if (editor.can().liftListItem('taskItem')) editor.chain().focus().liftListItem('taskItem').run();
              else editor.chain().focus().decreaseIndent().run();
            }}
            title="Outdent"
            aria-label="Outdent"
          >
            <Outdent size={15} />
          </button>
        </div>

        {/* Blocks, Links, Media, Tables */}
        <div className="rte-toolbar-group">
          <button
            type="button"
            className={`rte-btn ${editor.isActive('blockquote') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            title="Blockquote"
            aria-label="Blockquote"
          >
            <Quote size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive('codeBlock') ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            title="Code Block"
            aria-label="Code Block"
          >
            <FileCode2 size={15} />
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            title="Horizontal Divider"
            aria-label="Horizontal Divider"
          >
            <Minus size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive('link') || activePopover === 'link' ? 'is-active' : ''}`}
            onClick={handleOpenLinkPopover}
            title="Insert or Edit Link"
            aria-label="Insert or Edit Link"
          >
            <LinkIcon size={15} />
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => {
              setMediaMode('insert');
              setIsMediaOpen(true);
            }}
            title="Insert Image from Media Library or Upload"
            aria-label="Insert Image"
          >
            <ImageIcon size={15} />
          </button>
          <button
            type="button"
            className={`rte-btn ${isInTable ? 'is-active' : ''}`}
            onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
            title="Insert 3x3 Table"
            aria-label="Insert Table"
          >
            <TableIcon size={15} />
          </button>
        </div>

        {(enableAiAssistant || renderToolbarEnd) && (
          <div className="rte-toolbar-group" style={{ marginLeft: 'auto', borderRight: 'none' }}>
            {enableAiAssistant && (
              <button
                type="button"
                className={`rte-btn ${isAiOpen ? 'is-active' : ''}`}
                onClick={() => setIsAiOpen((prev) => !prev)}
                title="Open Gemini AI Writing Assistant"
                aria-label="Gemini AI Writing Assistant"
                style={{
                  background: isAiOpen ? '#6D28D9' : 'rgba(109, 40, 217, 0.1)',
                  color: isAiOpen ? '#FFFFFF' : '#6D28D9',
                  fontWeight: 600,
                  padding: '0 10px',
                }}
              >
                <Sparkles size={14} /> AI Assistant
              </button>
            )}
            {renderToolbarEnd?.(editor)}
          </div>
        )}
      </div>

      {/* Gemini AI Writing Assistant Drawer */}
      {enableAiAssistant && isAiOpen && (
        <AiWritingPanel
          editor={editor}
          articleContext={articleContext}
          onApplyMetadata={onApplyMetadata}
          onClose={() => setIsAiOpen(false)}
        />
      )}

      {/* Color Popover */}
      {activePopover === 'color' && (
        <div className="rte-popover">
          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>Text Color:</span>
          <div className="rte-swatch-grid">
            {TEXT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className="rte-swatch"
                style={{ backgroundColor: c }}
                onClick={() => {
                  editor.chain().focus().setColor(c).run();
                  setActivePopover(null);
                }}
                title={c}
              />
            ))}
          </div>
          <input
            type="color"
            value={customColor}
            onChange={(e) => {
              setCustomColor(e.target.value);
              editor.chain().focus().setColor(e.target.value).run();
            }}
            title="Custom Color"
            style={{ width: '26px', height: '24px', border: 'none', background: 'transparent', cursor: 'pointer' }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              editor.chain().focus().unsetColor().run();
              setActivePopover(null);
            }}
          >
            Reset
          </button>
        </div>
      )}

      {/* Highlight Popover */}
      {activePopover === 'highlight' && (
        <div className="rte-popover">
          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>Highlight:</span>
          <div className="rte-swatch-grid">
            {HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className="rte-swatch"
                style={{ backgroundColor: c }}
                onClick={() => {
                  editor.chain().focus().toggleHighlight({ color: c }).run();
                  setActivePopover(null);
                }}
                title={c}
              />
            ))}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              editor.chain().focus().unsetHighlight().run();
              setActivePopover(null);
            }}
          >
            Remove Highlight
          </button>
        </div>
      )}

      {/* Link Popover */}
      {activePopover === 'link' && (
        <form onSubmit={handleApplyLink} className="rte-popover">
          <input
            type="text"
            className="form-control"
            style={{ flex: '1 1 240px', padding: '5px 10px', fontSize: '12.5px' }}
            placeholder="https://example.com or /services"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            autoFocus
          />
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={linkNewTab}
              onChange={(e) => setLinkNewTab(e.target.checked)}
            />
            New tab
          </label>
          <button type="submit" className="btn btn-primary btn-sm">
            Apply
          </button>
          {editor.isActive('link') && (
            <>
              <a
                href={editor.getAttributes('link').href}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
                title="Open Link Safely"
              >
                <ExternalLink size={13} />
              </a>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={() => {
                  editor.chain().focus().unsetLink().run();
                  setActivePopover(null);
                }}
                title="Remove Link"
              >
                <Unlink size={13} />
              </button>
            </>
          )}
        </form>
      )}

      {/* Image Contextual Manipulation Bar */}
      {isImageSelected && (
        <div className="rte-context-bar">
          <span style={{ fontWeight: 600 }}>Image:</span>
          {['25%', '50%', '75%', '100%'].map((w) => (
            <button
              key={w}
              type="button"
              className={`rte-btn ${imageAttrs.width === w ? 'is-active' : ''}`}
              onClick={() => editor.chain().focus().updateAttributes('image', { width: w }).run()}
              title={`Resize to ${w}`}
            >
              {w}
            </button>
          ))}
          <span style={{ margin: '0 4px', color: 'var(--border)' }}>|</span>
          {['left', 'center', 'right'].map((al) => (
            <button
              key={al}
              type="button"
              className={`rte-btn ${imageAttrs.align === al ? 'is-active' : ''}`}
              onClick={() => editor.chain().focus().updateAttributes('image', { align: al }).run()}
              title={`Align ${al}`}
            >
              {al.charAt(0).toUpperCase() + al.slice(1)}
            </button>
          ))}
          <span style={{ margin: '0 4px', color: 'var(--border)' }}>|</span>
          <input
            type="text"
            className="form-control"
            style={{ width: '170px', padding: '3px 8px', fontSize: '12px' }}
            placeholder="Alt text..."
            value={imageAttrs.alt || ''}
            onChange={(e) => editor.chain().focus().updateAttributes('image', { alt: e.target.value }).run()}
            aria-label="Image alt text"
          />
          <input
            type="text"
            className="form-control"
            style={{ width: '150px', padding: '3px 8px', fontSize: '12px' }}
            placeholder="Title tooltip..."
            value={imageAttrs.title || ''}
            onChange={(e) => editor.chain().focus().updateAttributes('image', { title: e.target.value }).run()}
            aria-label="Image title"
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              const captionText = imageAttrs.alt || imageAttrs.title || 'Figure caption text';
              const { to } = editor.state.selection;
              editor
                .chain()
                .focus()
                .insertContentAt(to, `<p style="text-align: center"><em>${captionText}</em></p>`)
                .run();
            }}
            title="Insert stylized caption below image"
          >
            + Caption
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setMediaMode('replace');
              setIsMediaOpen(true);
            }}
          >
            Replace
          </button>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => editor.chain().focus().deleteSelection().run()}
            title="Remove Image"
          >
            <Trash2 size={13} />
          </button>
        </div>
      )}

      {/* Table Contextual Bar */}
      {isInTable && (
        <div className="rte-context-bar">
          <span style={{ fontWeight: 600 }}>Table:</span>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().addRowBefore().run()}
          >
            <Plus size={12} /> Row Above
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().addRowAfter().run()}
          >
            <Plus size={12} /> Row Below
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().deleteRow().run()}
          >
            Del Row
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().addColumnBefore().run()}
          >
            <Plus size={12} /> Col Left
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          >
            <Plus size={12} /> Col Right
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().deleteColumn().run()}
          >
            Del Col
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().toggleHeaderRow().run()}
          >
            Header Row
          </button>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => editor.chain().focus().deleteTable().run()}
          >
            <Trash2 size={12} /> Delete Table
          </button>
        </div>
      )}

      {/* Scrollable Editor Surface */}
      <div className="rte-editor-scroll" onClick={() => editor.chain().focus().run()}>
        <EditorContent editor={editor} className="rte-editor-content" />
      </div>

      {/* Live Word & Character Statistics Footer */}
      <div className="rte-footer">
        <span>
          Words: <strong>{wordCount}</strong> &nbsp;•&nbsp; Characters: <strong>{charCount}</strong>
        </span>
        <span>Supports Media Library uploads, tables, headings, checklists & safe HTML</span>
      </div>

      {/* Integrated CMS Media Picker */}
      <MediaPickerModal
        isOpen={isMediaOpen}
        onClose={() => setIsMediaOpen(false)}
        onSelect={handleMediaSelect}
        currentUrl={mediaMode === 'replace' ? imageAttrs.src || '' : ''}
      />
    </div>
  );
}
