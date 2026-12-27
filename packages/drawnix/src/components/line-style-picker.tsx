import React from 'react';
import { useI18n } from '../i18n';
import { commonValue, LineEnd } from '../transforms/line-style';
import Stack from './stack';
import { ToolButton } from './tool-button';

type LineStylePickerProps = {
  end?: LineEnd;
  values: number[];
  onChange: (value: number) => void;
};

export const LineStylePicker = ({ end, values, onChange }: LineStylePickerProps) => {
  const { t } = useI18n();
  if (!values.length) {
    return null;
  }

  const label = t(end ? 'lineStyle.arrowSize' : 'lineStyle.width');
  const options = end ? [0.5, 1, 1.5, 2] : [1, 2, 4, 6];
  const format = (value: number) => (end ? `${Math.round(value * 100)}%` : `${value} px`);
  const current = commonValue(values);

  return (
    <div
      role="group"
      aria-label={label}
      onKeyDown={(event) => {
        // Keep button activation local. The board reserves Space for panning.
        if (event.key === 'Enter' || event.key === ' ') {
          event.stopPropagation();
        }
      }}
      style={{
        padding: '4px 8px',
        color: 'var(--icon-fill-color)',
        fontSize: 12,
        whiteSpace: 'nowrap',
      }}
    >
      <Stack.Row justifyContent="space-between" gap={2}>
        <span>{label}</span>
        <span>{current === undefined ? t('lineStyle.mixed') : format(current)}</span>
      </Stack.Row>
      <Stack.Row justifyContent="space-between">
        {options.map((value) => {
          const title = `${label} — ${format(value)}`;
          return (
            <ToolButton
              key={value}
              className="property-button"
              type="button"
              visible
              title={title}
              aria-label={title}
              selected={value === current}
              onClick={() => onChange(value)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {end ? (
                  <>
                    <path d="M2 12H21" strokeWidth="2" />
                    <path
                      d="M0 0 -9 -4 -6 0 -9 4Z"
                      transform={`translate(22 12) scale(${value})`}
                      fill="currentColor"
                      stroke="none"
                    />
                  </>
                ) : (
                  <path d="M3 12H21" strokeWidth={value} strokeLinecap="round" />
                )}
              </svg>
            </ToolButton>
          );
        })}
      </Stack.Row>
    </div>
  );
};
