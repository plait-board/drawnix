import React, { useState } from 'react';
import { ATTACHED_ELEMENT_CLASS_NAME, PlaitBoard } from '@plait/core';
import { useI18n } from '../../../i18n';
import { alignSelection, AlignmentAction, getAlignmentState } from '../../../utils/alignment';
import { AlignmentIcon } from '../../icons';
import Menu from '../../menu/menu';
import MenuItem from '../../menu/menu-item';
import MenuSeparator from '../../menu/menu-separator';
import { Popover, PopoverContent, PopoverTrigger } from '../../popover/popover';
import { ToolButton } from '../../tool-button';

const alignmentActions = [
  'alignLeft',
  'alignHorizontalCenter',
  'alignRight',
  'alignTop',
  'alignVerticalCenter',
  'alignBottom',
] as const satisfies readonly AlignmentAction[];

const distributionActions = [
  'distributeHorizontal',
  'distributeVertical',
] as const satisfies readonly AlignmentAction[];

export const AlignmentButton = ({ board }: { board: PlaitBoard }) => {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const { canAlign, canDistribute, hasGroup } = getAlignmentState(board);

  if (!canAlign) {
    return null;
  }

  return (
    <div
      onKeyDown={(event) => {
        // Keep button activation keys from switching the board to the hand tool.
        if (event.key === ' ' || event.key === 'Enter') event.stopPropagation();
      }}
    >
      <Popover open={menuOpen} onOpenChange={setMenuOpen} placement="bottom-start" sideOffset={12}>
        <PopoverTrigger asChild>
          <ToolButton
            className="property-button"
            visible
            selected={menuOpen}
            icon={AlignmentIcon}
            type="icon"
            title={t('alignment.title')}
            aria-label={t('alignment.title')}
            onClick={() => setMenuOpen(!menuOpen)}
          />
        </PopoverTrigger>
        {/* Focus must not scroll the board's oversized viewport container. */}
        <PopoverContent
          container={PlaitBoard.getBoardContainer(board).parentElement}
          className={ATTACHED_ELEMENT_CLASS_NAME}
        >
          <Menu className="alignment-menu" onSelect={() => setMenuOpen(false)}>
            {alignmentActions.map((action) => (
              <MenuItem
                key={action}
                onSelect={() => alignSelection(board, action)}
                aria-label={t(`alignment.${action}`)}
              >
                {t(`alignment.${action}`)}
              </MenuItem>
            ))}
            <MenuSeparator />
            {distributionActions.map((action) => (
              <MenuItem
                key={action}
                onSelect={() => alignSelection(board, action)}
                disabled={!canDistribute}
                title={
                  canDistribute
                    ? undefined
                    : t(hasGroup ? 'alignment.ungroupToDistribute' : 'alignment.distributeMinimum')
                }
                aria-label={t(`alignment.${action}`)}
              >
                {t(`alignment.${action}`)}
              </MenuItem>
            ))}
          </Menu>
        </PopoverContent>
      </Popover>
    </div>
  );
};
