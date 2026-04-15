'use client';

import { forwardRef, useEffect, useRef } from 'react';
import type { Card as CardModel, Suit } from '@/lib/types';
import { useSound } from './SoundProvider';

const SUIT_GLYPH: Record<Suit, string> = {
  Cœur: '♥',
  Pique: '♠',
  Carreau: '♦',
  Trèfle: '♣',
};

const VALUE_LABEL: Record<number, string> = {
  1: 'A',
  11: 'V',
  12: 'D',
  13: 'R',
};

function formatValue(v: number): string {
  return VALUE_LABEL[v] ?? String(v);
}

function suitColorClass(suit: Suit | null): string {
  if (!suit) return 'text-purple-600';
  return suit === 'Cœur' || suit === 'Carreau' ? 'text-red-600' : 'text-black';
}

export interface CardProps {
  card: CardModel;
  index: number;
  total: number;
  selected?: boolean;
  fan?: boolean;
  forbidden?: boolean;
  draggable?: boolean;
  onClick?: (card: CardModel) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
}

export const PlayingCard = forwardRef<HTMLDivElement, CardProps>(
  function PlayingCard(
    {
      card,
      index,
      total,
      selected,
      fan = true,
      forbidden,
      draggable = true,
      onClick,
      onReorder,
    },
    ref,
  ) {
    const sound = useSound();
    const innerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      if (!forbidden) return;
      sound.play('forbidden');
    }, [forbidden, sound]);

    const center = (total - 1) / 2;
    const offset = total > 1 ? (index - center) / center : 0;
    const isNarrow =
      typeof window !== 'undefined' && window.innerWidth < 768;
    const rotation = fan ? offset * (isNarrow ? 6 : 18) : 0;
    const lift = fan ? Math.abs(offset) * (isNarrow ? 4 : 10) : 0;
    const translateX = fan ? offset * 2 : 0;

    const suitGlyph = card.isJoker ? '★' : SUIT_GLYPH[card.suit as Suit] ?? '?';
    const label = card.isJoker ? 'J' : formatValue(card.value);
    const colorClass = suitColorClass(card.suit);

    const handleDragStart = (e: React.DragEvent) => {
      e.dataTransfer.setData('text/plain', String(index));
      e.dataTransfer.effectAllowed = 'move';
      innerRef.current?.classList.add('opacity-40');
    };
    const handleDragEnd = () => {
      innerRef.current?.classList.remove('opacity-40');
    };
    const handleDragOver = (e: React.DragEvent) => {
      if (!onReorder) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    };
    const handleDrop = (e: React.DragEvent) => {
      if (!onReorder) return;
      e.preventDefault();
      const from = Number(e.dataTransfer.getData('text/plain'));
      if (!Number.isNaN(from) && from !== index) onReorder(from, index);
    };

    return (
      <div
        ref={(node) => {
          innerRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        draggable={draggable}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => {
          sound.play('cardFlip');
          onClick?.(card);
        }}
        className={[
          'group relative cursor-pointer select-none transition-all duration-200 ease-out',
          'hover:!rotate-0 hover:!translate-y-[-28px] hover:scale-[1.18] hover:z-50',
          'animate-card-deal',
          selected ? 'ring-2 ring-cafe-brass shadow-[0_0_20px_rgba(200,155,74,0.6)]' : '',
          forbidden ? 'animate-shake animate-pulse-red' : '',
        ].join(' ')}
        style={{
          transform: `translateX(${translateX}px) translateY(${lift}px) rotate(${rotation}deg)`,
          zIndex: index,
          marginLeft:
            index === 0
              ? 0
              : `var(--card-overlap, -28px)`,
          animationDelay: `${Math.min(index, 14) * 35}ms`,
        }}
      >
        <div
          className={[
            'w-14 h-20 md:w-24 md:h-36 rounded-lg md:rounded-xl',
            'bg-gradient-to-br from-white via-cafe-ivory to-[#ece0c0]',
            'border border-black/10',
            'shadow-[0_4px_12px_rgba(0,0,0,0.55),0_2px_4px_rgba(0,0,0,0.4)] md:shadow-[0_8px_20px_rgba(0,0,0,0.55),0_2px_4px_rgba(0,0,0,0.4)]',
            'flex flex-col justify-between p-1 md:p-2',
            'transition-transform duration-200',
            'group-hover:shadow-[0_18px_36px_rgba(0,0,0,0.7),0_4px_10px_rgba(0,0,0,0.5)]',
          ].join(' ')}
        >
          <div
            className={`flex flex-col items-start leading-none ${colorClass}`}
          >
            <span className="text-sm md:text-xl font-bold">{label}</span>
            <span className="text-xs md:text-lg">{suitGlyph}</span>
          </div>
          <div
            className={`text-2xl md:text-5xl self-center ${colorClass} drop-shadow-sm`}
          >
            {suitGlyph}
          </div>
          <div
            className={`flex flex-col items-end leading-none rotate-180 ${colorClass}`}
          >
            <span className="text-sm md:text-xl font-bold">{label}</span>
            <span className="text-xs md:text-lg">{suitGlyph}</span>
          </div>
        </div>
      </div>
    );
  },
);
