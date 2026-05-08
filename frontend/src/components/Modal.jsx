import { useEffect, useRef } from 'react';

/**
 * Generic modal using the native <dialog> element.
 * - Backdrop click closes the modal
 * - Escape key closes the modal (native <dialog> behavior)
 * - First input/textarea/select in content is auto-focused when opened
 *
 * Children render whatever content. Caller controls open state and content.
 */
export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => {
        const panel = dialog.querySelector('[data-modal-panel]');
        if (!panel) return;
        const firstField = panel.querySelector(
          'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled])',
        );
        if (firstField) {
          firstField.focus();
        }
      });
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Backdrop click — native <dialog> reports clicks on the dialog itself when
  // the user actually clicked the backdrop. We measure the click target.
  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  // Esc key fires the dialog's `cancel` event — wire that to onClose.
  const handleCancel = (e) => {
    e.preventDefault();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      onCancel={handleCancel}
      className={`bg-transparent backdrop:bg-black/60 ${maxWidth} w-full p-0 m-auto`}
    >
      <div className="bg-white border border-cream-border rounded-lg shadow-xl text-ink" data-modal-panel>
        <div className="flex items-center justify-between border-b border-cream-border p-5">
          <h2 className="font-semibold text-lg text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-soft hover:text-ink text-xl leading-none"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </dialog>
  );
}
