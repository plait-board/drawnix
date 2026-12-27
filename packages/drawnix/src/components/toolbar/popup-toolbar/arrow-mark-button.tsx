import React, { useState } from 'react';
import { ToolButton } from '../../tool-button';
import classNames from 'classnames';
import { PlaitBoard } from '@plait/core';
import { ArrowIcon, LineIcon } from '../../icons';
import { Popover, PopoverContent, PopoverTrigger } from '../../popover/popover';
import { ArrowLineHandle, ArrowLineMarkerType } from '@plait/draw';
import { getArrowEndState } from '../../../transforms/line-style';
import { ArrowMarkerPicker, stopLineButtonKey } from '../../arrow-mark-picker';
import { useI18n } from '../../../i18n';
import type { Translations } from '../../../i18n';

export type ArrowMarkButtonProps = {
  board: PlaitBoard;
  endProperty?: ArrowLineHandle;
  children?: React.ReactNode;
  end: 'source' | 'target';
};

export const ArrowMarkButton: React.FC<ArrowMarkButtonProps> = ({ board, end, endProperty }) => {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const container = PlaitBoard.getBoardContainer(board);
  const { t } = useI18n();
  if (!endProperty) {
    return null;
  }
  const { marker, scales } = getArrowEndState(board, end);
  const endLabelKey: keyof Translations = end === 'source' ? 'line.source' : 'line.target';
  const markerLabelKey: keyof Translations =
    marker === undefined
      ? 'lineStyle.mixed'
      : marker === ArrowLineMarkerType.none
        ? 'line.none'
        : 'line.arrow';
  const title = `${t(endLabelKey)} — ${t(markerLabelKey)}`;

  return (
    <Popover sideOffset={12} open={isPopoverOpen} onOpenChange={setIsPopoverOpen} placement={'top'}>
      <div style={{ display: 'contents' }} onKeyDown={stopLineButtonKey}>
        <PopoverTrigger asChild>
          <ToolButton
            className={classNames(
              `property-button  ${end === 'source' ? 'source-arrow-button' : ''}`
            )}
            visible={true}
            icon={marker === ArrowLineMarkerType.none ? LineIcon : ArrowIcon}
            type="button"
            title={title}
            aria-label={title}
            selected={isPopoverOpen}
            onClick={() => {
              setIsPopoverOpen(!isPopoverOpen);
            }}
          ></ToolButton>
        </PopoverTrigger>
      </div>
      <PopoverContent container={container}>
        <ArrowMarkerPicker board={board} end={end} marker={marker} scales={scales} />
      </PopoverContent>
    </Popover>
  );
};
