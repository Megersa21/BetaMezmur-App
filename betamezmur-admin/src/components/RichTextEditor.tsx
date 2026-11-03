import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import './RichTextEditor.css';

interface RichTextEditorProps {
  content?: string;
  onChange?: (content: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({
  content = '',
  onChange,
  placeholder = 'Write hymn lyrics here...',
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'hymn-editor-content',
        'data-placeholder': placeholder,
      },
    },
  });

  if (!editor) return null;

  const toolbarButtons = [
    {
      label: 'B',
      title: 'Bold',
      action: () => editor.chain().focus().toggleBold().run(),
      active: editor.isActive('bold'),
    },
    {
      label: 'I',
      title: 'Italic',
      action: () => editor.chain().focus().toggleItalic().run(),
      active: editor.isActive('italic'),
    },
    {
      label: 'U',
      title: 'Underline',
      action: () => editor.chain().focus().toggleUnderline().run(),
      active: editor.isActive('underline'),
    },
  ];

  return (
    <div className="rich-text-editor">
      <div className="editor-toolbar">
        {toolbarButtons.map((button) => (
          <button
            key={button.title}
            type="button"
            title={button.title}
            className={`editor-tool ${button.active ? 'active' : ''}`}
            onClick={button.action}
          >
            {button.label}
          </button>
        ))}

        <span className="toolbar-divider" />

        <button
          type="button"
          title="Heading 1"
          className={`editor-tool ${editor.isActive('heading', { level: 1 }) ? 'active' : ''}`}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
        >
          H1
        </button>

        <button
          type="button"
          title="Heading 2"
          className={`editor-tool ${editor.isActive('heading', { level: 2 }) ? 'active' : ''}`}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          H2
        </button>

        <span className="toolbar-divider" />

        <button
          type="button"
          title="Bullet List"
          className={`editor-tool ${editor.isActive('bulletList') ? 'active' : ''}`}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          • List
        </button>

        <button
          type="button"
          title="Numbered List"
          className={`editor-tool ${editor.isActive('orderedList') ? 'active' : ''}`}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          1. List
        </button>

        <span className="toolbar-divider" />

        <button
          type="button"
          title="Align Left"
          className={`editor-tool ${editor.isActive({ textAlign: 'left' }) ? 'active' : ''}`}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
        >
          ⇤
        </button>

        <button
          type="button"
          title="Align Center"
          className={`editor-tool ${editor.isActive({ textAlign: 'center' }) ? 'active' : ''}`}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
        >
          ↔
        </button>

        <button
          type="button"
          title="Align Right"
          className={`editor-tool ${editor.isActive({ textAlign: 'right' }) ? 'active' : ''}`}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
        >
          ⇥
        </button>

        <span className="toolbar-divider" />

        <button
          type="button"
          title="Undo"
          className="editor-tool"
          disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
        >
          ↶
        </button>

        <button
          type="button"
          title="Redo"
          className="editor-tool"
          disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
        >
          ↷
        </button>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
