import { useState, type ReactNode } from 'react';

interface Props {
  title: string;
  children: ReactNode;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export const ConfirmDialog = ({ title, children, onConfirm, onClose }: Props) => {
  const [sending, setSending] = useState(false);

  const handleConfirm = async () => {
    setSending(true);
    await onConfirm();
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={(event) => event.key === 'Escape' && !sending && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-sm space-y-4 rounded-lg bg-white p-6 shadow-lg"
      >
        <h2 className="text-lg font-semibold">{title}</h2>
        <div>{children}</div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            disabled={sending}
            onClick={onClose}
            className="rounded-md border border-gray-300 px-4 py-2 hover:bg-gray-50"
          >
            Volver
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={handleConfirm}
            className="rounded-md bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
};
