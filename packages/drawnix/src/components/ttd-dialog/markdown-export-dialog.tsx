import { ATTACHED_ELEMENT_CLASS_NAME } from '@plait/core';
import { Dialog, DialogClose, DialogContent, DialogHeading } from '../dialog/dialog';
import { useI18n } from '../../i18n';
import { download } from '../../utils/common';
import './ttd-dialog.scss';

interface MarkdownExportDialogProps {
  container: HTMLElement;
  markdown: string;
  onClose: () => void;
}

export const MarkdownExportDialog = ({
  container,
  markdown,
  onClose,
}: MarkdownExportDialogProps) => {
  const { t } = useI18n();
  const save = () => {
    download(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }), 'mind-map.md');
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        className={`Dialog markdown-export ${ATTACHED_ELEMENT_CLASS_NAME}`}
        container={container.closest<HTMLElement>('.drawnix')}
      >
        <DialogHeading>{t('dialog.markdown.syntax')}</DialogHeading>
        <textarea
          className="ttd-dialog-input"
          readOnly
          value={markdown}
          aria-label={t('dialog.markdown.preview')}
        />
        <div className="markdown-export__actions">
          <DialogClose className="drawnix-button">{t('cleanConfirm.cancel')}</DialogClose>
          <button className="drawnix-button ttd-dialog-panel-button" onClick={save}>
            {t('menu.saveAsFile')} (.md)
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
