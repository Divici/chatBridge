'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BridgeClient } from '@chatbridge/bridge-types';
import { ChessBoard } from '@/components/chess-board';
import { GameInfo } from '@/components/game-info';
import {
  createInitialState,
  getLegalMovesForPiece,
  makeMoveFromPositions,
  toFEN,
  type GameState,
  type Position,
  type Color,
} from '@/lib/chess-engine';

export default function ChessPage() {
  const [gameState, setGameState] = useState<GameState>(() => createInitialState());
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalTargets, setLegalTargets] = useState<Position[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Position; to: Position } | null>(null);
  const [isInIframe, setIsInIframe] = useState(false);
  const bridgeRef = useRef<BridgeClient | null>(null);
  const gameStateRef = useRef<GameState>(gameState);

  // Keep ref in sync with state so the bridge state provider always has the latest
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Detect iframe and init bridge
  useEffect(() => {
    const inIframe = typeof window !== 'undefined' && window.parent !== window;
    setIsInIframe(inIframe);

    if (inIframe) {
      const client = new BridgeClient({
        pluginId: 'chess',
        onInit: () => {},
        onDestroy: () => {
          bridgeRef.current = null;
        },
      });

      // Register state provider — called when shell sends BRIDGE_GET_STATE
      client.onGetState(() => {
        const s = gameStateRef.current;
        const fen = toFEN(s);
        const summary = buildSummary(s);
        return {
          state: { fen, turn: s.turn, status: s.status, moveCount: s.moveHistory.length },
          summary,
        };
      });

      bridgeRef.current = client;

      return () => {
        client.destroy();
      };
    }
  }, []);

  // Notify shell of state updates
  const notifyShell = useCallback(
    (state: GameState) => {
      if (!bridgeRef.current) return;
      const fen = toFEN(state);
      const summary = buildSummary(state);
      bridgeRef.current.sendStateUpdate({ fen, turn: state.turn, status: state.status }, summary);

      if (
        state.status === 'checkmate' ||
        state.status === 'stalemate' ||
        state.status === 'draw'
      ) {
        bridgeRef.current.sendCompletion(
          { fen, winner: state.winner, status: state.status },
          summary
        );
      }
    },
    []
  );

  function buildSummary(state: GameState): string {
    const lastMoveStr = state.moveHistory.length > 0
      ? state.moveHistory[state.moveHistory.length - 1]
      : null;
    const moveNum = Math.ceil(state.moveHistory.length / 2);

    if (state.status === 'checkmate') {
      return `Checkmate after ${moveNum} moves. ${state.winner === 'w' ? 'White' : 'Black'} wins.`;
    }
    if (state.status === 'stalemate') {
      return `Stalemate after ${moveNum} moves. Game drawn.`;
    }
    if (state.status === 'draw') {
      return `Draw by 50-move rule after ${moveNum} moves.`;
    }
    if (lastMoveStr) {
      return `Move ${moveNum}: ${lastMoveStr}. ${state.turn === 'w' ? 'White' : 'Black'} to move.`;
    }
    return 'Game started.';
  }

  function handleNewGame() {
    const newState = createInitialState();
    setGameState(newState);
    setSelectedSquare(null);
    setLegalTargets([]);
    setLastMove(null);
    notifyShell(newState);
  }

  function handleSquareClick(pos: Position) {
    const piece = gameState.board[pos.row]?.[pos.col];

    // If a piece of the current player's color is clicked, select it
    if (piece && piece.color === gameState.turn) {
      setSelectedSquare(pos);
      setLegalTargets(getLegalMovesForPiece(gameState, pos));
      return;
    }

    // If a square is already selected and this is a legal target, attempt the move
    if (selectedSquare) {
      const isTarget = legalTargets.some(t => t.row === pos.row && t.col === pos.col);
      if (isTarget) {
        // Only pass promotion piece if a pawn is reaching the last rank
        const movingPiece = gameState.board[selectedSquare.row]?.[selectedSquare.col];
        const isPromotion = movingPiece?.type === 'p' && (pos.row === 0 || pos.row === 7);
        const result = makeMoveFromPositions(gameState, selectedSquare, pos, isPromotion ? 'q' : undefined);
        if (result.success) {
          setGameState(result.state);
          setLastMove({ from: selectedSquare, to: pos });
          notifyShell(result.state);
        }
      }
      setSelectedSquare(null);
      setLegalTargets([]);
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-neutral-900 p-4"
      style={{
        // Responsive square sizing: fit 8 squares + labels into viewport
        '--sq-size': 'min(calc((100vw - 4rem) / 8), calc((100vh - 14rem) / 8), 64px)',
        '--piece-size': 'calc(var(--sq-size) * 0.8)',
      } as React.CSSProperties}
    >
      {!isInIframe && (
        <div className="rounded bg-neutral-800 px-3 py-1.5 text-xs text-neutral-400">
          Standalone mode &mdash; normally this runs inside ChatBridge
        </div>
      )}

      <div className="flex flex-col items-center gap-4 lg:flex-row lg:items-start lg:gap-6">
        <ChessBoard
          board={gameState.board}
          selectedSquare={selectedSquare}
          legalTargets={legalTargets}
          lastMove={lastMove}
          onSquareClick={handleSquareClick}
        />

        <div className="w-full max-w-xs">
          <GameInfo state={gameState} onNewGame={handleNewGame} />
        </div>
      </div>
    </div>
  );
}
