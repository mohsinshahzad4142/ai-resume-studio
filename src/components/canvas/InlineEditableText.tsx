import React, { useEffect, useRef, useState } from 'react';

interface InlineEditableTextProps {
  value: string;
  onChange: (next: string) => void;
  interactive?: boolean;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  as?: 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'p';
}

export function InlineEditableText({
  value,
  onChange,
  interactive = true,
  multiline = false,
  placeholder = 'Double-click to edit',
  className = '',
  style,
  as = 'span',
}: InlineEditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    setEditing(false);
    if (draft !== value) {
      onChange(draft);
    }
  };

  if (!interactive) {
    const Tag = as;
    return (
      <Tag className={className} style={style}>
        {value}
      </Tag>
    );
  }

  if (editing) {
    if (multiline) {
      return (
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setDraft(value);
              setEditing(false);
            }
          }}
          rows={Math.max(2, Math.ceil(draft.length / 75))}
          className={`w-full bg-indigo-50/70 text-slate-900 rounded px-1.5 py-0.5 outline-2 outline-indigo-500 resize-y ${className}`}
          style={{ ...style, color: '#0f172a' }}
        />
      );
    }

    return (
      <input
        ref={inputRef as React.RefObject<HTMLInputElement>}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(value);
            setEditing(false);
          }
        }}
        className={`w-full min-w-[60px] bg-indigo-50/80 text-slate-900 rounded px-1 py-0.5 outline-2 outline-indigo-500 ${className}`}
        style={{ ...style, color: '#0f172a' }}
      />
    );
  }

  const Tag = as;
  return (
    <Tag
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      title="Double-click to edit inline"
      className={`cursor-text rounded hover:outline hover:outline-1 hover:outline-indigo-400/60 transition-shadow ${className}`}
      style={style}
    >
      {value || <span className="opacity-40 italic">{placeholder}</span>}
    </Tag>
  );
}
