import { BOARD_TILES, CHARACTER_COSTUMES, GATE_INDICES, PLAYER_COLORS, TOTAL_TILES } from '../shared/boardData.js';
import { pickMinigame } from '../shared/minigameQuestions.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_NAMES = ['PepeBot', 'LunaBot', 'KikoBot', 'NoraBot', 'TitoBot'];
const COOLDOWN_MS = 6000;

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
        costume: p.costume || 'hero',
        avatar: p.avatar,
        tileIndex: p.tileIndex,
        specialDice: p.specialDice || null,
        unlockedGates: p.unlockedGates || [],
        mood: p.mood || 'idle',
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
          }
        : null,
      winnerId: room.winnerId,
    };
  }

  broadcast(room) {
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

  addPlayer(code, { socketId, playerId, name, color, costume, avatar }) {
    const room = this.getRoom(code);
    if (!room) return { error: 'Sala no encontrada. Revisa el código.' };

    if (playerId) {
      const existing = room.players.find((p) => p.id === playerId);
      if (existing) {
        existing.socketId = socketId;
        existing.connected = true;
        if (avatar) existing.avatar = avatar;
        if (costume) existing.costume = costume;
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

    const validCostume = CHARACTER_COSTUMES.some((c) => c.id === costume) ? costume : 'hero';

    const player = {
      id: playerId || `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      socketId,
      name: cleanName,
      color: chosenColor,
      costume: validCostume,
      avatar: avatar || null,
      tileIndex: 0,
      specialDice: null,
      unlockedGates: [],
      mood: 'idle',
      isBot: false,
      connected: true,
    };

    room.players.push(player);
    this.broadcast(room);
    return { room, player };
  }

  addBot(code) {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'LOBBY' || room.players.length >= 8) return null;

    const usedColors = new Set(room.players.map((p) => p.color));
    const chosenColor =
      PLAYER_COLORS.find((c) => !usedColors.has(c.hex))?.hex ||
      PLAYER_COLORS[room.players.length % PLAYER_COLORS.length].hex;

    const botIndex = room.players.filter((p) => p.isBot).length;
    const costume = CHARACTER_COSTUMES[botIndex % CHARACTER_COSTUMES.length].id;

    const bot = {
      id: `bot_${Date.now().toString(36)}_${botIndex}`,
      socketId: null,
      name: BOT_NAMES[botIndex % BOT_NAMES.length],
      color: chosenColor,
      costume,
      avatar: null,
      tileIndex: 0,
      specialDice: null,
      unlockedGates: [],
      mood: 'idle',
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

  startGame(code) {
    const room = this.getRoom(code);
    if (!room || room.players.length < 1) return { error: 'Necesitas al menos 1 jugador.' };
    this.clearTimers(room);
    room.players.forEach((p) => {
      p.tileIndex = 0;
      p.specialDice = null;
      p.unlockedGates = [];
      p.mood = 'idle';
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
    this.beginTurn(room, false); // No cooldown on very first turn
    return { ok: true };
  }

  beginTurn(room, withCooldown = true) {
    this.clearTimers(room);
    this.resetMoods(room);
    room.diceRoll = null;
    room.moveTrace = null;
    room.tileEvent = null;
    room.minigame = null;

    if (withCooldown) {
      room.phase = 'TURN_COOLDOWN';
      room.cooldownEndsAt = Date.now() + COOLDOWN_MS;
      this.broadcast(room);
      this.schedule(room, () => this.activateTurnReady(room), COOLDOWN_MS);
    } else {
      this.activateTurnReady(room);
    }
  }

  skipCooldown(code) {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'TURN_COOLDOWN') return;
    this.activateTurnReady(room);
  }

  activateTurnReady(room) {
    this.clearTimers(room);
    room.phase = 'TURN_READY';
    room.cooldownEndsAt = null;
    this.broadcast(room);

    const active = room.players[room.currentPlayerIndex];
    if (active && active.isBot) {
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
        if (total >= 4) {
          active.unlockedGates = [...(active.unlockedGates || []), active.tileIndex];
          active.mood = 'dance';
          room.phase = 'TILE_EVENT';
          room.tileEvent = {
            type: 'gate_open',
            title: '⛩️ ¡PUERTA ABIERTA!',
            subtitle: `¡${active.name} sacó ${total} y desbloquea el paso!`,
            playerId: active.id,
            delta: 0,
          };
          this.broadcast(room);
          this.schedule(room, () => this.movePlayer(room, active, total), 1600);
        } else {
          active.mood = 'sad';
          room.phase = 'TILE_EVENT';
          room.tileEvent = {
            type: 'retreat',
            title: '⛩️ ¡PUERTA CERRADA!',
            subtitle: `${active.name} sacó ${total} (necesita 4+ para cruzar)`,
            playerId: active.id,
            delta: 0,
          };
          this.broadcast(room);
          this.schedule(room, () => this.nextTurn(room), 2000);
        }
        return;
      }

      this.movePlayer(room, active, total);
    }, 2250);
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
        room.phase = 'TILE_EVENT';
        room.tileEvent = {
          type: 'gate',
          title: '⛩️ ¡ALTO EN LA PUERTA DEL GLACIAR!',
          subtitle: `${player.name} debe sacar 4+ en su próximo turno para pasar`,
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
          title: '¡REBOTE EN EL CASTILLO!',
          subtitle: 'Hay que sacar el número EXACTO para entrar en la casilla 50',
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

  resolveLanding(room, player) {
    const tile = BOARD_TILES[player.tileIndex];
    if (!tile) {
      this.nextTurn(room);
      return;
    }

    if (tile.type === 'summit' || player.tileIndex === TOTAL_TILES - 1) {
      player.mood = 'dance';
      room.phase = 'VICTORY';
      room.winnerId = player.id;
      room.tileEvent = {
        type: 'summit',
        title: `¡${player.name} conquista el Castillo!`,
        subtitle: '¡Número exacto en la casilla 50!',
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
        title: `¡TRAMPA! ${backSteps} CASILLAS`,
        subtitle: `${player.name} resbala y retrocede ${Math.abs(backSteps)} casillas`,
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

        this.schedule(room, () => this.nextTurn(room), Math.max(900, steps.length * 410 + 420));
      }, 1650);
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
        title: '✨ ¡DADO DORADO!',
        subtitle: `${player.name} sacará 4, 5 o 6 seguro en su próximo turno`,
        playerId: player.id,
        delta: 0,
      };
      this.broadcast(room);
      this.schedule(room, () => this.nextTurn(room), 2050);
      return;
    }

    if (tile.type === 'double_dice') {
      player.specialDice = 'double';
      player.mood = 'dance';
      room.phase = 'TILE_EVENT';
      room.tileEvent = {
        type: 'double_dice',
        title: '🎲🎲 ¡DOBLE DADO!',
        subtitle: `${player.name} tirará 2 dados en su próximo turno`,
        playerId: player.id,
        delta: 0,
      };
      this.broadcast(room);
      this.schedule(room, () => this.nextTurn(room), 2050);
      return;
    }

    if (tile.type === 'chaos') {
      this.triggerChaosEvent(room, player);
      return;
    }

    if (tile.type === 'minigame') {
      this.startMinigame(room, player);
      return;
    }

    // Frequent minigame pacing: trigger a minigame every 1-2 turns (never more than 2 rolls without one!)
    room.turnsSinceMinigame = (room.turnsSinceMinigame || 0) + 1;
    if (room.turnsSinceMinigame >= 2) {
      this.startMinigame(room, player);
      return;
    }

    player.mood = 'dance';
    room.phase = 'TILE_EVENT';
    room.tileEvent = {
      type: 'normal',
      title: `Casilla ${player.tileIndex + 1}`,
      subtitle: `${player.name} celebra su avance`,
      playerId: player.id,
      delta: 0,
    };
    this.broadcast(room);
    this.schedule(room, () => this.nextTurn(room), 1250);
  }

  triggerChaosEvent(room, player) {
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
        this.schedule(room, () => this.nextTurn(room), 2300);
        return;
      }
    }

    if (others.length > 0 && roll < 0.65) {
      const target = others[Math.floor(Math.random() * others.length)];
      target.specialDice = 'cursed';
      target.mood = 'sad';
      player.mood = 'dance';
      room.phase = 'TILE_EVENT';
      room.tileEvent = {
        type: 'chaos',
        title: '🟣 ¡DADO MALDITO!',
        subtitle: `${target.name} solo podrá sacar 1, 2 o 3 en su próximo turno`,
        playerId: player.id,
        targetPlayerId: target.id,
        delta: 0,
      };
      this.broadcast(room);
      this.schedule(room, () => this.nextTurn(room), 2200);
      return;
    }

    player.specialDice = 'gold';
    player.mood = 'dance';
    room.phase = 'TILE_EVENT';
    room.tileEvent = {
      type: 'chaos',
      title: '✨ ¡CAOS: TIRADA DORADA!',
      subtitle: `¡${player.name} tira otra vez con Dado Dorado!`,
      playerId: player.id,
      delta: 0,
    };
    this.broadcast(room);
    this.schedule(room, () => this.beginTurn(room, false), 1950);
  }

  startMinigame(room, subjectPlayer) {
    this.clearTimers(room);
    const mgDef = pickMinigame(room.mode, room.usedQuestionIds, room.players.length, room.lastMinigameType);
    room.usedQuestionIds.push(mgDef.id);
    room.lastMinigameType = mgDef.type;
    room.turnsSinceMinigame = 0;

    const options =
      mgDef.type === 'most_likely'
        ? room.players.slice(0, 6).map((p) => p.name)
        : mgDef.options;

    const durationMs = mgDef.type === 'quick_quiz' ? 15000 : 20000;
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
      results: null,
      endsAt: Date.now() + durationMs,
    };
    this.broadcast(room);

    room.players
      .filter((p) => p.isBot)
      .forEach((bot) => {
        const delay = 1800 + Math.floor(Math.random() * 2500);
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

    if (mg.type === 'quick_quiz') {
      winningOption = mg.correctIndex ?? 0;
      for (const p of room.players) {
        if (mg.votes[p.id] === winningOption) {
          winners.push(p.id);
          let nextIdx = Math.min(TOTAL_TILES - 2, p.tileIndex + 2);
          const nextLockedGate = GATE_INDICES.find(
            (g) => g > p.tileIndex && g < nextIdx && !(p.unlockedGates || []).includes(g)
          );
          if (nextLockedGate !== undefined) nextIdx = nextLockedGate;
          p.tileIndex = nextIdx;
          p.mood = 'dance';
          rewards[p.id] = { tiles: 2 };
        }
      }
    } else if (mg.type === 'what_would' || mg.type === 'hot_take') {
      const subjectId = mg.subjectPlayerId;
      if (mg.votes[subjectId] === undefined) {
        mg.votes[subjectId] = Math.floor(Math.random() * mg.options.length);
      }
      winningOption = mg.votes[subjectId];

      for (const p of room.players) {
        if (p.id !== subjectId && mg.votes[p.id] === winningOption) {
          winners.push(p.id);
          let nextIdx = Math.min(TOTAL_TILES - 2, p.tileIndex + 2);
          const nextLockedGate = GATE_INDICES.find(
            (g) => g > p.tileIndex && g < nextIdx && !(p.unlockedGates || []).includes(g)
          );
          if (nextLockedGate !== undefined) nextIdx = nextLockedGate;
          p.tileIndex = nextIdx;
          p.mood = 'dance';
          rewards[p.id] = { tiles: 2 };
        }
      }

      const subjectPlayer = room.players.find((p) => p.id === subjectId);
      if (subjectPlayer && (winners.length > 0 || room.players.length === 1)) {
        subjectPlayer.specialDice = 'gold';
        subjectPlayer.mood = 'dance';
        rewards[subjectId] = { goldDice: true };
      }
    } else {
      // most_likely & would_you_rather: Majority wins +2 tiles!
      const maxVotes = Math.max(...counts);
      winningOption = counts.findIndex((c) => c === maxVotes);
      if (winningOption < 0) winningOption = 0;

      for (const p of room.players) {
        if (mg.votes[p.id] === winningOption) {
          winners.push(p.id);
          let nextIdx = Math.min(TOTAL_TILES - 2, p.tileIndex + 2);
          const nextLockedGate = GATE_INDICES.find(
            (g) => g > p.tileIndex && g < nextIdx && !(p.unlockedGates || []).includes(g)
          );
          if (nextLockedGate !== undefined) nextIdx = nextLockedGate;
          p.tileIndex = nextIdx;
          p.mood = 'dance';
          rewards[p.id] = { tiles: 2 };
        }
      }
    }

    mg.results = {
      winningOption,
      subjectChoice: winningOption,
      winners,
      counts,
      rewards,
    };

    room.phase = 'MINIGAME_REVEAL';
    this.broadcast(room);

    this.schedule(room, () => this.nextTurn(room), 6000);
  }

  continueFromReveal(code) {
    const room = this.getRoom(code);
    if (!room || room.phase !== 'MINIGAME_REVEAL') return;
    this.nextTurn(room);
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
