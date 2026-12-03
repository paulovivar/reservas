import type { Block } from '../hooks/useAvailability';

const blockClass = ({ status, started }: Block, locked: boolean): string => {
  if (started || locked) return 'border-gray-200 bg-gray-100 text-gray-400';
  return status === 'available'
    ? 'border-emerald-600 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
    : 'border-red-200 bg-red-50 text-red-800';
};

interface Props {
  blocks: Block[];
  onSelect: (block: Block) => void;
  /** Deshabilita todos los bloques sin cambiar sus etiquetas. */
  locked?: boolean;
}

export const SlotGrid = ({ blocks, onSelect, locked = false }: Props) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {blocks.map((block) => (
      <button
        key={block.startTime}
        type="button"
        disabled={locked || block.started || block.status === 'reserved'}
        onClick={() => onSelect(block)}
        className={`rounded-md border px-3 py-2 text-left disabled:cursor-not-allowed ${blockClass(block, locked)}`}
      >
        <span className="block font-medium">
          {block.startTime}–{block.endTime}
        </span>{' '}
        <span className="text-sm">{block.status === 'available' ? 'Disponible' : 'Reservado'}</span>
      </button>
    ))}
  </div>
);
