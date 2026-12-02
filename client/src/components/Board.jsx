import { useState } from 'react';
import { Chess } from 'chess.js';
import ChessPiece from './ChessPiece';

export default function Board({ fen, playerColor, onMove }) {
  const [selected, setSelected] = useState(null);
  const chess = new Chess(fen);
  const board = chess.board();

  const legalMoves = selected
    ? chess.moves({ square: selected, verbose: true }).map((m) => m.to)
    : [];

  const handleSquareClick = (square) => {
    if (selected && legalMoves.includes(square)) {
      onMove({ from: selected, to: square, promotion: 'q' });
      setSelected(null);
      return;
    }

    const piece = chess.get(square);
    if (piece && piece.color === playerColor && chess.turn() === playerColor) {
      setSelected(square);
    } else {
      setSelected(null);
    }
  };

  const rows = playerColor === 'b' ? [...board].reverse() : board;

  return (
    <div className="grid grid-cols-8 grid-rows-8 w-full aspect-square border-2 border-gray-700 rounded-sm overflow-hidden select-none shadow-2xl">
      {rows.map((row, rIdx) => {
        const cols = playerColor === 'b' ? [...row].reverse() : row;
        const rank = playerColor === 'b' ? rIdx + 1 : 8 - rIdx;

        return cols.map((cell, cIdx) => {
          const file = String.fromCharCode(97 + (playerColor === 'b' ? 7 - cIdx : cIdx));
          const square = `${file}${rank}`;
          const isDark = (rIdx + cIdx) % 2 === 1;
          const isSelected = selected === square;
          const isHint = legalMoves.includes(square);
          const coordColor = isDark ? 'text-[#eeeed2]/80' : 'text-[#4e8c5d]/90';

          return (
            <div
              key={square}
              onClick={() => handleSquareClick(square)}
              className={`aspect-square flex items-center justify-center cursor-pointer relative ${
                isSelected ? 'bg-amber-300/80' : isDark ? 'bg-[#4e8c5d]' : 'bg-[#eeeed2]'
              }`}
            >
              {cIdx === 0 && (
                <span className={`absolute top-0.5 left-1 text-[10px] font-bold leading-none ${coordColor}`}>
                  {rank}
                </span>
              )}
              {rIdx === 7 && (
                <span className={`absolute bottom-0.5 right-1 text-[10px] font-bold leading-none ${coordColor}`}>
                  {file}
                </span>
              )}
              {cell && <ChessPiece color={cell.color} type={cell.type} />}
              {isHint && (
                <span className="absolute w-3.5 h-3.5 rounded-full bg-black/25" />
              )}
            </div>
          );
        });
      })}
    </div>
  );
}
