import { useBoard } from '@plait-board/react-board';
import { Popover, PopoverContent, PopoverTrigger } from '../../popover/popover';
import { ATTACHED_ELEMENT_CLASS_NAME, PlaitBoard } from '@plait/core';
import { useState } from 'react';
import { ToolButton } from '../../tool-button';
import { ExtraToolsIcon } from '../../icons';
import Menu from '../../menu/menu';
import MenuItem from '../../menu/menu-item';
import { ShapeLibrary } from '../../shape-library/shape-library';
import { MarkdownToDrawnixItem, MermaidToDrawnixItem } from './menu-items';
import { useI18n } from '../../../i18n';

export const ExtraToolsButton = () => {
  const board = useBoard();
  const { t } = useI18n();
  const container = PlaitBoard.getBoardContainer(board);
  const [panel, setPanel] = useState<'menu' | 'library' | null>(null);
  const close = () => setPanel(null);
  return (
    <Popover
      sideOffset={12}
      open={!!panel}
      modal={panel === 'library'}
      onOpenChange={(open) => setPanel(open ? 'menu' : null)}
      placement="bottom"
    >
      <PopoverTrigger asChild>
        <ToolButton
          type="icon"
          visible={true}
          selected={!!panel}
          icon={ExtraToolsIcon}
          title={`${t('toolbar.extraTools')} · ${t('shapeLibrary.title')}`}
          aria-label={t('toolbar.extraTools')}
          onClick={() => setPanel(panel ? null : 'menu')}
        />
      </PopoverTrigger>
      <PopoverContent
        container={container}
        className={`${ATTACHED_ELEMENT_CLASS_NAME} shape-library-popover`}
      >
        {panel === 'library' ? (
          <ShapeLibrary onClose={close} />
        ) : (
          <Menu onSelect={close}>
            <MenuItem
              onSelect={(event) => {
                event.preventDefault();
                setPanel('library');
              }}
              icon={
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <circle cx="17.5" cy="6.5" r="4" />
                  <path d="M2 21l4.5-8 4.5 8ZM13 17.5l4.5-4.5 4.5 4.5-4.5 4.5Z" />
                </svg>
              }
            >
              {t('shapeLibrary.title')}
            </MenuItem>
            <MermaidToDrawnixItem />
            <MarkdownToDrawnixItem />
          </Menu>
        )}
      </PopoverContent>
    </Popover>
  );
};
