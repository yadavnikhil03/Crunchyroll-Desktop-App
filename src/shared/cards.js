// The eyecatch cards. Shared by the main process, which picks one, and the
// renderer, which draws them (see src/renderer/art/Cards.jsx).

const CARDS = [
  { id: "peek", name: "Peekaboo", color: "#ff7391", when: "Any day" },
  { id: "stare", name: "Stare-down", color: "#160c30", when: "Any day" },
  { id: "zoom", name: "Zoomies", color: "#ffc531", when: "Any day" },
  { id: "midnight", name: "Lights out", color: "#0d0722", when: "Late at night" },
  { id: "hanami", name: "Petal", color: "#7ccdf5", when: "March to May" },
  { id: "hanabi", name: "Fireworks", color: "#17246b", when: "June to August" },
  { id: "tsukimi", name: "Moon viewing", color: "#175063", when: "September to November" },
  { id: "kotatsu", name: "Under the kotatsu", color: "#56409a", when: "Winter" },
];

const SEASON = {
  hanami: [2, 3, 4],
  hanabi: [5, 6, 7],
  tsukimi: [8, 9, 10],
};

function isInSeason(id, date, winter) {
  if (id === "kotatsu") return winter;
  if (id === "midnight") return date.getHours() >= 22 || date.getHours() < 5;
  return !SEASON[id] || SEASON[id].includes(date.getMonth());
}

// Cards the user has not seen yet come up more often, and the same card
// never shows twice in a row.
function pickCard({ date, winter, seen, last, random = Math.random }) {
  const pool = CARDS.filter(
    ({ id }) => id !== last && isInSeason(id, date, winter),
  );
  const fresh = pool.filter(({ id }) => !seen.includes(id));
  const from = fresh.length && random() < 0.7 ? fresh : pool;
  return from[Math.floor(random() * from.length)].id;
}

const getCard = (id) => CARDS.find((card) => card.id === id);

module.exports = { CARDS, getCard, isInSeason, pickCard };
