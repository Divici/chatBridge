'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BridgeClient } from '@chatbridge/bridge-types';
import { ChessBoard } from '@/components/chess-board';
import { GameInfo } from '@/components/game-info';
import {
  fromFEN,
  getLegalMovesForPiece,
  toFEN,
  type GameState,
  type Position,
} from '@/lib/chess-engine';

// Use the chess API as source of truth so the AI and iframe share the same game
const API_BASE = typeof window !== 'undefined' ? window.location.origin : '';

export default function ChessPage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [gameId, setGameId] = useState<string | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalTargets, setLegalTargets] = useState<Position[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Position; to: Position } | null>(null);
  const [isInIframe, setIsInIframe] = useState(false);
  const [loading, setLoading] = useState(false);
  const bridgeRef = useRef<BridgeClient | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch board state from API and update local state
  const syncFromApi = useCallback(async (gId?: string) => {
    const id = gId ?? gameId;
    if (!id) return;
    try {
      const res = await fetch(`${API_BASE}/api/board`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: id }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.fen) {
        const state = fromFEN(data.fen);
        // Restore move history and status from API response
        state.moveHistory = data.moveHistory ?? state.moveHistory;
        state.status = data.status ?? state.status;
        state.winner = data.winner ?? state.winner;
        setGameState(state);
      }
    } catch {
      // ignore fetch errors
    }
  }, [gameId]);

  // Poll for board state changes (for when the AI makes a move via the API)
  useEffect(() => {
    if (!gameId) return;
    pollingRef.current = setInterval(() => {
      syncFromApi();
    }, 2000);
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [gameId, syncFromApi]);

  // Detect iframe and init bridge
  useEffect(() => {
    const inIframe = typeof window !== 'undefined' && window.parent !== window;
    setIsInIframe(inIframe);

    if (inIframe) {
      const client = new BridgeClient({
        pluginId: 'chess',
        onInit: () => {
          // Game will be started by the AI calling chess_start_game
        },
        onDestroy: () => {
          bridgeRef.current = null;
        },
      });
      bridgeRef.current = client;
      return () => { client.destroy(); };
    }
  }, []);

  // Notify shell of state updates
  const notifyShell = useCallback((state: GameState) => {
    if (!bridgeRef.current) return;
    const fen = toFEN(state);
    const summary = buildSummary(state);
    bridgeRef.current.sendStateUpdate({ fen, turn: state.turn, status: state.status }, summary);

    if (state.status === 'checkmate' || state.status === 'stalemate' || state.status === 'draw') {
      bridgeRef.current.sendCompletion({ fen, winner: state.winner, status: state.status }, summary);
    }
  }, []);

  function buildSummary(state: GameState): string {
    const lastMoveStr = state.moveHistory.length > 0
      ? state.moveHistory[state.moveHistory.length - 1]
      : null;
    const moveNum = Math.ceil(state.moveHistory.length / 2);

    if (state.status === 'checkmate') return `Checkmate after ${moveNum} moves. ${state.winner === 'w' ? 'White' : 'Black'} wins.`;
    if (state.status === 'stalemate') return `Stalemate after ${moveNum} moves. Game drawn.`;
    if (state.status === 'draw') return `Draw by 50-move rule after ${moveNum} moves.`;
    if (lastMoveStr) return `Move ${moveNum}: ${lastMoveStr}. ${state.turn === 'w' ? 'White' : 'Black'} to move.`;
    return 'Game started.';
  }

  async function handleNewGame() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      setGameId(data.gameId);
      setSelectedSquare(null);
      setLegalTargets([]);
      setLastMove(null);
      await syncFromApi(data.gameId);
      if (gameState) notifyShell(gameState);
    } finally {
      setLoading(false);
    }
  }

  // On mount, check if there's an existing game (the AI may have already started one)
  useEffect(() => {
    async function checkExistingGame() {
      try {
        const res = await fetch(`${API_BASE}/api/board`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.gameId && data.fen) {
            setGameId(data.gameId);
            const state = fromFEN(data.fen);
            state.moveHistory = data.moveHistory ?? state.moveHistory;
            state.status = data.status ?? state.status;
            state.winner = data.winner ?? state.winner;
            setGameState(state);
          }
        }
      } catch {
        // No existing game
      }
    }
    checkExistingGame();
  }, []);

  function handleSquareClick(pos: Position) {
    if (!gameState || !gameId) return;
    const piece = gameState.board[pos.row]?.[pos.col];

    // If a piece of the current player's color is clicked, select it
    if (piece && piece.color === gameState.turn) {
      setSelectedSquare(pos);
      setLegalTargets(getLegalMovesForPiece(gameState, pos));
      return;
    }

    // If a square is already selected and this is a legal target, make the move via API
    if (selectedSquare) {
      const isTarget = legalTargets.some(t => t.row === pos.row && t.col === pos.col);
      if (isTarget) {
        // Build algebraic notation for the move
        const files = 'abcdefgh';
        const fromStr = files[selectedSquare.col] + String(8 - selectedSquare.row);
        const toStr = files[pos.col] + String(8 - pos.row);
        const movingPiece = gameState.board[selectedSquare.row]?.[selectedSquare.col];
        const isPromotion = movingPiece?.type === 'p' && (pos.row === 0 || pos.row === 7);
        const moveStr = fromStr + toStr + (isPromotion ? '=Q' : '');

        // Call the API so the game manager stays in sync
        fetch(`${API_BASE}/api/move`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameId, move: moveStr }),
        })
          .then(res => res.json())
          .then(data => {
            if (data.success && data.fen) {
              const newState = fromFEN(data.fen);
              newState.moveHistory = data.moveHistory ?? newState.moveHistory;
              newState.status = data.status ?? newState.status;
              newState.winner = data.winner ?? newState.winner;
              setGameState(newState);
              setLastMove({ from: selectedSquare, to: pos });
              notifyShell(newState);
            }
          })
          .catch(() => {});
      }
      setSelectedSquare(null);
      setLegalTargets([]);
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-neutral-900 p-4"
      style={{
        '--sq-size': 'min(calc((100vw - 4rem) / 8), calc((100vh - 14rem) / 8), 64px)',
        '--piece-size': 'calc(var(--sq-size) * 0.8)',
      } as React.CSSProperties}
    >
      {!isInIframe && (
        <div className="rounded bg-neutral-800 px-3 py-1.5 text-xs text-neutral-400">
          Standalone mode &mdash; normally this runs inside ChatBridge
        </div>
      )}

      {!gameState ? (
        <div className="flex flex-col items-center gap-4">
          <p className="text-neutral-400">No active game</p>
          <button
            onClick={handleNewGame}
            disabled={loading}
            className="rounded bg-amber-600 px-4 py-2 text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {loading ? 'Starting...' : 'New Game'}
          </button>
        </div>
      ) : (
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
      )}
    </div>
  );
}
