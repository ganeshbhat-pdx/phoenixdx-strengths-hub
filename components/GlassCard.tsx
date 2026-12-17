'use client';
import { useRef, type CSSProperties, type ReactNode, type ElementType } from 'react';

interface Props {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  style?: CSSProperties;
  interactive?: boolean;
  [key: string]: unknown;
}

/** A frosted glass surface with a soft liquid sheen that follows the pointer. */
export default function GlassCard({ children, className = '', as: Tag = 'div', style, interactive, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <Tag
      ref={ref}
      onPointerMove={onMove}
      className={`glass ${interactive ? 'interactive' : ''} ${className}`}
      style={style}
      {...rest}
    >
      {children}
    </Tag>
  );
}
