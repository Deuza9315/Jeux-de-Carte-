'use client';

import { useCallback, useState } from 'react';
import type { Card as CardModel } from '@/lib/types';
import { PlayingCard } from './Card';

export interface HandProps {
  cards: CardModel[];
  onReorder: (next: CardModel[]) => void;
  selectedIds?: Set<string>;
  forbiddenIds?: Set<string>;
  onToggleSelect?: (card: CardModel) => void;
}

export function Hand({
  cards,
  onReorder,
  selectedIds,
  forbiddenIds,
  onToggleSelect,
}: HandProps) {
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleReorder = useCallback(
    (from: number, to: number) => {
      if (from === to) return;
      const next = [...cards];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      onReorder(next);
      setDragOverIndex(null);
    },
    [cards, onReorder],
  );

  return (
    <div className="relative w-full min-h-[130px] md:min-h-[220px] flex justify-center items-end perspective-800 pb-2 md:pb-4">
      <div
        className="relative flex items-end justify-center"
        onDragOver={(e) => e.preventDefault()}
      >
        {cards.map((card, index) => (
          <PlayingCard
            key={card.id}
            card={card}
            index={index}
            total={cards.length}
            selected={selectedIds?.has(card.id)}
            forbidden={forbiddenIds?.has(card.id)}
            onClick={onToggleSelect}
            onReorder={handleReorder}
          />
        ))}
      </div>
      {dragOverIndex !== null && null}
    </div>
  );
}
