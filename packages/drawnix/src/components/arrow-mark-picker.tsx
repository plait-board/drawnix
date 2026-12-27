import classNames from 'classnames';
import { Island } from './island';
import Stack from './stack';
import { ToolButton } from './tool-button';
import { LineIcon, ArrowIcon } from './icons';
import { ATTACHED_ELEMENT_CLASS_NAME, PlaitBoard } from '@plait/core';
import React from 'react';
import { ArrowLineMarkerType } from '@plait/draw';
import { getArrowEndState, LineEnd, setArrowEnd } from '../transforms/line-style';
import { LineStylePicker } from './line-style-picker';
import { useI18n } from '../i18n';

export const stopLineButtonKey = (event: React.KeyboardEvent) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.stopPropagation();
  }
};

export type ArrowMarkerPickerProps = {
  board: PlaitBoard;
  end: LineEnd;
  marker?: ArrowLineMarkerType;
  scales: number[];
};

export const ArrowMarkerPicker: React.FC<ArrowMarkerPickerProps> = ({
  board,
  end,
  marker,
  scales,
}) => {
  const { t } = useI18n();

  const markerHandlers = (type: ArrowLineMarkerType) => {
    const select = () => {
      // The pointer release can precede both the click and the next render.
      if (getArrowEndState(board, end).marker !== type) {
        setArrowEnd(board, end, type);
      }
    };
    return { onPointerUp: select, onClick: select };
  };

  return (
    <Island
      onKeyDown={stopLineButtonKey}
      padding={2}
      className={classNames(
        `${ATTACHED_ELEMENT_CLASS_NAME} ${end === 'source' ? 'source-arrow-island' : ''} `
      )}
    >
      <Stack.Row gap={1} justifyContent="space-around">
        <ToolButton
          className={classNames(`property-button`)}
          visible={true}
          icon={LineIcon}
          type="button"
          title={t('line.none')}
          aria-label={t('line.none')}
          selected={marker === ArrowLineMarkerType.none}
          {...markerHandlers(ArrowLineMarkerType.none)}
        ></ToolButton>
        <ToolButton
          className={classNames(`property-button`)}
          visible={true}
          icon={ArrowIcon}
          type="button"
          title={t('line.arrow')}
          aria-label={t('line.arrow')}
          selected={marker === ArrowLineMarkerType.arrow}
          {...markerHandlers(ArrowLineMarkerType.arrow)}
        ></ToolButton>
      </Stack.Row>
      <LineStylePicker
        end={end}
        values={scales}
        onChange={(scale) => setArrowEnd(board, end, scale)}
      />
    </Island>
  );
};
