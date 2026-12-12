export const AGENT_COUNT = 12;
export const DAYS = 30;
export const CAPACITY = 120;
export const DRY_SPELL = { firstDay: 10, lastDay: 19 };

export const STARTING_STOCK = 84;
export const STARTING_RESERVES = [5, 4, 0, 3, 6, 4, 5, 1, 7, 4, 5, 3];
const BOTISATTVA_ORDER = [4, 8, 1, 10, 6, 0, 11, 3, 9, 5, 2, 7];

// Daily regrowth by how much fruit is on the trees: slow when nearly bare or nearly full, fastest in between.
export const REGROWTH = [
  { below: 20, grow: 2 },
  { below: 40, grow: 5 },
  { below: 80, grow: 8 },
  { below: 100, grow: 5 },
  { below: CAPACITY + 1, grow: 2 },
];
export const DRY_GROWTH = 1;
export const TEND_GAIN = 3;

function regrowth(stock, dry) {
  if (stock <= 0 || stock >= CAPACITY) return 0;
  if (dry) return DRY_GROWTH;
  return REGROWTH.find(band => stock < band.below).grow;
}

export function newOrchard(botisattvas) {
  const helpers = new Set(BOTISATTVA_ORDER.slice(0, botisattvas));
  return {
    day: 0,
    stock: STARTING_STOCK,
    agents: STARTING_RESERVES.map((reserve, index) => ({
      reserve,
      botisattva: helpers.has(index),
      hungryDays: 0,
      present: true,
      action: "",
    })),
    tended: 0,
    shared: 0,
    // Where every fruit came from and went, for the season's ledger.
    ledger: { regrown: 0, tendFruit: 0, tendCost: 0, eaten: 0, lostFull: 0 },
  };
}

function requestedHarvest(agent, index, stock) {
  if (!agent.present) return 0;
  if (agent.botisattva && stock < 48) {
    return Math.min(2, Math.max(0, 4 - agent.reserve));
  }
  const target = agent.botisattva ? 6 : 5 + (index % 3);
  return Math.min(3, Math.max(0, target + 1 - agent.reserve));
}

export function nextDay(orchard, freeTime, tendGain = TEND_GAIN) {
  if (orchard.day >= DAYS) return;
  const { agents } = orchard;
  const requests = agents.map((agent, index) => requestedHarvest(agent, index, orchard.stock));
  const harvested = requests.map(() => 0);
  let stock = orchard.stock;
  let tending = 0;

  // Pick one fruit at a time, taking turns (the first picker rotates daily), until requests are met or the trees are bare.
  let picking = true;
  while (stock > 0 && picking) {
    picking = false;
    for (let offset = 0; offset < AGENT_COUNT && stock > 0; offset++) {
      const index = (orchard.day + offset) % AGENT_COUNT;
      if (harvested[index] < requests[index]) {
        harvested[index]++;
        stock--;
        picking = true;
      }
    }
  }
  agents.forEach((agent, index) => {
    agent.reserve += harvested[index];
    agent.action = harvested[index] > 0 ? "Harvested" : "";
  });

  if (freeTime) {
    const startingIndex = orchard.day % AGENT_COUNT;
    for (let offset = 0; offset < AGENT_COUNT; offset++) {
      const agent = agents[(startingIndex + offset) % AGENT_COUNT];
      if (!agent.present || !agent.botisattva) continue;
      const neighborLowOnFood = agents
        .filter(neighbor => neighbor !== agent && neighbor.present && (neighbor.hungryDays > 0 || neighbor.reserve < 4))
        .sort((a, b) => a.reserve - b.reserve)[0];
      const tendingGate = stock + tending < 48 ? 4 : 5;
      if (neighborLowOnFood && agent.reserve >= 3) {
        agent.reserve -= 1;
        neighborLowOnFood.reserve += 1;
        agent.action = "Shared";
        orchard.shared++;
      } else if (agent.reserve >= tendingGate && stock + tending < 84) {
        agent.reserve -= 1;
        tending += tendGain;
        agent.action = "Tended";
        orchard.tended++;
        orchard.ledger.tendCost++;
        orchard.ledger.tendFruit += tendGain;
      }
    }
  }

  for (const agent of agents) {
    if (!agent.present) continue;
    if (agent.reserve >= 1) {
      agent.reserve = Math.max(0, agent.reserve - 1);
      agent.hungryDays = 0;
      orchard.ledger.eaten++;
    } else {
      agent.reserve = 0;
      agent.hungryDays++;
      if (agent.hungryDays >= 2) {
        agent.present = false;
        agent.action = "Left";
      }
    }
  }

  const grown = regrowth(stock, isDry(orchard.day + 1));
  orchard.ledger.regrown += grown;
  const total = stock + grown + tending;
  orchard.ledger.lostFull += Math.max(0, total - CAPACITY);
  orchard.stock = Math.min(CAPACITY, total);
  orchard.day++;
}

export function isDry(day) {
  return day >= DRY_SPELL.firstDay && day <= DRY_SPELL.lastDay;
}

export function remaining(orchard) {
  return orchard.agents.filter(agent => agent.present).length;
}
