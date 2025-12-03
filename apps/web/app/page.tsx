'use client';

import type { CSSProperties } from 'react';
import { useEffect, useMemo, useState } from 'react';
import io, { Socket } from 'socket.io-client';
import type { GameState } from '@hybridmonopoly/shared-types';

const DEFAULT_API_URL =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:4000`
    : 'http://192.168.100.167:4000';
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL;
const GAME_ID = 'demo-game';

export default function Home() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [state, setState] = useState<GameState | null>(null);
  const [connecting, setConnecting] = useState(true);
  const [username, setUsername] = useState('');
  const [input, setInput] = useState('');

  useEffect(() => {
    if (!username) {
      setConnecting(false);
      return;
    }
    const nextSocket = io(API_URL, { transports: ['websocket', 'polling'] });
    setSocket(nextSocket);
    nextSocket.emit('game:join', { gameId: GAME_ID, username });
    nextSocket.on('game:state', (payload: GameState) => {
      setState(payload);
      setConnecting(false);
    });
    nextSocket.on('connect_error', () => setConnecting(false));
    return () => {
      nextSocket.disconnect();
    };
  }, [username]);

  const currentPlayer = useMemo(() => {
    if (!state || !state.game.currentTurnPlayerId) return null;
    return state.players.find((p) => p.id === state.game.currentTurnPlayerId) ?? null;
  }, [state]);

  const rollDice = (playerId: string) => {
    socket?.emit('game:roll_dice', { gameId: GAME_ID, playerId });
  };

  if (!username) {
    return (
      <main style={styles.page}>
        <div style={styles.header}>
          <div>
            <p style={styles.kicker}>HybridMonopoly</p>
            <h1 style={styles.title}>Realtime board play</h1>
            <p style={styles.subtext}>
              Enter a name to join the demo room. Live updates via Socket.io on top of NestJS.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '24px' }}>
          <form
            style={{
              width: '320px',
              borderRadius: '16px',
              background: '#0b1224',
              border: '1px solid #1e293b',
              boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
              padding: '20px',
              color: '#e2e8f0',
            }}
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = input.trim();
              if (!trimmed) return;
              setUsername(trimmed);
            }}
          >
            <h2 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 700 }}>Enter your name</h2>
            <p style={{ margin: '0 0 12px', color: '#94a3b8', fontSize: '14px' }}>
              This name will be shown to other players.
            </p>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Your name"
              style={{
                width: '100%',
                borderRadius: '10px',
                border: '1px solid #1f2937',
                background: '#0f172a',
                color: '#e2e8f0',
                padding: '10px',
                fontSize: '14px',
                outline: 'none',
                marginBottom: '12px',
              }}
            />
            <button
              type="submit"
              style={{
                width: '100%',
                borderRadius: '10px',
                background: '#0ea5e9',
                color: '#0b1224',
                fontWeight: 700,
                padding: '10px',
                border: '1px solid #38bdf8',
                cursor: 'pointer',
              }}
            >
              Join game
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.kicker}>HybridMonopoly</p>
          <h1 style={styles.title}>Realtime board play</h1>
          <p style={styles.subtext}>
            Join the demo room and watch turns update via Socket.io. Server runs on NestJS, shared
            state is powered by a pure TypeScript game engine.
          </p>
        </div>
        <div style={styles.tags}>
          <span style={styles.tag}>Next.js</span>
          <span style={styles.tag}>React Query-ready</span>
          <span style={styles.tag}>Socket.io</span>
        </div>
      </header>

      <section style={styles.panel}>
        <div style={styles.panelHeader}>
          <div>
            <p style={styles.label}>Game</p>
            <h2 style={styles.panelTitle}>{state?.game.code ?? 'DEMO1'}</h2>
            <p style={styles.subtle}>Status: {state?.game.status ?? 'connecting...'}</p>
          </div>
          <div style={styles.status}>
            {connecting && <span style={styles.pill}>Connecting...</span>}
            {!connecting && state && <span style={styles.pill}>Live</span>}
            {!connecting && !state && <span style={styles.pillDanger}>Offline</span>}
          </div>
        </div>

        <div style={styles.bodyGrid}>
          <div>
            <p style={styles.label}>Players</p>
            <div style={styles.cardList}>
              {state?.players.map((player) => (
                <div key={player.id} style={styles.card}>
                  <div style={styles.cardHeader}>
                    <span style={styles.playerName}>{player.username}</span>
                    {state?.game.currentTurnPlayerId === player.id && (
                      <span style={styles.turnPill}>Current turn</span>
                    )}
                  </div>
                  <p style={styles.stat}>Cash: ${player.money}</p>
                  <p style={styles.stat}>Position: {player.position}</p>
                  <div style={styles.actions}>
                    <button
                      style={styles.button}
                      onClick={() => rollDice(player.id)}
                      disabled={!socket}
                    >
                      Roll dice
                    </button>
                  </div>
                </div>
              ))}
              {!state && (
                <div style={styles.card}>
                  <p style={styles.subtle}>Waiting for state...</p>
                </div>
              )}
            </div>
          </div>

          <div>
            <p style={styles.label}>Last Event</p>
            <div style={styles.eventBox}>
              {state?.lastEvent ? (
                <>
                  <p style={styles.eventType}>{state.lastEvent.type}</p>
                  <pre style={styles.eventPayload}>
                    {JSON.stringify(state.lastEvent.payload, null, 2)}
                  </pre>
                </>
              ) : (
                <p style={styles.subtle}>No events yet.</p>
              )}
            </div>
            <div style={styles.summary}>
              <p style={styles.label}>Turn</p>
              <p style={styles.summaryValue}>{state?.game.turnNumber ?? '—'}</p>
              <p style={styles.label}>Current player</p>
              <p style={styles.summaryValue}>{currentPlayer?.username ?? '—'}</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
    padding: '40px 56px',
    maxWidth: '1200px',
    margin: '0 auto',
    background: '#0a1628',
    minHeight: '100vh',
    color: '#e2e8f0',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '16px',
  },
  kicker: {
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    fontSize: '12px',
    color: '#94a3b8',
    margin: 0,
  },
  title: {
    fontSize: '36px',
    margin: '8px 0',
    color: '#f8fafc',
  },
  subtext: {
    margin: 0,
    maxWidth: '640px',
    color: '#cbd5e1',
  },
  tags: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  tag: {
    padding: '6px 10px',
    borderRadius: '999px',
    background: '#0f172a',
    border: '1px solid #1e293b',
    color: '#cbd5e1',
    fontSize: '12px',
  },
  panel: {
    background: '#0b1224',
    border: '1px solid #1e293b',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
  },
  panelHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
  },
  label: {
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    fontSize: '11px',
    color: '#94a3b8',
    margin: 0,
  },
  panelTitle: {
    margin: '4px 0 0',
    fontSize: '24px',
    color: '#e2e8f0',
  },
  subtle: {
    margin: '4px 0',
    color: '#94a3b8',
  },
  status: {
    display: 'flex',
    gap: '8px',
  },
  pill: {
    padding: '6px 10px',
    borderRadius: '999px',
    background: '#0ea5e9',
    color: '#0b1224',
    fontWeight: 700,
    fontSize: '12px',
  },
  pillDanger: {
    padding: '6px 10px',
    borderRadius: '999px',
    background: '#ef4444',
    color: '#0b1224',
    fontWeight: 700,
    fontSize: '12px',
  },
  bodyGrid: {
    display: 'grid',
    gridTemplateColumns: '1.1fr 0.9fr',
    gap: '16px',
  },
  cardList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: '12px',
  },
  card: {
    background: '#111827',
    border: '1px solid #1f2937',
    borderRadius: '12px',
    padding: '12px',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  playerName: {
    fontWeight: 700,
    color: '#f8fafc',
  },
  stat: {
    margin: '4px 0',
    color: '#cbd5e1',
  },
  actions: {
    marginTop: '8px',
    display: 'flex',
    gap: '8px',
  },
  button: {
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid #38bdf8',
    background: '#0ea5e9',
    color: '#0b1224',
    fontWeight: 700,
    cursor: 'pointer',
  },
  eventBox: {
    background: '#111827',
    border: '1px solid #1f2937',
    borderRadius: '12px',
    padding: '12px',
    minHeight: '120px',
  },
  eventType: {
    margin: '0 0 8px',
    fontWeight: 700,
    color: '#e2e8f0',
  },
  eventPayload: {
    margin: 0,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    background: 'transparent',
    color: '#cbd5e1',
    fontSize: '12px',
  },
  summary: {
    marginTop: '12px',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '4px',
    background: '#111827',
    border: '1px solid #1f2937',
    borderRadius: '12px',
    padding: '12px',
  },
  summaryValue: {
    margin: 0,
    fontWeight: 700,
    fontSize: '18px',
    color: '#f8fafc',
  },
  turnPill: {
    padding: '4px 8px',
    borderRadius: '999px',
    background: '#22c55e',
    color: '#052e16',
    fontWeight: 700,
    fontSize: '11px',
  },
};
