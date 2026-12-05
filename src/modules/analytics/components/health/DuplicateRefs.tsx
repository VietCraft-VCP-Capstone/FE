import { Tooltip } from 'antd';
import { Link } from 'react-router-dom';
import type { DuplicateRef } from './duplicateRefData';
import { FOCUS } from './healthStats';
import { cdnThumb } from './cdnImage';

const ITEM = `inline-flex max-w-[180px] shrink-0 items-center gap-1 rounded border border-stone-300 bg-white p-0.5 pr-1.5 text-[11px] text-stone-700 no-underline hover:border-stone-400 ${FOCUS}`;

function Body({ item }: { item: DuplicateRef }) {
  return (
    <>
      <img src={cdnThumb(item.url, 28)} loading="lazy" alt={item.label} className="block size-7 shrink-0 rounded-sm object-cover" />
      <span className="truncate font-medium">{item.shop}</span>
    </>
  );
}

function Ref({ r, onPreview }: { r: DuplicateRef; onPreview: (index: number) => void }) {
  return (
    <Tooltip title={r.href ? `${r.label} · bấm để mở` : r.label}>
      {r.href ? (
        <Link to={r.href} target="_blank" rel="noreferrer" className={ITEM} aria-label={r.label}>
          <Body item={r} />
        </Link>
      ) : (
        <button type="button" className={`${ITEM} cursor-zoom-in`} aria-label={r.label}
          onClick={() => r.imageIndex !== undefined && onPreview(r.imageIndex)}>
          <Body item={r} />
        </button>
      )}
    </Tooltip>
  );
}

function Group({ title, refs, onPreview }: { title: string; refs: DuplicateRef[]; onPreview: (index: number) => void }) {
  if (!refs.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="text-[11px] font-medium text-stone-500">{title}</span>
      {refs.map(r => <Ref key={r.url} r={r} onPreview={onPreview} />)}
    </div>
  );
}

export function DuplicateRefs({ refs, onPreview }: { refs: DuplicateRef[]; onPreview: (index: number) => void }) {
  return (
    <>
      <Group title="Trùng với:" refs={refs.filter(r => !r.similar)} onPreview={onPreview} />
      <Group title="Gần giống:" refs={refs.filter(r => r.similar)} onPreview={onPreview} />
    </>
  );
}
