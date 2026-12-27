import { useBoard } from '@plait-board/react-board';
import { PlaitPointerType } from '@plait/core';
import { useRef, useState } from 'react';
import { parseFileContents } from '../../data/blob';
import { useDrawnix } from '../../hooks/use-drawnix';
import { useI18n } from '../../i18n';
import { captureSelection, insertShape } from './board';
import { catalog, categories } from './catalog';
import {
  bounds,
  LibraryShape,
  loadLibrary,
  mergeLibrary,
  maxBytes,
  parseLibrary,
  Part,
  saveLibrary,
  serializeLibrary,
  validName,
} from './library';
import { createShapeMatcher } from './search';
import './shape-library.scss';

type Category = (typeof categories)[number];

function Preview({ parts }: { parts: readonly Part[] }) {
  const { left, top, width, height } = bounds(parts);
  const pad = Math.max(...parts.map((part) => part[7]));
  return (
    <svg
      aria-hidden="true"
      viewBox={`${left - pad} ${top - pad} ${width + 2 * pad} ${height + 2 * pad}`}
    >
      {parts.map(([kind, x, y, w, h, fill, stroke, strokeWidth], index) => {
        const style = { fill, stroke, strokeWidth };
        const cx = x + w / 2;
        const cy = y + h / 2;
        if (kind === 'ellipse') {
          return <ellipse key={index} {...style} cx={cx} cy={cy} rx={w / 2} ry={h / 2} />;
        }
        if (kind === 'rectangle') {
          return <rect key={index} {...style} x={x} y={y} width={w} height={h} />;
        }
        const points =
          kind === 'triangle'
            ? `${cx},${y} ${x + w},${y + h} ${x},${y + h}`
            : `${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`;
        return <polygon key={index} {...style} points={points} />;
      })}
    </svg>
  );
}

function exportLibrary(shapes: LibraryShape[]) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([serializeLibrary(shapes)], { type: 'application/json' })
  );
  link.download = 'drawnix-shapes.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function ShapeLibrary({ onClose }: { onClose: () => void }) {
  const board = useBoard();
  const { setAppState } = useDrawnix();
  const { t, language } = useI18n();
  const [category, setCategory] = useState<Category>('all');
  const [query, setQuery] = useState('');
  const [name, setName] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [custom, setCustom] = useState(() => {
    try {
      return loadLibrary();
    } catch {
      return null;
    }
  });

  const matches = createShapeMatcher(query);
  const items = [
    ...catalog.map(({ id, category, parts }) => ({
      name: t(`shapeLibrary.${id}`),
      category,
      parts,
      id,
      index: -1,
    })),
    ...(custom ?? []).map((shape, index) => ({
      ...shape,
      id: '',
      category: 'custom' as const,
      index,
    })),
  ].filter(
    (item) =>
      (category === 'all' || item.category === category) &&
      matches(item.name, item.id, item.category, t(`shapeLibrary.${item.category}`))
  );

  function update(shapes: LibraryShape[]) {
    try {
      saveLibrary(shapes);
      setCustom(shapes);
      setName(null);
      setError('');
      setQuery('');
      setCategory('custom');
    } catch {
      setError(t('shapeLibrary.storageError'));
    }
  }

  async function importFile(file: File) {
    if (!custom || reading) return;
    setReading(true);
    try {
      if (file.size > maxBytes) throw new Error('File too large');
      const incoming = parseLibrary(await parseFileContents(file));
      update(mergeLibrary(custom, incoming));
    } catch {
      setError(t('shapeLibrary.invalidFile'));
    } finally {
      setReading(false);
    }
  }

  function insert(parts: readonly Part[]) {
    insertShape(board, parts);
    setAppState((state) => ({
      ...state,
      toolState: { ...state.toolState, pointer: PlaitPointerType.selection },
    }));
    onClose();
  }

  return (
    <section
      className="shape-library"
      aria-label={t('shapeLibrary.title')}
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') event.stopPropagation();
      }}
      onPaste={(event) => event.stopPropagation()}
      onCopy={(event) => event.stopPropagation()}
      onCut={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      <header>
        <strong>{t('shapeLibrary.title')}</strong>
        <button type="button" onClick={onClose} aria-label={t('shapeLibrary.close')}>
          ×
        </button>
      </header>
      <div className="shape-library__row">
        <input
          ref={searchInput}
          type="search"
          autoFocus
          aria-label={t('shapeLibrary.search')}
          placeholder={t('shapeLibrary.search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label={t('shapeLibrary.category')}
          value={category}
          onChange={(event) => setCategory(event.target.value as Category)}
        >
          {categories.map((key) => (
            <option key={key} value={key}>
              {t(`shapeLibrary.${key}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="shape-library__grid">
        {items.map(({ name, parts, id, index }) => (
          <div key={id || index}>
            <button
              className="shape-library__tile"
              type="button"
              title={name}
              onClick={() => insert(parts)}
            >
              <Preview parts={parts} />
              <span>{name}</span>
            </button>
            {custom && index >= 0 && (
              <button
                type="button"
                className="shape-library__remove"
                disabled={reading}
                title={t('general.delete')}
                aria-label={`${t('general.delete')} ${name}`}
                onClick={() => update(custom.filter((_, i) => i !== index))}
              >
                ×
              </button>
            )}
          </div>
        ))}
        {!items.length && (
          <p>
            {t('shapeLibrary.empty')}{' '}
            {query.trim() && (
              <button
                type="button"
                aria-label={`${t('cleanConfirm.cancel')} ${t('shapeLibrary.search')}`}
                onClick={() => {
                  setQuery('');
                  searchInput.current?.focus();
                }}
              >
                ×
              </button>
            )}
          </p>
        )}
      </div>
      {custom &&
        (name === null ? (
          <div className="shape-library__row">
            <button
              type="button"
              disabled={reading}
              onClick={() => {
                setError('');
                setName('');
              }}
            >
              + {t('shapeLibrary.add')}
            </button>
            <button type="button" disabled={reading} onClick={() => fileInput.current?.click()}>
              {t('shapeLibrary.import')}
            </button>
            <input
              hidden
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              aria-label={t('shapeLibrary.import')}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void importFile(file);
              }}
            />
            <button
              type="button"
              disabled={!custom.length || reading}
              onClick={() => exportLibrary(custom)}
            >
              {t('shapeLibrary.export')}
            </button>
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const parts = captureSelection(board);
              if (!parts) setError(t('shapeLibrary.selectionHelp'));
              else if (!validName(name.trim())) setError(t('shapeLibrary.invalidName'));
              else update([...custom, { name: name.trim(), parts }]);
            }}
          >
            <div className="shape-library__row">
              <input
                autoFocus
                aria-label={t('shapeLibrary.name')}
                placeholder={t('shapeLibrary.name')}
                maxLength={48}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <button type="submit">{t('shapeLibrary.save')}</button>
              <button
                type="button"
                onClick={() => {
                  setName(null);
                  setError('');
                }}
              >
                {t('cleanConfirm.cancel')}
              </button>
            </div>
            {!error && <p>{t('shapeLibrary.selectionHelp')}</p>}
          </form>
        ))}
      {(!custom || error) && <p role="alert">{error || t('shapeLibrary.storageError')}</p>}
    </section>
  );
}
