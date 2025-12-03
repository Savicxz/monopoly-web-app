import { useEffect, useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  Button,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import io, { Socket } from 'socket.io-client';
import type { GameState } from '@hybridmonopoly/shared-types';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.100.167:4000';

export default function App() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [state, setState] = useState<GameState | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [username, setUsername] = useState('');
  const [input, setInput] = useState('');

  useEffect(() => {
    if (!username) return;
    setConnecting(true);
    const nextSocket = io(API_URL, { transports: ['websocket', 'polling'] });
    setSocket(nextSocket);
    nextSocket.emit('game:join', { gameId: 'demo-game', username });
    nextSocket.on('game:state', (payload: GameState) => {
      setState(payload);
      setConnecting(false);
    });
    nextSocket.on('connect_error', () => setConnecting(false));
    return () => {
      nextSocket.off('game:state');
      nextSocket.off('connect_error');
      nextSocket.disconnect();
    };
  }, [username]);

  const currentPlayer = useMemo(() => {
    if (!state?.game.currentTurnPlayerId) return null;
    return state.players.find((p) => p.id === state.game.currentTurnPlayerId) ?? null;
  }, [state]);

  const rollDice = (playerId: string) => {
    socket?.emit('game:roll_dice', { gameId: 'demo-game', playerId });
  };

  if (!username) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={[styles.card, { margin: 20 }]}>
          <Text style={styles.title}>Enter your name</Text>
          <Text style={styles.subtext}>Set a unique name to join the demo game.</Text>
          <TextInput
            style={styles.input}
            placeholder="Your name"
            placeholderTextColor="#94a3b8"
            value={input}
            onChangeText={setInput}
          />
          <View style={{ marginTop: 8 }}>
            <Button title="Join game" onPress={() => setUsername(input.trim())} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.kicker}>HybridMonopoly</Text>
        <Text style={styles.title}>Mobile lobby</Text>
        <Text style={styles.subtext}>
          Demo room is live over Socket.io. Tap a player to roll dice and watch positions update.
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Game</Text>
          <Text style={styles.subtle}>You: {username}</Text>
          <Text style={styles.value}>{state?.game.code ?? 'DEMO1'}</Text>
          <Text style={styles.subtle}>Status: {state?.game.status ?? 'connecting...'}</Text>
          <Text style={styles.subtle}>Turn: {state?.game.turnNumber ?? '--'}</Text>
          <Text style={styles.subtle}>Current: {currentPlayer?.username ?? '--'}</Text>
          <Text style={styles.badge}>
            {connecting ? 'Connecting' : state ? 'Live' : 'Offline'}
          </Text>
        </View>

        <View style={styles.list}>
          <Text style={styles.label}>Players</Text>
          {state?.players.map((player) => (
            <View key={player.id} style={styles.player}>
              <View style={styles.playerHeader}>
                <Text style={styles.playerName}>{player.username}</Text>
                {state?.game.currentTurnPlayerId === player.id && (
                  <Text style={styles.turn}>Turn</Text>
                )}
              </View>
              <Text style={styles.subtle}>Cash: ${player.money}</Text>
              <Text style={styles.subtle}>Position: {player.position}</Text>
              <View style={styles.actionRow}>
                <Button title="Roll dice" onPress={() => rollDice(player.id)} disabled={!socket} />
              </View>
            </View>
          ))}
          {!state && <Text style={styles.subtle}>Waiting for game state...</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    padding: 20,
    gap: 12,
  },
  kicker: {
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontSize: 12,
  },
  title: {
    color: '#e2e8f0',
    fontSize: 28,
    fontWeight: '700',
  },
  subtext: {
    color: '#cbd5e1',
    fontSize: 14,
  },
  card: {
    backgroundColor: '#111827',
    borderColor: '#1f2937',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  label: {
    color: '#94a3b8',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  value: {
    color: '#e2e8f0',
    fontSize: 22,
    fontWeight: '700',
  },
  subtle: {
    color: '#94a3b8',
    marginTop: 2,
  },
  badge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#0ea5e9',
    color: '#0b1224',
    fontWeight: '700',
  },
  input: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#0b1224',
    color: '#e2e8f0',
  },
  list: {
    backgroundColor: '#111827',
    borderColor: '#1f2937',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  player: {
    backgroundColor: '#0b1224',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  playerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playerName: {
    color: '#e2e8f0',
    fontSize: 16,
    fontWeight: '700',
  },
  turn: {
    backgroundColor: '#22c55e',
    color: '#052e16',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    fontWeight: '700',
  },
  actionRow: {
    marginTop: 8,
    alignItems: 'flex-start',
  },
});
