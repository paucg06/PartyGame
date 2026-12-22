import { BOARD_TILES, GATE_INDICES, PLAYER_COLORS, SHOP_ITEMS, TOTAL_TILES } from '../shared/boardData.js';
import { pickMinigame } from '../shared/minigameQuestions.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_PROFILES = [
  { name: 'Eustaquio', avatar: '/bots/eustaquio.jpg' },
  { name: 'Fulgencio', avatar: '/bots/fulgencio.jpg' },
  { name: 'Gertrudis', avatar: '/bots/gertrudis.jpg' },
  { name: 'Pancracio', avatar: '/bots/pancracio.jpg' },
  { name: 'Hermenegildo', avatar: '/bots/hermenegildo.jpg' },
  { name: 'Gumersinda', avatar: '/bots/gumersinda.jpg' },
  { name: 'Rigoberto', avatar: '/bots/rigoberto.jpg' },
];

function generateCode(existingCodes) {
  let code = '';
  do {
    code = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  } while (existingCodes.has(code));
  return code;
}

export class GameManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map();
  }

  createRoom(hostSocketId) {
    const code = generateCode(this.rooms);
    const room = {
      code,
      hostSocketId,
      phase: 'LOBBY',
      mode: 'mix',
      diceMode: 'classic',
      players: [],
      currentPlayerIndex: 0,
      turnNumber: 1,
      cooldownEndsAt: null,
      diceRoll: null,
      moveTrace: null,
      tileEvent: null,
      minigame: null,
      usedQuestionIds: [],
      lastMinigameType: null,
      turnsSinceMinigame: 0,
      winnerId: null,
      timers: new Set(),
    };
    this.rooms.set(code, room);
    return room;
  }

  getRoom(code) {
    if (!code) return null;
    return this.rooms.get(String(code).trim().toUpperCase()) || null;
  }

  schedule(room, fn, ms) {
    const id = setTimeout(() => {
      room.timers.delete(id);
      if (this.rooms.has(room.code)) fn();
    }, ms);
    room.timers.add(id);
    return id;
  }

  clearTimers(room) {
    for (const id of room.timers) clearTimeout(id);
    room.timers.clear();
  }

  serializeRoom(room) {
    return {
      code: room.code,
      phase: room.phase,
      mode: room.mode,
      diceMode: room.diceMode,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        avatar: p.avatar,
        tileIndex: p.tileIndex,
        points: p.points || 0,
        specialDice: p.specialDice || null,
        pendingEffectsCount: (p.pendingEffects || []).length,
        unlockedGates: p.unlockedGates || [],
        mood: p.mood || 'idle',
        expression: p.expression || null,
        isBot: p.isBot,
        connected: p.connected,
      })),
      currentPlayerIndex: room.currentPlayerIndex,
      turnNumber: room.turnNumber,
      cooldownEndsAt: room.cooldownEndsAt,
      diceRoll: room.diceRoll,
      moveTrace: room.moveTrace,
      tileEvent: room.tileEvent,
      minigame: room.minigame
        ? {
            id: room.minigame.id,
            type: room.minigame.type,
            category: room.minigame.category,
            subjectPlayerId: room.minigame.subjectPlayerId,
            prompt: room.minigame.prompt,
            options: room.minigame.options,
            votedPlayerIds: Object.keys(room.minigame.votes),
            votes: room.phase === 'MINIGAME_REVEAL' ? room.minigame.votes : undefined,
            results: room.minigame.results || null,
            endsAt: room.minigame.endsAt,
            revealEndsAt: room.minigame.revealEndsAt || null,
          }
        : null,
      winnerId: room.winnerId,
    };
  }

  broadcast(room) {
    if (!this.io) return;
    this.io.to(room.code).emit('room:state', this.serializeRoom(room));
    this.io.to(`peek_${room.code}`).emit('room:taken-colors', {
      code: room.code,
      takenColors: room.players.map((p) => p.color),
    });
  }

  resetMoods(room) {
    room.players.forEach((p) => {
      p.mood = 'idle';
    });
  }

  addPlayer(code, { socketId, playerId, name, color, avatar }) {
    const room = this.getRoom(code);
    if (!room) return { error: 'Sala no encontrada. Revisa el código.' };

    if (playerId) {
      const existing = room.players.find((p) => p.id === playerId);
      if (existing) {
        existing.socketId = socketId;
        existing.connected = true;
        if (avatar) existing.avatar = avatar;
        this.broadcast(room);
        return { room, player: existing };
      }
    }

    if (room.phase !== 'LOBBY') return { error: 'La partida ya ha empezado.' };
    if (room.players.length >= 8) return { error: 'La sala está llena (máximo 8 jugadores).' };

    const cleanName = String(name || 'Jugador').trim().slice(0, 16) || 'Jugador';
    const usedColors = new Set(room.players.map((p) => p.color));
    if (color && usedColors.has(color)) {
      return { error: 'Ese color ya está cogido por otro jugador. Elige otro color.' };
    }
    const chosenColor =
      color ||
      PLAYER_COLORS.find((c) => !usedColors.has(c.hex))?.hex ||
      PLAYER_COLORS[room.players.length % PLAYER_COLORS.length].hex;

    const player = {
      id: playerId || `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      socketId,
      name: cleanName,
      color: chosenColor,
      avatar: avatar || null,
      tileIndex: 0,
      points: 0,
      specialDice: null,
      pendingEffects: [],
      unlockedGates: [],
      mood: 'idle',
      expression: null,
      isBot: false,
      connected: true,
    };

    room.players.push(player);
    this.broadcast(room);
    return { room, player };
  }

  addBot(code) {
    const room = this.getRoom(code);
    const currentBots = room ? room.players.filter((p) => p.isBot).length : 0;
    if (!room || room.phase !== 'LOBBY' || room.players.length >= 8 || currentBots >= 7) return null;

    // Pick a RANDOM unused color so bots get varied colors every match!
    const usedColors = new Set(room.players.map((p) => p.color));
    const freeColors = PLAYER_COLORS.filter((c) => !usedColors.has(c.hex));
    const chosenColor =
      freeColors.length > 0
        ? freeColors[Math.floor(Math.random() * freeColors.length)].hex
        : PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)].hex;

    // Pick a RANDOM unused weird-named LinkedIn bot profile!
    const usedNames = new Set(room.players.map((p) => p.name));
    const freeProfiles = BOT_PROFILES.filter((bp) => !usedNames.has(bp.name));
    const profile =
      freeProfiles.length > 0
        ? freeProfiles[Math.floor(Math.random() * freeProfiles.length)]
        : BOT_PROFILES[currentBots % BOT_PROFILES.length];

    const bot = {
      id: `bot_${Date.now().toString(36)}_${currentBots}`,
      socketId: null,
      name: profile.name,
      color: chosenColor,
      avatar: profile.avatar,
      tileIndex: 0,
      points: 0,
      specialDice: null,
      pendingEffects: [],
      unlockedGates: [],
      mood: 'idle',
      expression: null,
      isBot: true,
      connected: true,
    };

    room.players.push(bot);
    this.broadcast(room);
    return bot;
  }

  removePlayer(code, playerId) {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'LOBBY') return;
    room.players = room.players.filter((p) => p.id !== playerId);
    this.broadcast(room);
  }

  setMode(code, mode) {
    const room = this.getRoom(code);
    if (room && ['normal', 'mix', 'spicy'].includes(mode)) {
      room.mode = mode;
      this.broadcast(room);
    }
  }

  setDiceMode(code, diceMode) {
    const room = this.getRoom(code);
    if (room && ['classic', 'double'].includes(diceMode)) {
      room.diceMode = diceMode;
      this.broadcast(room);
    }
  }

  triggerExpression(code, playerId, emoji) {
    const room = this.getRoom(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    const map = { '🔥': 'fire', '😂': 'laugh', '😱': 'cry', '👏': 'clap', '😳': 'blush' };
    const exprType = map[emoji] || 'clap';
    player.expression = { type: exprType, id: Date.now() };
    this.broadcast(room);

    this.schedule(room, () => {
      if (player.expression && Date.now() - player.expression.id >= 2900) {
        player.expression = null;
        this.broadcast(room);
      }
    }, 3100);
  }

  buyItem(code, buyerId, itemId, targetPlayerId) {
    const room = this.getRoom(code);
    if (!room || room.phase === 'LOBBY' || room.phase === 'VICTORY') {
      return { error: 'La tienda solo está disponible durante la partida.' };
    }
    const buyer = room.players.find((p) => p.id === buyerId);
    const item = SHOP_ITEMS.find((it) => it.id === itemId);
    if (!buyer || !item) return { error: 'Objeto no válido.' };
    if ((buyer.points || 0) < item.cost) return { error: 'No tienes puntos suficientes.' };

    if (item.target === 'self') {
      buyer.points -= item.cost;
      buyer.specialDice = item.id === 'buy_gold_dice' ? 'gold' : 'double';
      this.broadcast(room);
      return { ok: true, message: `Has comprado ${item.name}` };
    }

    const target = room.players.find((p) => p.id === targetPlayerId && p.id !== buyer.id);
    if (!target) return { error: 'Elige a otro jugador objetivo.' };

    target.pendingEffects = target.pendingEffects || [];
    if (target.pendingEffects.length >= 1) {
      return { error: `${target.name} ya tiene un sabotaje pendiente este turno.` };
    }

    buyer.points -= item.cost;
    target.pendingEffects.push({
      id: item.id,
      name: item.name,
      fromName: buyer.name,
      delta: item.delta || 0,
    });
    this.broadcast(room);
    return { ok: true, message: `¡${item.name} enviado a ${target.name}! Se aplicará antes de su turno.` };
  }

  startGame(code) {
    const room = this.getRoom(code);
    if (!room || room.players.length < 1) return { error: 'Necesitas al menos 1 jugador.' };
    this.clearTimers(room);
    room.players.forEach((p) => {
      p.tileIndex = 0;
      p.points = 0;
      p.specialDice = null;
      p.pendingEffects = [];
      p.unlockedGates = [];
      p.mood = 'idle';
      p.expression = null;
    });
    room.currentPlayerIndex = 0;
    room.turnNumber = 1;
    room.diceRoll = null;
    room.moveTrace = null;
    room.tileEvent = null;
    room.minigame = null;
    room.winnerId = null;
    room.usedQuestionIds = [];
    room.lastMinigameType = null;
    room.turnsSinceMinigame = 0;
    this.beginTurn(room, false);
    return { ok: true };
  }

  beginTurn(room) {
    this.clearTimers(room);
    this.resetMoods(room);
    room.diceRoll = null;
    room.moveTrace = null;
    room.tileEvent = null;
    room.minigame = null;
    this.activateTurnReady(room);
  }

  skipCooldown(code) {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'TURN_COOLDOWN') return;
    this.activateTurnReady(room);
  }

  activateTurnReady(room) {
    this.clearTimers(room);
    room.cooldownEndsAt = null;

    const active = room.players[room.currentPlayerIndex];
    if (!active) return;

    // Apply any queued Shop Sabotage debuffs BEFORE the player rolls!
    if (active.pendingEffects && active.pendingEffects.length > 0) {
      const fx = active.pendingEffects.shift();
      active.mood = 'sad';
      room.phase = 'TILE_EVENT';
      room.tileEvent = {
        type: 'retreat',
        title: `¡SABOTAJE DE ${fx.fromName.toUpperCase()}!`,
        subtitle: `A ${active.name} le han aplicado "${fx.name}" antes de tirar`,
        playerId: active.id,
        delta: fx.delta || 0,
      };
      if (fx.id === 'curse_dice') {
        active.specialDice = 'cursed';
      }
      this.broadcast(room);

      if (fx.delta && fx.delta < 0) {
        this.schedule(room, () => {
          const newIndex = Math.max(0, active.tileIndex + fx.delta);
          const steps = [];
          for (let i = active.tileIndex - 1; i >= newIndex; i--) steps.push(i);
          room.phase = 'MOVING';
          room.moveTrace = {
            playerId: active.id,
            from: active.tileIndex,
            to: newIndex,
            steps,
            isReverse: true,
          };
          active.tileIndex = newIndex;
          this.broadcast(room);
          this.schedule(
            room,
            () => this.resolveLanding(room, active, { fromSabotage: true, chainDepth: 1 }),
            Math.max(850, steps.length * 380 + 380)
          );
        }, 2100);
        return;
      }

      this.schedule(room, () => this.activateTurnReady(room), 2200);
      return;
    }

    room.phase = 'TURN_READY';
    room.tileEvent = null;
    this.broadcast(room);

    if (active.isBot) {
      // If a bot is at a >6 gate (like 10+) and has enough points, smartly buy Double Dice!
      const isAtHighGate =
        GATE_INDICES.includes(active.tileIndex) &&
        !(active.unlockedGates || []).includes(active.tileIndex) &&
        (BOARD_TILES[active.tileIndex]?.value || 0) > 6;
      if (isAtHighGate && active.specialDice !== 'double' && (active.points || 0) >= 130) {
        this.buyItem(room.code, active.id, 'buy_double_dice');
      }
      this.schedule(room, () => {
        this.rollDice(room.code, active.id, true);
      }, 1250);
    }
  }

  rollDice(code, requesterPlayerId, isHostOrBot = false) {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'TURN_READY') return;

    const active = room.players[room.currentPlayerIndex];
    if (!active) return;
    if (!isHostOrBot && active.id !== requesterPlayerId) return;

    this.clearTimers(room);

    let diceType = 'normal';
    if (active.specialDice === 'gold') diceType = 'gold';
    else if (active.specialDice === 'cursed') diceType = 'cursed';
    else if (active.specialDice === 'double' || room.diceMode === 'double') diceType = 'double';
    active.specialDice = null;

    let values = [];
    if (diceType === 'gold') values = [4 + Math.floor(Math.random() * 3)];
    else if (diceType === 'cursed') values = [1 + Math.floor(Math.random() * 3)];
    else if (diceType === 'double') values = [Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1];
    else values = [Math.floor(Math.random() * 6) + 1];

    const total = values.reduce((a, b) => a + b, 0);

    room.phase = 'DICE_ROLLING';
    room.diceRoll = {
      diceType,
      values,
      value: total,
      total,
      rolledBy: active.id,
      rollId: Date.now(),
    };
    this.broadcast(room);

    this.schedule(room, () => {
      const isAtLockedGate =
        GATE_INDICES.includes(active.tileIndex) && !(active.unlockedGates || []).includes(active.tileIndex);

      if (isAtLockedGate) {
        const req = BOARD_TILES[active.tileIndex]?.value || 4;
        if (total >= req) {
          active.unlockedGates = [...(active.unlockedGates || []), active.tileIndex];
          active.mood = 'dance';
          room.phase = 'TILE_EVENT';
          room.tileEvent = {
            type: 'gate_open',
            title: `¡PUENTE DESBLOQUEADO (${req}+)!`,
            subtitle: `¡${active.name} sacó ${total}! Tira otra vez para avanzar por el puente`,
            playerId: active.id,
            delta: 0,
          };
          this.broadcast(room);
          // Re-roll immediately so player does NOT skip the tiles right after the bridge!
          this.schedule(room, () => this.activateTurnReady(room), 1900);
        } else {
          active.mood = 'sad';
          if (req > 6) {
            active.points = (active.points || 0) + 40;
          }
          room.phase = 'TILE_EVENT';
          room.tileEvent = {
            type: 'retreat',
            title: req > 6 ? `¡MURO CERRADO (${req}+)!` : `¡PUENTE CERRADO!`,
            subtitle:
              req > 6
                ? `${active.name} sacó ${total} (necesita ${req}+ con Doble Dado 2x de la Tienda · +40 pts)`
                : `${active.name} sacó ${total} (necesita ${req}+ para cruzar)`,
            playerId: active.id,
            delta: 0,
          };
          this.broadcast(room);
          this.schedule(room, () => this.nextTurn(room), 2200);
        }
        return;
      }

      this.movePlayer(room, active, total);
    }, 2350);
  }

  movePlayer(room, player, delta) {
    const from = player.tileIndex;
    const summitIdx = TOTAL_TILES - 1;
    const steps = [];
    let stoppedAtGate = false;
    let bouncedOffSummit = false;
    const unlocked = player.unlockedGates || [];

    if (delta > 0) {
      let cur = from;
      let dir = 1;
      for (let s = 0; s < delta; s++) {
        cur += dir;
        if (cur > summitIdx) {
          dir = -1;
          cur = summitIdx - 1;
          bouncedOffSummit = true;
        }
        steps.push(cur);
        if (GATE_INDICES.includes(cur) && !unlocked.includes(cur)) {
          stoppedAtGate = true;
          break;
        }
      }
    } else if (delta < 0) {
      const target = Math.max(0, from + delta);
      for (let i = from - 1; i >= target; i--) steps.push(i);
    }

    const finalTile = steps.length > 0 ? steps[steps.length - 1] : from;

    room.phase = 'MOVING';
    room.moveTrace = {
      playerId: player.id,
      from,
      to: finalTile,
      steps,
      bouncedOffSummit,
      isReverse: delta < 0,
    };
    player.tileIndex = finalTile;
    this.broadcast(room);

    const hopDuration = Math.max(950, steps.length * 420 + 480);
    this.schedule(room, () => {
      if (stoppedAtGate) {
        const req = BOARD_TILES[player.tileIndex]?.value || 4;
        room.phase = 'TILE_EVENT';
        room.tileEvent = {
          type: 'gate',
          title: req > 6 ? `¡ALTO EN EL MURO (${req}+)!` : `¡ALTO EN EL PUENTE (${req}+)!`,
          subtitle:
            req > 6
              ? `${player.name} necesitará sacar ${req}+ usando Doble Dado (2x) de la Tienda`
              : `${player.name} deberá sacar ${req}+ en su próximo turno para cruzar`,
          playerId: player.id,
          delta: 0,
        };
        this.broadcast(room);
        this.schedule(room, () => this.nextTurn(room), 2200);
        return;
      }

      if (bouncedOffSummit) {
        player.mood = 'sad';
        room.phase = 'TILE_EVENT';
        room.tileEvent = {
          type: 'retreat',
          title: '¡REBOTE EN LA CUMBRE!',
          subtitle: 'Hay que sacar el número EXACTO para entrar en la casilla 40',
          playerId: player.id,
          delta: 0,
        };
        this.broadcast(room);
        this.schedule(room, () => this.resolveLanding(room, player), 1700);
        return;
      }

      this.resolveLanding(room, player);
    }, hopDuration);
  }

  resolveLanding(room, player, opts = {}) {
    const { fromSabotage = false, chainDepth = 0 } = opts;
    const finishAction = () => (fromSabotage ? this.activateTurnReady(room) : this.nextTurn(room));
    const tile = BOARD_TILES[player.tileIndex];
    if (!tile) {
      finishAction();
      return;
    }

    if (tile.type === 'summit' || player.tileIndex === TOTAL_TILES - 1) {
      player.mood = 'dance';
      room.phase = 'VICTORY';
      room.winnerId = player.id;
      room.tileEvent = {
        type: 'summit',
        title: `¡${player.name} conquista la Cumbre!`,
        subtitle: '¡Victoria con número exacto en la casilla 40!',
        playerId: player.id,
        delta: 0,
      };
      this.broadcast(room);
      return;
    }

    if (tile.type === 'retreat') {
      const backSteps = tile.value || -2;
      const newIndex = Math.max(0, player.tileIndex + backSteps);
      player.mood = 'sad';
      room.phase = 'TILE_EVENT';
      room.tileEvent = {
        type: 'retreat',
        title: Math.abs(backSteps) >= 5 ? `¡CAÍDA SALVAJE ${backSteps}!` : `¡TRAMPA! ${backSteps} CASILLAS`,
        subtitle: `${player.name} cae y retrocede ${Math.abs(backSteps)} casillas`,
        playerId: player.id,
        delta: backSteps,
      };
      this.broadcast(room);

      this.schedule(room, () => {
        const steps = [];
        for (let i = player.tileIndex - 1; i >= newIndex; i--) steps.push(i);
        room.phase = 'MOVING';
        room.moveTrace = {
          playerId: player.id,
          from: player.tileIndex,
          to: newIndex,
          steps,
          isReverse: true,
        };
        player.tileIndex = newIndex;
        this.broadcast(room);

        this.schedule(
          room,
          () => {
            if (chainDepth < 2 && newIndex > 0) {
              this.resolveLanding(room, player, { fromSabotage, chainDepth: chainDepth + 1 });
            } else {
              finishAction();
            }
          },
          Math.max(900, steps.length * 360 + 420)
        );
      }, 1750);
      return;
    }

    if (tile.type === 'boost') {
      const fwdSteps = tile.value || 2;
      player.mood = 'dance';
      room.phase = 'TILE_EVENT';
      room.tileEvent = {
        type: 'boost',
        title: `¡ATAJO! +${fwdSteps} CASILLAS`,
        subtitle: `¡${player.name} baila y sube +${fwdSteps} casillas!`,
        playerId: player.id,
        delta: fwdSteps,
      };
      this.broadcast(room);
      this.schedule(room, () => this.movePlayer(room, player, fwdSteps), 1700);
      return;
    }

    if (tile.type === 'gold_dice') {
      player.specialDice = 'gold';
      player.mood = 'dance';
      room.phase = 'TILE_EVENT';
      room.tileEvent = {
        type: 'gold_dice',
        title: '¡DADO DORADO!',
        subtitle: `${player.name} sacará 4, 5 o 6 seguro en su próximo turno`,
        playerId: player.id,
        delta: 0,
      };
      this.broadcast(room);
      this.schedule(room, finishAction, 2050);
      return;
    }

    if (tile.type === 'double_dice') {
      player.specialDice = 'double';
      player.mood = 'dance';
      room.phase = 'TILE_EVENT';
      room.tileEvent = {
        type: 'double_dice',
        title: '¡DOBLE DADO!',
        subtitle: `${player.name} tirará 2 dados en su próximo turno`,
        playerId: player.id,
        delta: 0,
      };
      this.broadcast(room);
      this.schedule(room, finishAction, 2050);
      return;
    }

    if (tile.type === 'chaos') {
      this.triggerChaosEvent(room, player, fromSabotage);
      return;
    }

    if (tile.type === 'minigame') {
      if (fromSabotage) {
        // Avoid infinite sabotage -> minigame point-printing loops; traps/boosts/chaos still trigger!
        finishAction();
        return;
      }
      this.startMinigame(room, player, tile.minigameType || null);
      return;
    }

    if (fromSabotage) {
      finishAction();
      return;
    }

    // Even on the few normal tiles, trigger a minigame if 2 turns passed without one
    room.turnsSinceMinigame = (room.turnsSinceMinigame || 0) + 1;
    if (room.turnsSinceMinigame >= 2) {
      this.startMinigame(room, player, null);
      return;
    }

    player.mood = 'dance';
    room.phase = 'TILE_EVENT';
    room.tileEvent = {
      type: 'normal',
      title: `Casilla ${player.tileIndex + 1}`,
      subtitle: `${player.name} asegura su posición`,
      playerId: player.id,
      delta: 0,
    };
    this.broadcast(room);
    this.schedule(room, () => this.nextTurn(room), 1250);
  }

  triggerChaosEvent(room, player, fromSabotage = false) {
    const finishAction = () => (fromSabotage ? this.activateTurnReady(room) : this.nextTurn(room));
    const others = room.players.filter((p) => p.id !== player.id);
    const roll = Math.random();

    if (others.length > 0 && roll < 0.35) {
      const leader = [...others].sort((a, b) => b.tileIndex - a.tileIndex)[0];
      if (leader.tileIndex > player.tileIndex) {
        const oldPlayerTile = player.tileIndex;
        player.tileIndex = leader.tileIndex;
        leader.tileIndex = oldPlayerTile;
        player.mood = 'dance';
        leader.mood = 'sad';
        room.phase = 'TILE_EVENT';
        room.tileEvent = {
          type: 'chaos',
          title: '¡CAOS: INTERCAMBIO!',
          subtitle: `${player.name} cambia de sitio con ${leader.name}`,
          playerId: player.id,
          targetPlayerId: leader.id,
          delta: 0,
        };
        this.broadcast(room);
        this.schedule(room, finishAction, 2300);
        return;
      }
    }

    if (others.length > 0 && roll < 0.68) {
      const target = others[Math.floor(Math.random() * others.length)];
      target.specialDice = 'cursed';
      target.mood = 'sad';
      player.mood = 'dance';
      room.phase = 'TILE_EVENT';
      room.tileEvent = {
        type: 'chaos',
        title: '¡DADO MALDITO!',
        subtitle: `${target.name} solo podrá sacar 1, 2 o 3 en su próximo turno`,
        playerId: player.id,
        targetPlayerId: target.id,
        delta: 0,
      };
      this.broadcast(room);
      this.schedule(room, finishAction, 2200);
      return;
    }

    player.points = (player.points || 0) + 60;
    player.mood = 'dance';
    room.phase = 'TILE_EVENT';
    room.tileEvent = {
      type: 'chaos',
      title: '¡LLUVIA DE PUNTOS +60!',
      subtitle: `${player.name} gana +60 pts para gastar en la Tienda de Puteo`,
      playerId: player.id,
      delta: 0,
    };
    this.broadcast(room);
    this.schedule(room, finishAction, 2000);
  }

  calcSpeedPoints(voteTime, startedAt, durationMs) {
    if (!voteTime || !startedAt || !durationMs) return 40;
    const elapsed = Math.max(0, voteTime - startedAt);
    const ratioLeft = Math.max(0, Math.min(1, 1 - elapsed / durationMs));
    return Math.round(40 + ratioLeft * 25); // 40 to 65 pts (protagonist x1.5 = 60 to 98 pts!)
  }

  startMinigame(room, subjectPlayer, preferredType = null) {
    this.clearTimers(room);
    const mgDef = pickMinigame(room.mode, room.usedQuestionIds, room.players.length, room.lastMinigameType, preferredType);
    room.usedQuestionIds.push(mgDef.id);
    room.lastMinigameType = mgDef.type;
    room.turnsSinceMinigame = 0;

    const options = mgDef.options;
    const durationMs = 25000;
    const now = Date.now();
    room.phase = 'MINIGAME_VOTE';
    room.tileEvent = null;
    room.minigame = {
      id: mgDef.id,
      type: mgDef.type,
      category: mgDef.category,
      subjectPlayerId: subjectPlayer.id,
      prompt: mgDef.prompt.replaceAll('{player}', subjectPlayer.name),
      options,
      correctIndex: mgDef.correctIndex,
      votes: {},
      voteTimes: {},
      results: null,
      startedAt: now,
      durationMs,
      endsAt: now + durationMs,
    };
    this.broadcast(room);

    room.players
      .filter((p) => p.isBot)
      .forEach((bot) => {
        const delay = 1800 + Math.floor(Math.random() * 2800);
        this.schedule(room, () => {
          const choice = Math.floor(Math.random() * options.length);
          this.submitVote(room.code, bot.id, choice);
        }, delay);
      });

    this.schedule(room, () => this.finishMinigame(room), durationMs);
  }

  submitVote(code, playerId, optionIndex) {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'MINIGAME_VOTE' || !room.minigame) return;
    if (optionIndex < 0 || optionIndex >= room.minigame.options.length) return;

    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    if (room.minigame.votes[playerId] === undefined) {
      room.minigame.voteTimes[playerId] = Date.now();
    }
    room.minigame.votes[playerId] = optionIndex;
    this.broadcast(room);

    const activePlayers = room.players.filter((p) => p.connected || p.isBot);
    const allVoted = activePlayers.every((p) => room.minigame.votes[p.id] !== undefined);
    if (allVoted) {
      this.clearTimers(room);
      this.schedule(room, () => this.finishMinigame(room), 550);
    }
  }

  finishMinigame(room) {
    if (!room.minigame || room.phase !== 'MINIGAME_VOTE') return;
    this.clearTimers(room);

    const mg = room.minigame;
    const counts = new Array(mg.options.length).fill(0);
    for (const p of room.players) {
      const v = mg.votes[p.id];
      if (v !== undefined && counts[v] !== undefined) counts[v] += 1;
    }

    const rewards = {};
    const winners = [];
    let winningOption = 0;
    let summaryNote = '';

    if (mg.type === 'trivia') {
      winningOption = mg.correctIndex ?? 0;
      for (const p of room.players) {
        if (mg.votes[p.id] === winningOption) {
          const pts = this.calcSpeedPoints(mg.voteTimes?.[p.id], mg.startedAt, mg.durationMs);
          winners.push(p.id);
          p.points = (p.points || 0) + pts;
          p.mood = 'dance';
          rewards[p.id] = { points: pts };
        }
      }
      summaryNote =
        winners.length > 0
          ? '¡Aciertos premiados según velocidad para gastar en la Tienda!'
          : 'Nadie acertó esta vez.';
    } else if (mg.type === 'what_would' || mg.type === 'spicy') {
      // DIXIT-STYLE + SPEED BONUS SCORING!
      const subjectId = mg.subjectPlayerId;
      const subjectPlayer = room.players.find((p) => p.id === subjectId);
      if (mg.votes[subjectId] === undefined) {
        mg.votes[subjectId] = Math.floor(Math.random() * mg.options.length);
        mg.voteTimes[subjectId] = Date.now();
      }
      winningOption = mg.votes[subjectId];

      const otherPlayers = room.players.filter((p) => p.id !== subjectId);
      for (const p of otherPlayers) {
        if (mg.votes[p.id] === winningOption) {
          winners.push(p.id);
        }
      }

      if (otherPlayers.length === 0) {
        if (subjectPlayer) {
          const pts = Math.round(this.calcSpeedPoints(mg.voteTimes?.[subjectId], mg.startedAt, mg.durationMs) * 1.5);
          subjectPlayer.points = (subjectPlayer.points || 0) + pts;
          subjectPlayer.mood = 'dance';
          rewards[subjectId] = { points: pts };
        }
        summaryNote = `${subjectPlayer?.name} gana puntos x1.5 (protagonista).`;
      } else if (winners.length === 0) {
        summaryNote = `¡Nadie acertó lo que eligió ${subjectPlayer?.name}! 0 puntos.`;
      } else if (winners.length === otherPlayers.length && otherPlayers.length > 1) {
        for (const wid of winners) {
          const wp = room.players.find((p) => p.id === wid);
          if (wp) {
            const pts = this.calcSpeedPoints(mg.voteTimes?.[wid], mg.startedAt, mg.durationMs);
            wp.points = (wp.points || 0) + pts;
            wp.mood = 'dance';
            rewards[wid] = { points: pts };
          }
        }
        summaryNote = `¡Todos acertaron! Demasiado obvio: acertantes ganan por velocidad y ${subjectPlayer?.name} 0 pts.`;
      } else {
        let totalGuesserPts = 0;
        for (const wid of winners) {
          const wp = room.players.find((p) => p.id === wid);
          if (wp) {
            const pts = this.calcSpeedPoints(mg.voteTimes?.[wid], mg.startedAt, mg.durationMs);
            totalGuesserPts += pts;
            wp.points = (wp.points || 0) + pts;
            wp.mood = 'dance';
            rewards[wid] = { points: pts };
          }
        }
        if (subjectPlayer) {
          const avgGuesser = totalGuesserPts / Math.max(1, winners.length);
          const protagPts = Math.round(avgGuesser * 1.5);
          subjectPlayer.points = (subjectPlayer.points || 0) + protagPts;
          subjectPlayer.mood = 'dance';
          rewards[subjectId] = { points: protagPts };
          summaryNote = `¡Jugada perfecta! Acertantes ganan por velocidad y ${subjectPlayer.name} se lleva +${protagPts} pts (x1.5).`;
        }
      }
    } else {
      // MAJORITY ("¿Qué elegiría la mayoría?") — TIE = 0 POINTS FOR EVERYONE!
      const maxVotes = Math.max(...counts, 0);
      const topIndices =
        maxVotes > 0
          ? counts.map((c, idx) => (c === maxVotes ? idx : -1)).filter((idx) => idx !== -1)
          : [];

      if (topIndices.length !== 1) {
        winningOption = -1;
        summaryNote = '¡Empate en la votación de grupo! Nadie se lleva puntos.';
      } else {
        winningOption = topIndices[0];
        for (const p of room.players) {
          if (mg.votes[p.id] === winningOption) {
            const pts = this.calcSpeedPoints(mg.voteTimes?.[p.id], mg.startedAt, mg.durationMs);
            winners.push(p.id);
            p.points = (p.points || 0) + pts;
            p.mood = 'dance';
            rewards[p.id] = { points: pts };
          }
        }
        summaryNote = '¡Quienes coincidieron con la mayoría ganan puntos según su rapidez!';
      }
    }

    mg.results = {
      winningOption,
      subjectChoice: winningOption,
      winners,
      counts,
      rewards,
      summaryNote,
    };

    mg.revealEndsAt = Date.now() + 8000;
    room.phase = 'MINIGAME_REVEAL';
    this.broadcast(room);

    this.schedule(room, () => this.afterMinigameReveal(room), 8000);
  }

  afterMinigameReveal(room) {
    if (room.returnToTurnReadyAfterMinigame) {
      room.returnToTurnReadyAfterMinigame = false;
      this.activateTurnReady(room);
    } else {
      this.nextTurn(room);
    }
  }

  continueFromReveal(code) {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'MINIGAME_REVEAL') return;
    this.afterMinigameReveal(room);
  }

  nextTurn(room) {
    this.clearTimers(room);
    if (room.players.length === 0) return;
    room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.players.length;
    if (room.currentPlayerIndex === 0) room.turnNumber += 1;
    this.beginTurn(room, true);
  }

  handleDisconnect(socketId) {
    for (const room of this.rooms.values()) {
      const player = room.players.find((p) => p.socketId === socketId);
      if (player) {
        player.connected = false;
        this.broadcast(room);
      }
    }
  }
}
