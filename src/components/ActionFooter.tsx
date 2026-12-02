import { LoaderCircle } from 'lucide-react';
import { useMainButton } from '../telegram/mainButton';

interface ActionFooterProps {
  text: string;
  onClick: () => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  note?: string;
}

export function ActionFooter({ text, onClick, loading = false, disabled = false, note }: ActionFooterProps) {
  const telegramButton = useMainButton({ text, visible: true, loading, disabled, onClick });
  if (telegramButton) return null;
  return (
    <div className="action-footer">
      {note && <p className="action-note">{note}</p>}
      <button className="primary-button" onClick={() => void onClick()} disabled={disabled || loading}>
        {loading && <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />}
        <span>{text}</span>
      </button>
    </div>
  );
}
