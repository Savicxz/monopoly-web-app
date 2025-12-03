export type GameStatus = 'waiting' | 'in_progress' | 'finished';
export type PropertyType = 'property' | 'tax' | 'chance' | 'community_chest' | 'go' | 'jail' | 'go_to_jail' | 'free_parking' | 'utility' | 'railroad' | 'start';
export type GameEventType = 'roll_dice' | 'buy_property' | 'pay_rent' | 'receive_money' | 'end_turn' | 'go_to_jail' | 'draw_card' | 'build_house' | 'mortgage' | 'unmortgage' | 'bankrupt' | 'start_game' | 'join_game' | 'leave_game';
export type CardDeck = 'chance' | 'community_chest';
export type CardEffectType = 'move_to_tile' | 'pay_bank' | 'receive_from_bank' | 'pay_players' | 'receive_from_players' | 'jail_free' | 'go_to_jail' | 'move_relative' | 'repair_houses' | 'other';
export type Uuid = string;
export type User = {
    id: Uuid;
    email: string;
    username: string;
    passwordHash?: string;
    createdAt: string;
    updatedAt: string;
};
export type Game = {
    id: Uuid;
    code: string;
    status: GameStatus;
    createdByUserId: Uuid;
    currentTurnPlayerId: Uuid | null;
    turnNumber: number;
    maxPlayers: number;
    createdAt: string;
    updatedAt: string;
};
export type PlayerInGame = {
    id: Uuid;
    userId: Uuid;
    username: string;
    orderIndex: number;
    money: number;
    position: number;
    isBankrupt: boolean;
    inJail: boolean;
    jailTurnsRemaining: number;
};
export type Property = {
    id: Uuid;
    boardIndex: number;
    name: string;
    colorGroup: string | null;
    basePrice: number | null;
    baseRent: number | null;
    rentWithHouses: number[];
    housePrice: number | null;
    type: PropertyType;
};
export type PropertyOwnership = {
    id: Uuid;
    propertyId: Uuid;
    playerInGameId: Uuid;
    houses: number;
    mortgaged: boolean;
};
export type GameEvent = {
    id: Uuid;
    type: GameEventType;
    payload: Record<string, unknown>;
    createdAt: string;
    playerInGameId: Uuid | null;
};
export type Card = {
    id: Uuid;
    deck: CardDeck;
    description: string;
    effectType: CardEffectType;
    effectPayload: Record<string, unknown>;
};
export type GameCardState = {
    id: Uuid;
    gameId: Uuid;
    cardId: Uuid;
    deck: CardDeck;
    orderIndex: number;
    used: boolean;
};
export type GameState = {
    game: {
        id: Uuid;
        code: string;
        status: GameStatus;
        currentTurnPlayerId: Uuid | null;
        turnNumber: number;
    };
    players: PlayerInGame[];
    properties: Property[];
    ownerships: PropertyOwnership[];
    lastEvent: GameEvent | null;
};
