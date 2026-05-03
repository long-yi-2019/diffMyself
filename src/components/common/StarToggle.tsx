import { Star } from 'lucide-react';

interface StarToggleProps {
  starred: boolean;
  onToggle: () => void;
}

export function StarToggle({ starred, onToggle }: StarToggleProps) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className="text-gray-300 hover:text-yellow-400 transition-colors"
      title={starred ? 'Unstar' : 'Star'}
    >
      <Star size={18} fill={starred ? 'currentColor' : 'none'} className={starred ? 'text-yellow-400' : ''} />
    </button>
  );
}
