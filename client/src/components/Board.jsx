import { useState } from 'react';
import { Chess } from 'chess.js';
import ChessPiece from './ChessPiece';

const PROMO_PIECES = ['q', 'r', 'b', 'n'];

export default function Board({ fen, playerColor, lastMove, onMove }) {
  const [selected, setSelected] = useState(null);
  const [pendingPromo, setPendingPromo] = useState(null);

  const chess = new Chess(fen);
  const board = chess.board();
  const inCheck = chess.inCheck();
  const turnColor = chess.turn();

  const legalMoves = selected
    ? chess.moves({ square: selected, verbose: true }).map((m) => m.to)
    : [];

  const tryMove = (from, to) => {
    const validTargets = chess.moves({ square: from, verbose: true }).map((m) => m.to);
    if (!validTargets.includes(to)) return false;

    const movingPiece = chess.get(from);
    const isPromo =
      movingPiece?.type === 'p' &&
      ((movingPiece.color === 'w' && to[1] === '8') ||
        (movingPiece.color === 'b' && to[1] === '1'));

    if (isPromo) {
      setPendingPromo({ from, to });
      return true;
    }

    onMove({ from, to });
    setSelected(null);
    return true;
  };

  const handleSquareClick = (square) => {
    if (pendingPromo) return;
    if (selected && tryMove(selected, square)) return;

    const piece = chess.get(square);
    if (piece && piece.color === playerColor && chess.turn() === playerColor) {
      setSelected(square);
    } else {
      setSelected(null);
    }
  };

  const handleDragStart = (e, square) => {
    if (pendingPromo) return e.preventDefault();
    e.dataTransfer.setData('text/plain', square);
    e.dataTransfer.effectAllowed = 'move';
    setSelected(square);
  };

  const handleDrop = (e, toSquare) => {
    e.preventDefault();
    if (pendingPromo) return;
    const fromSquare = e.dataTransfer.getData('text/plain') || selected;
    if (!fromSquare || fromSquare === toSquare) return;
    if (!tryMove(fromSquare, toSquare)) {
      setSelected(null);
    }
  };

  const handleSelectPromo = (pieceType) => {
    if (!pendingPromo) return;
    onMove({ ...pendingPromo, promotion: pieceType });
    setPendingPromo(null);
    setSelected(null);
  };

  const rows = playerColor === 'b' ? [...board].reverse() : board;

  return (
    <div className="relative w-full aspect-square">
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full border-2 border-gray-700 rounded-sm overflow-hidden select-none shadow-2xl">
        {rows.map((row, rIdx) => {
          const cols = playerColor === 'b' ? [...row].reverse() : row;
          const rank = playerColor === 'b' ? rIdx + 1 : 8 - rIdx;

          return cols.map((cell, cIdx) => {
            const file = String.fromCharCode(97 + (playerColor === 'b' ? 7 - cIdx : cIdx));
            const square = `${file}${rank}`;
            const isDark = (rIdx + cIdx) % 2 === 1;
            const isSelected = selected === square;
            const isCheckedKing = inCheck && cell?.type === 'k' && cell?.color === turnColor;
            const isLastMove = lastMove?.from === square || lastMove?.to === square;
            const isHint = legalMoves.includes(square);
            const canDrag = Boolean(cell && cell.color === playerColor && chess.turn() === playerColor);
            const coordColor = isDark ? 'text-[#eeeed2]/80' : 'text-[#4e8c5d]/90';

            const squareBg = isCheckedKing
              ? 'bg-red-600/85 ring-2 ring-inset ring-red-300'
              : isSelected
                ? 'bg-amber-300/80'
                : isLastMove
                  ? isDark
                    ? 'bg-[#8db351]'
                    : 'bg-[#f6f669]'
                  : isDark
                    ? 'bg-[#4e8c5d]'
                    : 'bg-[#eeeed2]';

            return (
              <div
                key={square}
                onClick={() => handleSquareClick(square)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, square)}
                className={`aspect-square flex items-center justify-center cursor-pointer relative ${squareBg}`}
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
                {cell && (
                  <div
                    draggable={canDrag}
                    onDragStart={(e) => handleDragStart(e, square)}
                    className={`w-full h-full flex items-center justify-center ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
                  >
                    <ChessPiece color={cell.color} type={cell.type} />
                  </div>
                )}
                {isHint && (
                  <span className="absolute w-3.5 h-3.5 rounded-full bg-black/25 pointer-events-none" />
                )}
              </div>
            );
          });
        })}
      </div>

      {pendingPromo && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-20 rounded-sm">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-3 flex items-center gap-2 shadow-2xl">
            {PROMO_PIECES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => handleSelectPromo(type)}
                className="w-14 h-14 rounded-lg bg-gray-800 hover:bg-emerald-600/30 border border-gray-700 hover:border-emerald-500 flex items-center justify-center cursor-pointer"
              >
                <ChessPiece color={playerColor} type={type} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
