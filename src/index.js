// kard SDK · sovereign single-file library · MIT · AI-Native Solutions
// Extracted from kard/index.html · 50462 bytes of source logic
// Public-safe: no primes/glyphs/dyad references

'use strict';
// ═════════════════════════════════════════════════════════════
// CARD DATA · loaded from decks/starter.json
// ═════════════════════════════════════════════════════════════
const CARDS = {};
const FACTIONS = [];
const ABILITIES = {};
async function loadCards() {
  try {
    const r = await fetch('./decks/starter.json');
    const j = await r.json();
    j.cards.forEach(c => CARDS[c.id] = c);
    j.factions.forEach(f => FACTIONS.push(f));
    Object.assign(ABILITIES, j.abilities);
  } catch (e) {
    // file:// fallback · inline a small set so the page still demos
    console.warn('falling back to inline deck (fetch blocked · run via http server or upload to Pages)');
    const inline = window.__INLINE_FALLBACK__ || [];
    inline.forEach(c => CARDS[c.id] = c);
  }
}
// ═════════════════════════════════════════════════════════════
// VIEWS
// ═════════════════════════════════════════════════════════════
function goView(name) {
  if (name === 'deck') renderDeckBuilder();
  if (name === 'history') renderHistory();
}
// ═════════════════════════════════════════════════════════════
// STATE · local storage backed
// ═════════════════════════════════════════════════════════════
const LS = 'kard.v1.';
function save(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (_) {} }
function load(k, fb) { try { const r = localStorage.getItem(LS + k); return r ? JSON.parse(r) : fb; } catch (_) { return fb; } }
let DECK = load('deck', []);
let HISTORY = load('history', []);
// ═════════════════════════════════════════════════════════════
// HOME · faction grid
// ═════════════════════════════════════════════════════════════
function renderFactions() {
  const html = FACTIONS.map(f => `
    <div class="fc-card">
      <div class="ic">${f.icon}</div>
      <h4>${f.name}</h4>
      <div class="sub">${f.tagline}</div>
      <div class="pr">prime ${f.prime}</div>
    </div>
  `).join('');
}
// ═════════════════════════════════════════════════════════════
// CARD RENDERING
// ═════════════════════════════════════════════════════════════
function cardEl(c, opts) {
  opts = opts || {};
  const div = document.createElement('div');
  div.className = 'card' + (c.type === 'spell' ? ' spell' : '');
  div.dataset.id = c.id;
  div.dataset.fc = c.faction;
  if (opts.classes) div.classList.add(opts.classes);
  const abChips = (c.abilities || []).filter(a => a !== 'spell').map(a => `<span title="${ABILITIES[a] || ''}">${a}</span>`).join('');
  div.innerHTML = `
    <div class="top">
      <div class="cost">${c.cost}</div>
      <div style="text-align:right">
        <div class="nm">${c.name}</div>
        <div class="fc">${c.faction}</div>
      </div>
    </div>
    <div class="tx">${c.text}</div>
    <div class="ab">${abChips}</div>
    ${c.type === 'creature' ? `<div class="stats"><span class="atk">⚔ ${c.attack}</span><span class="hp">♥ ${c.health}</span></div>` : ''}
  `;
  return div;
}
// ═════════════════════════════════════════════════════════════
// DECK BUILDER
// ═════════════════════════════════════════════════════════════
let collectionFilter = 'ALL';
function renderDeckBuilder() {
  filt.innerHTML = ['ALL', ...FACTIONS.map(f => f.id)].map(k => `
    <button class="nav-btn ${k === collectionFilter ? 'active' : ''}" onclick="setCollFilter('${k}')">${k === 'ALL' ? 'all' : k}</button>
  `).join('');
  grid.innerHTML = '';
  Object.values(CARDS)
    .filter(c => collectionFilter === 'ALL' || c.faction === collectionFilter)
    .sort((a,b) => a.cost - b.cost || a.name.localeCompare(b.name))
    .forEach(c => {
      const el = cardEl(c);
      el.addEventListener('click', () => addToDeck(c.id));
      grid.appendChild(el);
    });
  renderDeckList();
}
function setCollFilter(f) { collectionFilter = f; renderDeckBuilder(); }
function addToDeck(id) {
  if (DECK.length >= 30) { return toast('deck is full (30)'); }
  const count = DECK.filter(x => x === id).length;
  if (count >= 2) { return toast('max 2 of any card'); }
  DECK.push(id);
  save('deck', DECK);
  renderDeckList();
}
function removeFromDeck(idx) {
  DECK.splice(idx, 1);
  save('deck', DECK);
  renderDeckList();
}
function clearDeck() { DECK = []; save('deck', DECK); renderDeckList(); }
function randomDeck() {
  const all = Object.keys(CARDS);
  DECK = [];
  while (DECK.length < 30) {
    const id = all[Math.floor(Math.random() * all.length)];
    if (DECK.filter(x => x === id).length < 2) DECK.push(id);
  }
  save('deck', DECK);
  renderDeckList();
}
function renderDeckList() {
  const counts = {};
  DECK.forEach(id => counts[id] = (counts[id] || 0) + 1);
  const items = Object.entries(counts).map(([id, n]) => {
    const c = CARDS[id];
    return `<div class="deck-row">
      <span><span style="color:var(--gold)">${c.cost}</span> ${n}× ${c.name}</span>
      <span class="x" onclick="removeFromDeckById('${id}')">✕</span>
    </div>`;
  }).join('');
  list.innerHTML = items || '<div class="dim" style="text-align:center;padding:20px;font-size:12px">click cards to add</div>';
}
function removeFromDeckById(id) {
  const idx = DECK.indexOf(id);
  if (idx >= 0) removeFromDeck(idx);
}
// ═════════════════════════════════════════════════════════════
// CARD ENGINE · the swappable interface (see src/pro-slot.md)
// ═════════════════════════════════════════════════════════════
const cardEngine = {
  // L1 · CARD GENERATION (default: returns starter pool · pro-slot: LLM-driven)
  async generatePack(theme, count = 5) {
    const pool = Object.values(CARDS);
    return Array.from({length: count}, () => pool[Math.floor(Math.random() * pool.length)]);
  },
  // L2 · ABILITY RESOLUTION (default: hardcoded switch · pro-slot: LLM rules-judge)
  resolveAbility(card, ctx) {
    // ctx = { state, target, source, action }
    if (card.type === 'spell') return resolveSpell(card, ctx);
    // creatures resolve their keyword abilities passively in the combat fn
    return { ok: true };
  },
  // L3 · OPPONENT MOVE (default: greedy heuristic · pro-slot: game-theory engine)
  opponentMove(state) {
    return aiPlanMoves(state);
  },
};
// ═════════════════════════════════════════════════════════════
// MATCH ENGINE
// ═════════════════════════════════════════════════════════════
let M = null; // active match state
function newMatchState() {
  return {
    turn: 1,
    activePlayer: 'me',
    me:    { hp: 30, mana: 1, maxMana: 1, deck: shuffle([...DECK]), hand: [], board: [] },
    enemy: { hp: 30, mana: 1, maxMana: 1, deck: shuffle(enemyDeck()), hand: [], board: [] },
    log: [],
    chain: [],
    prevHash: '0'.repeat(64),
    startedAt: new Date().toISOString(),
  };
}
function enemyDeck() {
  // build a balanced 30 from a wide pool
  const all = Object.keys(CARDS);
  const deck = [];
  while (deck.length < 30) {
    const id = all[Math.floor(Math.random() * all.length)];
    if (deck.filter(x => x === id).length < 2) deck.push(id);
  }
  return deck;
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function startMatch() {
  if (DECK.length < 20) return toast('deck must have at least 20 cards · use random 30 if stuck');
  M = newMatchState();
  // opening hand · 3 for me, 4 for enemy (slight first-player penalty for me)
  for (let i = 0; i < 3; i++) drawCard(M.me);
  for (let i = 0; i < 4; i++) drawCard(M.enemy);
  logLine('match begins. you have 3 cards, opponent has 4 (going second is hard).');
  goView('match');
  renderMatch();
}
function quickStart() {
  if (DECK.length < 20) randomDeck();
  startMatch();
}
function drawCard(p) {
  if (p.deck.length === 0) {
    // fatigue damage (Hearthstone-style)
    const fatigue = (p.fatigue || 0) + 1;
    p.fatigue = fatigue;
    p.hp -= fatigue;
    logLine((p === M.me ? 'you take' : 'opponent takes') + ' ' + fatigue + ' fatigue damage (deck empty).', p === M.me ? 'you' : 'ai');
    return;
  }
  if (p.hand.length >= 10) {
    p.deck.shift(); // burn
    logLine((p === M.me ? 'you' : 'opponent') + ' burned a card (hand full).');
    return;
  }
  p.hand.push(p.deck.shift());
}
function canPlay(p, cardId) {
  const c = CARDS[cardId];
  if (!c) return false;
  if (c.cost > p.mana) return false;
  if (c.type === 'creature' && p.board.length >= 7) return false;
  return true;
}
function playCard(p, idx, targetId) {
  const cardId = p.hand[idx];
  const c = CARDS[cardId];
  if (!canPlay(p, cardId)) return false;
  p.hand.splice(idx, 1);
  p.mana -= c.cost;
  logLine((p === M.me ? 'you play' : 'opponent plays') + ' ' + c.name + ' (κ' + c.cost + ').', p === M.me ? 'you' : 'ai');
  if (c.type === 'creature') {
    const minion = {
      cardId: c.id,
      attack: c.attack,
      health: c.health,
      maxHealth: c.health,
      abilities: [...(c.abilities || [])],
      canAttack: c.abilities && (c.abilities.includes('charge') || c.abilities.includes('rush')),
      attackedCreaturesOnly: c.abilities && c.abilities.includes('rush') && !c.abilities.includes('charge'),
      uid: Math.random().toString(36).slice(2),
    };
    p.board.push(minion);
  } else {
    cardEngine.resolveAbility(c, { state: M, owner: p, target: targetId });
  }
  hashMove(p === M.me ? 'me' : 'enemy', 'play', { card: c.id, target: targetId || null });
  return true;
}
function resolveSpell(c, ctx) {
  const owner = ctx.owner;
  const enemy = owner === M.me ? M.enemy : M.me;
  const id = c.id;
  // by-id handlers (deterministic v1.0 · LLM rules-judge slots in here later)
  switch (id) {
    case 'm03': // High Court Judgment · 4 dmg to a creature
      damageMinion(findMinionByUid(ctx.target), 4); break;
    case 'm05': // Writ of Habeas · return friendly creature to hand
      returnMinion(owner, ctx.target); break;
    case 'm07': // Section 172 Strike · 3 dmg to all enemy creatures
      enemy.board.forEach(m => damageMinion(m, 3)); cleanBoard(); break;
    case 'l02': // Whisper Network · draw 2
      drawCard(owner); drawCard(owner); break;
    case 'l04': // Article 8 · silence
      silenceMinion(findMinionByUid(ctx.target)); break;
    case 'c02': // Caution Notice · 2 dmg
      genericDamage(ctx.target, 2); break;
    case 'c04': // Search Warrant · destroy creature ≤3 HP
      { const m = findMinionByUid(ctx.target); if (m && m.health <= 3) { m.health = 0; cleanBoard(); } } break;
    case 'c06': // Cease and Desist · silence + 2 dmg
      { const m = findMinionByUid(ctx.target); if (m) { silenceMinion(m); damageMinion(m, 2); cleanBoard(); } } break;
    case 'c08': // Royal Decree · 4 dmg all enemies
      enemy.board.forEach(m => damageMinion(m, 4)); enemy.hp -= 4; cleanBoard(); break;
    case 'e02': // Doctrine of Estoppel · return creature to owner's hand
      returnAnyMinion(ctx.target); break;
    case 'e04': // Equal Shares · both draw 1
      drawCard(owner); drawCard(enemy); break;
    case 'e06': // Specific Performance · heal friendly to full
      { const m = findMinionByUid(ctx.target); if (m && owner.board.includes(m)) m.health = m.maxHealth; } break;
    case 'h02': // Section 11 · heal hero 4
      owner.hp = Math.min(30, owner.hp + 4); break;
    case 'h04': // Tenancy Defended · heal 5
      { const m = findMinionByUid(ctx.target); if (m) m.health = Math.min(m.maxHealth, m.health + 5); } break;
    case 'h07': // Right to Return · return all friendly creatures
      while (owner.board.length > 0) returnMinionByIdx(owner, 0); break;
    case 'g02': // Trade Treaty · +2 mana this turn
      owner.mana += 2; updateManaPips(); break;
    case 'g04': // Open Market · draw 3
      drawCard(owner); drawCard(owner); drawCard(owner); break;
    case 'g07': // Audit Trail · draw 4 discard 1
      drawCard(owner); drawCard(owner); drawCard(owner); drawCard(owner);
      if (owner.hand.length) owner.hand.pop(); break;
    case 'a02': // Schrems Clause · banish to deck
      { const m = findMinionByUid(ctx.target); if (m) banishToDeck(m); } break;
    case 'a04': // Letter of Marque · take control until eot (simplified: damage 2 + silence)
      { const m = findMinionByUid(ctx.target); if (m && m.attack <= 3) { silenceMinion(m); damageMinion(m, 2); cleanBoard(); } } break;
    case 'a06': // Adequacy Decision · move (no-op in v1.0 visually)
      break;
    default:
      // unknown spell · default fallback (the LLM rules-judge slots in here in v2)
      logLine('unknown spell · resolves as no-op (LLM rules-judge can replace this branch).');
  }
}
function findMinionByUid(uid) {
  if (!uid) return null;
  return [...M.me.board, ...M.enemy.board].find(m => m.uid === uid);
}
function damageMinion(m, dmg) {
  if (!m) return;
  if (m.abilities && m.abilities.includes('shield')) {
    m.abilities = m.abilities.filter(a => a !== 'shield');
    logLine('shield absorbs damage.');
    return;
  }
  m.health -= dmg;
}
function genericDamage(targetId, dmg) {
  if (targetId === 'enemy_hero') { M.enemy.hp -= dmg; return; }
  if (targetId === 'my_hero')    { M.me.hp -= dmg; return; }
  damageMinion(findMinionByUid(targetId), dmg); cleanBoard();
}
function silenceMinion(m) { if (m) m.abilities = []; }
function returnMinion(player, uid) {
  if (!uid) return;
  const i = player.board.findIndex(m => m.uid === uid);
  if (i >= 0) returnMinionByIdx(player, i);
}
function returnMinionByIdx(player, idx) {
  const m = player.board[idx];
  if (!m) return;
  if (player.hand.length < 10) player.hand.push(m.cardId);
  player.board.splice(idx, 1);
}
function returnAnyMinion(uid) {
  if (findMinionByUid(uid)) {
    if (M.me.board.some(m => m.uid === uid)) returnMinion(M.me, uid);
    else returnMinion(M.enemy, uid);
  }
}
function banishToDeck(m) {
  if (!m) return;
  const owner = M.me.board.includes(m) ? M.me : M.enemy;
  owner.deck.push(m.cardId);
  owner.deck = shuffle(owner.deck);
  owner.board = owner.board.filter(x => x.uid !== m.uid);
}
function cleanBoard() {
  M.me.board    = M.me.board.filter(m => m.health > 0);
  M.enemy.board = M.enemy.board.filter(m => m.health > 0);
}
// ═════════════════════════════════════════════════════════════
// COMBAT
// ═════════════════════════════════════════════════════════════
let selectedAttacker = null;
function selectAttacker(uid) {
  if (M.activePlayer !== 'me') return;
  const m = M.me.board.find(x => x.uid === uid);
  if (!m || !m.canAttack) return;
  selectedAttacker = uid;
  renderMatch();
}
function attackTarget(targetUid) {
  if (!selectedAttacker) return;
  const attacker = M.me.board.find(m => m.uid === selectedAttacker);
  if (!attacker) return;
  // attack hero?
  if (targetUid === 'enemy_hero') {
    const tauntPresent = M.enemy.board.some(m => m.abilities && m.abilities.includes('taunt'));
    if (tauntPresent) { toast('must attack taunt creature first'); return; }
    M.enemy.hp -= attacker.attack;
    if (attacker.abilities && attacker.abilities.includes('lifesteal')) M.me.hp = Math.min(30, M.me.hp + attacker.attack);
    logLine('your ' + cardName(attacker.cardId) + ' hits hero for ' + attacker.attack + '.', 'you');
    attacker.canAttack = false;
    hashMove('me', 'attack', { src: attacker.cardId, dst: 'enemy_hero' });
    selectedAttacker = null;
    afterAction();
    return;
  }
  // attack minion
  const target = M.enemy.board.find(m => m.uid === targetUid);
  if (!target) return;
  if (attacker.attackedCreaturesOnly && targetUid === 'enemy_hero') return; // rush can't hit hero
  // taunt check
  const tauntPresent = M.enemy.board.some(m => m.abilities && m.abilities.includes('taunt'));
  if (tauntPresent && !(target.abilities && target.abilities.includes('taunt'))) {
    toast('must attack taunt creature first'); return;
  }
  damageMinion(target, attacker.attack);
  damageMinion(attacker, target.attack);
  if (attacker.abilities && attacker.abilities.includes('lifesteal')) M.me.hp = Math.min(30, M.me.hp + attacker.attack);
  logLine('your ' + cardName(attacker.cardId) + ' clashes with ' + cardName(target.cardId) + '.', 'you');
  attacker.canAttack = false;
  hashMove('me', 'attack', { src: attacker.cardId, dst: target.cardId });
  cleanBoard();
  selectedAttacker = null;
  afterAction();
}
function cardName(id) { return CARDS[id] ? CARDS[id].name : id; }
// ═════════════════════════════════════════════════════════════
// AI · greedy + simple value scoring (pro-slot replaces this)
// ═════════════════════════════════════════════════════════════
function aiPlanMoves(state) {
  const e = state.enemy;
  const moves = [];
  // 1. play best affordable card
  let kept = true;
  while (kept) {
    kept = false;
    // sort hand by cost desc to spend mana
    const order = e.hand.map((id, i) => ({ id, i, cost: CARDS[id].cost })).sort((a, b) => b.cost - a.cost);
    for (const { id, i } of order) {
      if (canPlay(e, id)) {
        const c = CARDS[id];
        let target = null;
        if (c.type === 'spell') {
          // spells targeting need a target; pick best
          if (['m03','c02','c04','c06','a02','a04'].includes(id)) {
            const t = state.me.board.sort((a,b)=> b.attack - a.attack)[0] || null;
            target = t ? t.uid : 'my_hero';
          } else if (id === 'l04') {
            target = (state.me.board.find(m => m.abilities && m.abilities.length))?.uid || null;
          } else if (id === 'h04' || id === 'e06') {
            const t = e.board.sort((a,b)=> (a.maxHealth - a.health) - (b.maxHealth - b.health))[0];
            target = t ? t.uid : null;
          }
        }
        moves.push({ kind: 'play', idx: i, target });
        kept = true;
        break;
      }
    }
    // simulate "playing" so we update mana for next iteration
    if (kept) {
      const m = moves[moves.length - 1];
      const c = CARDS[e.hand[m.idx]];
      e.hand.splice(m.idx, 1);
      e.mana -= c.cost;
      if (c.type === 'creature') {
        const minion = {
          cardId: c.id, attack: c.attack, health: c.health, maxHealth: c.health,
          abilities: [...(c.abilities || [])],
          canAttack: c.abilities && (c.abilities.includes('charge') || c.abilities.includes('rush')),
          attackedCreaturesOnly: c.abilities && c.abilities.includes('rush') && !c.abilities.includes('charge'),
          uid: 'sim-' + Math.random(),
        };
        e.board.push(minion);
      } else {
        cardEngine.resolveAbility(c, { state, owner: e, target: m.target });
        cleanBoard();
      }
    }
  }
  // 2. attack with whatever can attack
  const tauntPresent = state.me.board.some(m => m.abilities && m.abilities.includes('taunt'));
  e.board.filter(m => m.canAttack).forEach(att => {
    let target;
    if (tauntPresent) {
      target = state.me.board.find(m => m.abilities && m.abilities.includes('taunt'));
    } else if (state.me.hp <= att.attack) {
      target = { uid: 'my_hero' };
    } else {
      // trade if possible · prefer killing high-value targets
      target = state.me.board.sort((a,b)=>{
        const aLethal = att.attack >= a.health ? 1 : 0;
        const bLethal = att.attack >= b.health ? 1 : 0;
        if (aLethal !== bLethal) return bLethal - aLethal;
        return b.attack - a.attack;
      })[0];
      if (!target || (att.attack < target.health && target.attack >= att.health)) {
        // bad trade · just hit face
        target = { uid: 'my_hero' };
      }
    }
    if (target) moves.push({ kind: 'attack', srcUid: att.uid, dstUid: target.uid });
  });
  return moves;
}
async function runOpponentTurn() {
  // restore mana etc · already done in endTurn() before this
  // draw
  drawCard(M.enemy);
  // reset attacks
  M.enemy.board.forEach(m => m.canAttack = true);
  // simulate plan
  // SAFE COPY for planning · the AI fn mutates a copy
  const planState = JSON.parse(JSON.stringify(M));
  // restore methods isn't needed for plain data
  const moves = cardEngine.opponentMove(planState);
  // execute moves against the real state
  for (const mv of moves) {
    await sleep(550);
    if (mv.kind === 'play') {
      // re-find the card index in current hand by card id since hand may have shifted
      // we know the original plan was based on a fresh copy; re-find by best-fit
      const cardIdCandidates = M.enemy.hand.map((id, i) => ({ id, i, c: CARDS[id] }))
        .filter(x => canPlay(M.enemy, x.id))
        .sort((a,b) => b.c.cost - a.c.cost);
      if (cardIdCandidates.length === 0) continue;
      const pick = cardIdCandidates[0];
      // pick a target if it's a spell
      let target = mv.target;
      if (CARDS[pick.id].type === 'spell') {
        // recompute target on real state
        if (['m03','c02','c04','c06','a02','a04'].includes(pick.id)) {
          const t = M.me.board.sort((a,b)=> b.attack - a.attack)[0] || null;
          target = t ? t.uid : 'my_hero';
        } else if (pick.id === 'l04') {
          target = (M.me.board.find(m => m.abilities && m.abilities.length))?.uid || null;
        } else if (pick.id === 'h04' || pick.id === 'e06') {
          const t = M.enemy.board.sort((a,b)=> (a.maxHealth - a.health) - (b.maxHealth - b.health))[0];
          target = t ? t.uid : null;
        }
      }
      playCard(M.enemy, pick.i, target);
      cleanBoard();
      renderMatch();
      if (checkWin()) return;
    }
    if (mv.kind === 'attack') {
      // find attacker by best available
      const att = M.enemy.board.find(m => m.canAttack);
      if (!att) continue;
      // pick target
      const tauntPresent = M.me.board.some(m => m.abilities && m.abilities.includes('taunt'));
      let tgt;
      if (tauntPresent) tgt = M.me.board.find(m => m.abilities && m.abilities.includes('taunt'));
      else if (M.me.hp <= att.attack) tgt = null; // hit hero
      else tgt = M.me.board.sort((a,b)=> b.attack - a.attack)[0];
      if (!tgt) {
        // attack hero
        if (att.attackedCreaturesOnly && !tauntPresent && M.me.board.length === 0) { att.canAttack = false; continue; }
        if (att.attackedCreaturesOnly) { att.canAttack = false; continue; }
        M.me.hp -= att.attack;
        if (att.abilities && att.abilities.includes('lifesteal')) M.enemy.hp = Math.min(30, M.enemy.hp + att.attack);
        logLine('opponent ' + cardName(att.cardId) + ' hits your hero for ' + att.attack + '.', 'ai');
        att.canAttack = false;
        hashMove('enemy', 'attack', { src: att.cardId, dst: 'my_hero' });
      } else {
        damageMinion(tgt, att.attack);
        damageMinion(att, tgt.attack);
        if (att.abilities && att.abilities.includes('lifesteal')) M.enemy.hp = Math.min(30, M.enemy.hp + att.attack);
        logLine('opponent ' + cardName(att.cardId) + ' clashes with your ' + cardName(tgt.cardId) + '.', 'ai');
        att.canAttack = false;
        hashMove('enemy', 'attack', { src: att.cardId, dst: tgt.cardId });
        cleanBoard();
      }
      renderMatch();
      if (checkWin()) return;
    }
  }
  // end of opponent turn
  await sleep(400);
  startTurn('me');
}
// ═════════════════════════════════════════════════════════════
// TURN FLOW
// ═════════════════════════════════════════════════════════════
function startTurn(who) {
  M.activePlayer = who;
  selectedAttacker = null;
  if (who === 'me') {
    M.turn++;
    M.me.maxMana = Math.min(10, M.me.maxMana + 1);
    M.me.mana = M.me.maxMana;
    M.me.board.forEach(m => m.canAttack = true);
    drawCard(M.me);
    logLine('— your turn —');
  } else {
    M.enemy.maxMana = Math.min(10, M.enemy.maxMana + 1);
    M.enemy.mana = M.enemy.maxMana;
    logLine('— opponent turn —');
  }
  renderMatch();
  if (who === 'enemy') setTimeout(runOpponentTurn, 600);
}
function endTurn() {
  if (M.activePlayer !== 'me') return;
  selectedAttacker = null;
  startTurn('enemy');
}
function afterAction() {
  cleanBoard();
  if (checkWin()) return;
  renderMatch();
}
function checkWin() {
  if (M.me.hp <= 0 && M.enemy.hp <= 0) { finishMatch('draw'); return true; }
  if (M.me.hp <= 0) { finishMatch('loss'); return true; }
  if (M.enemy.hp <= 0) { finishMatch('win'); return true; }
  return false;
}
async function finishMatch(outcome) {
  const final = {
    outcome,
    turns: M.turn,
    chain: M.chain.slice(),
    startedAt: M.startedAt,
    endedAt: new Date().toISOString(),
    lastHash: M.prevHash,
    deck: DECK.slice(),
  };
  // v2.0 · mint signed trophy + award κ on wins
    try {
      final.trophy = await KONOMI.mintTrophy({
        startedAt: final.startedAt,
        endedAt: final.endedAt,
        lastHash: final.lastHash || '0',
        turns: final.turns,
      });
    } catch (e) { console.warn('trophy mint failed', e); }
    try { await KCC.earn(7, 'duel win · ' + final.startedAt); } catch (e) {}
  }
  HISTORY.unshift(final);
  if (HISTORY.length > 50) HISTORY.length = 50;
  save('history', HISTORY);
  showModal(
    outcome === 'loss' ? 'defeat · audit chain sealed' :
    'a draw · chain sealed',
    outcome === 'win'
      : 'Better hand next time. The match\'s full chain is saved to local history.',
    () => { closeModal(); goView('history'); }
  );
}
// ═════════════════════════════════════════════════════════════
// AUDIT CHAIN
// ═════════════════════════════════════════════════════════════
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function hashMove(who, kind, data) {
  // synchronous-ish · we async-update prevHash next tick
  const entry = { turn: M.turn, who, kind, data, prev: M.prevHash, ts: Date.now() };
  M.chain.push(entry);
  // async hash
  sha256(JSON.stringify(entry)).then(h => { entry.hash = h; M.prevHash = h; });
}
// ═════════════════════════════════════════════════════════════
// RENDER MATCH
// ═════════════════════════════════════════════════════════════
function renderMatch() {
  if (!M) return;
  updateManaPips();
  // boards
  renderBoard('enemyBoard', M.enemy.board, true);
  renderBoard('myBoard', M.me.board, false);
  // hand
  hand.innerHTML = '';
  M.me.hand.forEach((id, idx) => {
    const c = CARDS[id];
    const el = cardEl(c, { classes: 'hand-card' });
    if (!canPlay(M.me, id)) el.classList.add('unaffordable');
    el.addEventListener('click', () => handleHandClick(idx));
    hand.appendChild(el);
  });
  // log
  log.innerHTML = M.log.slice(-40).map(l => `<div class="l ${l.kind || ''}">${l.text}</div>`).join('');
  log.scrollTop = log.scrollHeight;
}
function renderBoard(elId, list, isEnemy) {
  el.innerHTML = '';
  if (list.length === 0) {
    el.innerHTML = `<div class="empty">${isEnemy ? 'enemy battlefield' : 'your battlefield'}</div>`;
    return;
  }
  list.forEach(m => {
    const c = CARDS[m.cardId];
    const div = cardEl({...c, attack: m.attack, health: m.health, abilities: m.abilities}, { classes: 'bf-card' });
    div.dataset.uid = m.uid;
    if (m.abilities && m.abilities.includes('shield')) div.classList.add('has-shield');
    if (!m.canAttack && !isEnemy) div.classList.add('exhausted');
    if (isEnemy) {
      div.classList.add('attackable');
      div.addEventListener('click', () => attackTarget(m.uid));
    } else {
      if (m.uid === selectedAttacker) div.classList.add('target-mode');
      div.addEventListener('click', () => selectAttacker(m.uid));
    }
    el.appendChild(div);
  });
}
function updateManaPips() {
  if (!M) return;
  const m = M.me.maxMana;
  const cur = M.me.mana;
  pips.innerHTML = Array.from({length: m}, (_, i) => `<span class="mana-pip ${i < cur ? '' : 'empty'}"></span>`).join('');
}
function handleHandClick(idx) {
  if (M.activePlayer !== 'me') return;
  const c = CARDS[M.me.hand[idx]];
  if (!canPlay(M.me, c.id)) { toast('not enough mana'); return; }
  // does this card need a target?
  const needsTarget = ['m03','c02','c04','c06','a02','a04','l04','h04','e02','e06','m05'];
  if (c.type === 'spell' && needsTarget.includes(c.id)) {
    enterTargetMode(idx);
  } else {
    playCard(M.me, idx, null);
    afterAction();
  }
}
let targetingHandIdx = null;
function enterTargetMode(handIdx) {
  targetingHandIdx = handIdx;
  // make enemy creatures + enemy hero clickable; tap to fire
  // simple modal-free approach: cancel any selection, attach one-shot listeners
  const candidates = [...M.enemy.board, ...M.me.board, { uid: 'enemy_hero' }, { uid: 'my_hero' }];
  // visual hint: mark targetable
  const fire = (uid) => {
    playCard(M.me, targetingHandIdx, uid);
    targetingHandIdx = null;
    afterAction();
  };
  // wire up: temporarily replace click handlers
    const uid = el.dataset.uid;
    el.onclick = () => fire(uid);
  });
  // hero click
}
// ═════════════════════════════════════════════════════════════
// HISTORY
// ═════════════════════════════════════════════════════════════
function renderHistory() {
  if (HISTORY.length === 0) {
    list.innerHTML = '<div style="text-align:center;padding:30px;color:var(--cream-dim);font-size:13px">no matches yet · go duel</div>';
    return;
  }
  list.innerHTML = HISTORY.map((h, idx) => `
    <div class="match">
      <span class="outcome ${h.outcome}">${h.outcome}</span>
      <span>
        <span class="ts">${new Date(h.startedAt).toLocaleString()}</span><br>
        <span class="hash">${h.lastHash ? h.lastHash.slice(0,40) + '…' : 'chain pending'}</span>
      </span>
      <button class="btn btn-ghost btn-sm" onclick="exportMatch(${idx})">export JSON</button>
    </div>
  `).join('');
}
function exportMatch(idx) {
  const h = HISTORY[idx];
  const blob = new Blob([JSON.stringify(h, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'kard-match-' + h.startedAt.replace(/[:.]/g,'-') + '.json';
  a.click();
  URL.revokeObjectURL(url);
}
// ═════════════════════════════════════════════════════════════
// HELPERS
// ═════════════════════════════════════════════════════════════
function logLine(text, kind) {
  if (!M) return;
  M.log.push({ text, kind });
  if (el) {
    el.innerHTML = M.log.slice(-40).map(l => `<div class="l ${l.kind || ''}">${l.text}</div>`).join('');
    el.scrollTop = el.scrollHeight;
  }
}
function toast(msg) {
  const t = document.createElement('div');
  t.textContent = msg;
  Object.assign(t.style, {position:'fixed',bottom:'24px',left:'50%',transform:'translateX(-50%)',background:'var(--void-2)',border:'1px solid var(--gold)',color:'var(--cream)',padding:'9px 18px',borderRadius:'5px',zIndex:'100',fontSize:'13px'});
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}
let modalConfirm = () => {};
function showModal(title, body, onOk) {
  modalConfirm = onOk || closeModal;
}
function mConfirm() { modalConfirm(); closeModal(); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
// ═════════════════════════════════════════════════════════════
// ░░░ v2.0 LAYER · KONOMI · KCC · P2P · WebLLM ░░░
// ═════════════════════════════════════════════════════════════
const IDB_NAME = 'kard.v2', IDB_STORE = 'kv';
function idbOpen() {
  return new Promise((res, rej) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
async function idbGet(k) {
  const db = await idbOpen();
  return new Promise(res => {
    const r = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(k);
    r.onsuccess = () => res(r.result || null);
    r.onerror = () => res(null);
  });
}
async function idbSet(k, v) {
  const db = await idbOpen();
  return new Promise(res => {
    const r = db.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE).put(v, k);
    r.onsuccess = () => res(true);
    r.onerror = () => res(false);
  });
}
// ── WASM crypto: libsodium-wrappers via esm.run
let _sodiumPromise = null;
async function getSodium() {
  if (!_sodiumPromise) {
    _sodiumPromise = (async () => {
      const mod = await import('https://esm.run/libsodium-wrappers@0.7.13');
      const sodium = mod.default || mod;
      await sodium.ready;
      return sodium;
    })();
  }
  return _sodiumPromise;
}
// ── KONOMI · sovereign identity · Ed25519 via libsodium-wasm
const KONOMI = {
  keypair: null,
  publicKeyHex: '',
  createdAt: null,
  ready: false,
  async init() {
    let stored = await idbGet('konomi-keypair');
    const sodium = await getSodium();
    if (!stored) {
      const kp = sodium.crypto_sign_keypair();
      stored = {
        publicKey: Array.from(kp.publicKey),
        privateKey: Array.from(kp.privateKey),
        createdAt: new Date().toISOString(),
      };
      await idbSet('konomi-keypair', stored);
    }
    this.keypair = {
      publicKey: new Uint8Array(stored.publicKey),
      privateKey: new Uint8Array(stored.privateKey),
    };
    this.publicKeyHex = sodium.to_hex(this.keypair.publicKey);
    this.createdAt = stored.createdAt;
    this.ready = true;
  },
  async sign(message) {
    const sodium = await getSodium();
    const m = typeof message === 'string' ? sodium.from_string(message) : message;
    const sig = sodium.crypto_sign_detached(m, this.keypair.privateKey);
    return sodium.to_hex(sig);
  },
  async verify(message, sigHex, publicKeyHex) {
    const sodium = await getSodium();
    const m = typeof message === 'string' ? sodium.from_string(message) : message;
    try {
      return sodium.crypto_sign_verify_detached(sodium.from_hex(sigHex), m, sodium.from_hex(publicKeyHex));
    } catch { return false; }
  },
  async mintTrophy(match) {
    const envelope = {
      kind: 'kard-trophy-v1',
      issuer: this.publicKeyHex,
      issuedAt: new Date().toISOString(),
      match: {
        startedAt: match.startedAt,
        endedAt: match.endedAt,
        finalHash: match.lastHash,
        turns: match.turns,
      },
      winner: this.publicKeyHex,
    };
    const sig = await this.sign(JSON.stringify(envelope));
    return { envelope, signature: sig };
  },
  async exportSeed() {
    const sodium = await getSodium();
    // export the seed (first 32 bytes of private key) so they can re-derive
    const seed = this.keypair.privateKey.slice(0, 32);
    return sodium.to_hex(seed);
  },
  async importSeed(seedHex) {
    const sodium = await getSodium();
    const seed = sodium.from_hex(seedHex);
    if (seed.length !== 32) throw new Error('seed must be 32 bytes (64 hex chars)');
    const kp = sodium.crypto_sign_seed_keypair(seed);
    const stored = {
      publicKey: Array.from(kp.publicKey),
      privateKey: Array.from(kp.privateKey),
      createdAt: new Date().toISOString(),
    };
    await idbSet('konomi-keypair', stored);
    this.keypair = { publicKey: kp.publicKey, privateKey: kp.privateKey };
    this.publicKeyHex = sodium.to_hex(kp.publicKey);
    this.createdAt = stored.createdAt;
  },
};
// ── KCC · κ-ledger · signed entries · mesh-emitted
const KCC = {
  balance: 0,
  ledger: [],
  wins: 0,
  lifetime: 0,
  async load() {
    const stored = await idbGet('kcc-ledger') || { balance: 0, ledger: [], wins: 0, lifetime: 0 };
    this.balance = stored.balance || 0;
    this.ledger = stored.ledger || [];
    this.wins = stored.wins || 0;
    this.lifetime = stored.lifetime || 0;
    renderKccPanel();
  },
  async persist() {
    await idbSet('kcc-ledger', { balance: this.balance, ledger: this.ledger, wins: this.wins, lifetime: this.lifetime });
    renderKccPanel();
  },
  async earn(delta, reason) {
    this.balance += delta;
    this.lifetime += delta;
    if (reason.startsWith('duel win')) this.wins++;
    const entry = { kind: 'earn', delta, reason, ts: Date.now(), balance: this.balance };
    if (KONOMI.ready) entry.sig = await KONOMI.sign(JSON.stringify(entry));
    this.ledger.unshift(entry);
    if (this.ledger.length > 500) this.ledger.length = 500;
    await this.persist();
    // estate mesh emit
    try { new BroadcastChannel('kcc-signal').postMessage({ type: 'kcc:earn', tool: 'kard', delta, balance: this.balance, issuer: KONOMI.publicKeyHex }); } catch (_) {}
  },
  async spend(delta, reason) {
    if (this.balance < delta) return false;
    this.balance -= delta;
    const entry = { kind: 'spend', delta: -delta, reason, ts: Date.now(), balance: this.balance };
    if (KONOMI.ready) entry.sig = await KONOMI.sign(JSON.stringify(entry));
    this.ledger.unshift(entry);
    await this.persist();
    return true;
  },
};
// ── P2P · WebRTC manual-SDP signaling · zero infrastructure
const P2P = {
  pc: null,
  dc: null,
  role: null,
  remotePeerId: null,
  onMove: null,
  state: 'idle',
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ],
  },
  _setState(s) { this.state = s; renderP2PState(s); },
  async hostCreate() {
    this.close();
    this.role = 'host';
    this._setState('connecting');
    this.pc = new RTCPeerConnection(this.config);
    this.dc = this.pc.createDataChannel('kard');
    this._wireChannel(this.dc);
    this._wireConnection();
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    await this._waitForIce();
    // include our konomi public key so the guest can identify us
    return JSON.stringify({ sdp: this.pc.localDescription, peerId: KONOMI.publicKeyHex });
  },
  async hostAccept(answerStr) {
    const obj = JSON.parse(answerStr);
    this.remotePeerId = obj.peerId;
    await this.pc.setRemoteDescription(obj.sdp);
  },
  async guestAccept(offerStr) {
    this.close();
    this.role = 'guest';
    this._setState('connecting');
    const obj = JSON.parse(offerStr);
    this.remotePeerId = obj.peerId;
    this.pc = new RTCPeerConnection(this.config);
    this.pc.ondatachannel = (e) => { this.dc = e.channel; this._wireChannel(this.dc); };
    this._wireConnection();
    await this.pc.setRemoteDescription(obj.sdp);
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    await this._waitForIce();
    return JSON.stringify({ sdp: this.pc.localDescription, peerId: KONOMI.publicKeyHex });
  },
  async _waitForIce() {
    if (this.pc.iceGatheringState === 'complete') return;
    return new Promise(res => {
      const fn = () => {
        if (this.pc.iceGatheringState === 'complete') {
          this.pc.removeEventListener('icegatheringstatechange', fn);
          res();
        }
      };
      this.pc.addEventListener('icegatheringstatechange', fn);
      setTimeout(res, 4500);
    });
  },
  _wireChannel(dc) {
    dc.onclose = () => this._setState('closed');
    dc.onerror = () => this._setState('failed');
    dc.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (this.onMove) this.onMove(msg);
      } catch (_) {}
    };
  },
  _wireConnection() {
    this.pc.onconnectionstatechange = () => {
      const s = this.pc.connectionState;
      if (s === 'failed' || s === 'disconnected') this._setState('failed');
    };
  },
  send(msg) {
    if (this.dc && this.dc.readyState === 'open') {
      this.dc.send(JSON.stringify(msg));
      return true;
    }
    return false;
  },
  close() {
    try { this.dc && this.dc.close(); } catch (_) {}
    try { this.pc && this.pc.close(); } catch (_) {}
    this.dc = null; this.pc = null;
  },
};
// P2P UI handlers
async function p2pHostCreate() {
  const code = await P2P.hostCreate();
  el.textContent = code; el.style.display = 'block';
  toast('offer generated · send this code to your opponent');
}
async function p2pHostAccept() {
  if (!ans) return toast('paste their answer first');
  try { await P2P.hostAccept(ans); toast('connecting…'); }
  catch (e) { toast('bad answer code · ' + e.message); }
}
async function p2pGuestAccept() {
  if (!off) return toast('paste their offer first');
  try {
    const ans = await P2P.guestAccept(off);
    el.textContent = ans; el.style.display = 'block';
    toast('answer generated · send it back to your opponent');
  } catch (e) { toast('bad offer code · ' + e.message); }
}
function p2pCopy(id) {
  if (!el) return;
  navigator.clipboard.writeText(el.textContent).then(() => toast('copied · paste to opponent'));
}
function renderP2PState(s) {
  if (!el) return;
  el.textContent = s;
  el.className = 'p2p-state ' + s;
}
function startP2PMatch() {
  // host deals first
  if (P2P.role !== 'host') return toast('host opens the duel · guest waits');
  if (DECK.length < 20) randomDeck();
  startMatch();
  // signal opponent: "start" with our deck hash (full deck sync optional v2.1)
  P2P.send({ kind: 'match:start', host: KONOMI.publicKeyHex });
  toast('match opened · opponent will see this via the chain');
}
// ── WebLLM rules-judge (lazy · opt-in)
const RULES_LLM = {
  engine: null,
  loading: false,
  progress: 0,
  ready: false,
  async load() {
    if (this.loading || this.ready) return;
    this.loading = true;
    try {
      const m = await import('https://esm.run/@mlc-ai/web-llm@0.2.79');
      const { CreateMLCEngine } = m;
      this.engine = await CreateMLCEngine('Llama-3.2-3B-Instruct-q4f16_1-MLC', {
        initProgressCallback: (p) => {
          this.progress = (p.progress || 0) * 100;
          renderLlmStatus();
        },
      });
      this.ready = true;
      this.loading = false;
      renderLlmStatus();
      toast('rules-judge ready · 2GB cached');
    } catch (e) {
      console.warn('WebLLM failed', e);
      this.loading = false;
      toast('WebLLM failed to load · ' + e.message);
    }
  },
  // optional judge for unknown spell text
  async judgeSpell(card, ctx) {
    if (!this.ready) return null;
    const sys = 'You are the rules judge for a card game. Reply with a SHORT JSON describing what happens. JSON only · no prose.';
    const board = `My HP ${ctx.owner.hp}, opp HP ${ctx.enemy?.hp || 30}, my board ${ctx.owner.board.length}, opp board ${ctx.enemy?.board.length || 0}.`;
    const user = `Spell: "${card.name}" (cost ${card.cost})\nText: "${card.text}"\nBoard: ${board}\nReturn JSON like { "damage_target_minion": uid?, "amount": n, "heal_hero": n, "draw": n, "silence": uid, "explain": "..." }`;
    try {
      const r = await this.engine.chat.completions.create({
        messages: [{ role: 'system', content: sys }, { role: 'user', content: user }],
        max_tokens: 220,
      });
      const txt = r.choices[0].message.content;
      const jm = txt.match(/\{[\s\S]*\}/);
      if (jm) return JSON.parse(jm[0]);
    } catch (e) { console.warn('judge failed', e); }
    return null;
  },
};
function renderLlmStatus() {
  if (!t) return;
  if (RULES_LLM.ready)        { t.textContent = '· ready'; if (pr) pr.style.display = 'none'; }
  else if (RULES_LLM.loading) { t.textContent = '· downloading ' + Math.round(RULES_LLM.progress) + '%'; if (pr) pr.style.display = 'block'; if (bar) bar.style.width = RULES_LLM.progress + '%'; }
  else                        { t.textContent = '· off'; }
}
async function toggleLLM() {
  if (on) await RULES_LLM.load();
  else toast('toggle off · WebLLM stays cached, will skip judging');
}
// ── BYOK (alt path · cheaper than 2GB download)
function saveByok() {
  localStorage.setItem('kard.byok', JSON.stringify({ provider: p, key: k }));
  toast('saved · key never leaves your browser');
}
// ── Settings panel renderers
  if (p) p.textContent = KONOMI.publicKeyHex || '—';
  if (c) c.textContent = KONOMI.createdAt ? new Date(KONOMI.createdAt).toLocaleString() : '—';
  if (m) m.textContent = KONOMI.publicKeyHex ? KONOMI.publicKeyHex.slice(0, 16) + '…' + KONOMI.publicKeyHex.slice(-8) : '—';
}
function renderKccPanel() {
  if (b) b.textContent = KCC.balance;
  if (cb) cb.textContent = KCC.balance;
  if (lt) lt.textContent = KCC.lifetime;
  if (w) w.textContent = KCC.wins;
}
  if (!KONOMI.ready) return toast('not ready yet');
  const seed = await KONOMI.exportSeed();
}
  const seed = prompt('Paste your 64-char hex seed:');
  if (!seed) return;
  try {
    await KONOMI.importSeed(seed.trim());
    toast('identity restored · κ-ledger needs to be re-imported separately');
  } catch (e) { toast('bad seed · ' + e.message); }
}
function copyPubKey() {
  navigator.clipboard.writeText(KONOMI.publicKeyHex).then(() => toast('public key copied'));
}
function exportKccLedger() {
  const blob = new Blob([JSON.stringify({ pubkey: KONOMI.publicKeyHex, balance: KCC.balance, lifetime: KCC.lifetime, wins: KCC.wins, ledger: KCC.ledger }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'kard-kcc-' + KONOMI.publicKeyHex.slice(0, 8) + '.json';
  a.click();
  URL.revokeObjectURL(url);
}
// ── Mesh listener · see sister tools as they identify
const meshSeen = {};
function startMeshListener() {
  try {
    const bc = new BroadcastChannel('fall-signal');
    bc.onmessage = (e) => {
      const d = e.data || {};
      if (d.tool) {
        meshSeen[d.tool] = Date.now();
        renderMeshList();
      }
    };
  } catch (_) {}
}
function renderMeshList() {
  if (!el) return;
  const tools = Object.keys(meshSeen).sort();
  el.innerHTML = tools.length === 0
    ? 'listening…'
}
// ═════════════════════════════════════════════════════════════
// BOOT
// ═════════════════════════════════════════════════════════════
(async function boot() {
  await loadCards();
  renderFactions();
  renderDeckBuilder();
  renderHistory();
  // estate doctrine · mesh emit
  try { new BroadcastChannel('fall-signal').postMessage({ type: 'tool:ready', tool: 'kard', ts: Date.now() }); } catch (_) {}
  startMeshListener();
  try {
    await KONOMI.init();
    await KCC.load();
    // grant κ on first boot · welcome gift
    if (KCC.lifetime === 0 && KCC.balance === 0) {
      await KCC.earn(3, 'welcome to KARD · initial issuance');
    }
})();

// Named exports for the primary API surface
export { loadCards };
export { goView };
export { save };
export { load };
export { renderFactions };
export { cardEl };
export { renderDeckBuilder };
export { setCollFilter };
export { addToDeck };
export { removeFromDeck };

export { CARDS };
export { FACTIONS };
export { ABILITIES };
export { LS };
export { IDB_NAME };
export { KONOMI };
export { KCC };
export { P2P };
export { RULES_LLM };
