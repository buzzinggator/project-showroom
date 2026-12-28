const QUALITIES = {
  aries: ["initiating", "direct", "energetic"],
  taurus: ["steady", "sensual", "determined"],
  gemini: ["curious", "adaptable", "communicative"],
  cancer: ["nurturing", "protective", "emotionally attuned"],
  leo: ["expressive", "confident", "warm-hearted"],
  virgo: ["analytical", "practical", "detail-oriented"],
  libra: ["harmonizing", "diplomatic", "aesthetic"],
  scorpio: ["intense", "perceptive", "transformative"],
  sagittarius: ["exploratory", "optimistic", "candid"],
  capricorn: ["disciplined", "ambitious", "resilient"],
  aquarius: ["innovative", "independent", "idealistic"],
  pisces: ["empathic", "imaginative", "fluid"],
};

const ELEMENTS = {
  fire: ["aries", "leo", "sagittarius"],
  earth: ["taurus", "virgo", "capricorn"],
  air: ["gemini", "libra", "aquarius"],
  water: ["cancer", "scorpio", "pisces"],
};

const MODALITIES = {
  cardinal: ["aries", "cancer", "libra", "capricorn"],
  fixed: ["taurus", "leo", "scorpio", "aquarius"],
  mutable: ["gemini", "virgo", "sagittarius", "pisces"],
};

function elementOf(sign) {
  for (const [el, signs] of Object.entries(ELEMENTS)) {
    if (signs.includes(sign)) return el;
  }
  return "";
}

function modalityOf(sign) {
  for (const [mod, signs] of Object.entries(MODALITIES)) {
    if (signs.includes(sign)) return mod;
  }
  return "";
}

const SUN_SENTENCES = {
  fire: "A fiery Sun wants action, visibility, and bold self-expression today.",
  earth: "An earthy Sun favors steady progress, tangible results, and practical choices today.",
  air: "An airy Sun turns attention toward ideas, dialogue, and social exchange today.",
  water: "A watery Sun deepens feeling, intuition, and private reflection today.",
};

const MOON_SENTENCES = {
  fire: "The fiery Moon quickens emotional responses and sparks enthusiasm or impatience.",
  earth: "The earthy Moon slows the pulse and asks for comfort, routine, and sensory grounding.",
  air: "The airy Moon keeps feelings light, curious, and talkative, maybe detached.",
  water: "The watery Moon amplifies sensitivity, memory, and the urge to nurture or withdraw.",
};

const ASC_SENTENCES = {
  cardinal: "A cardinal rising sign opens doors and initiates movement; circumstances feel ready for a fresh start.",
  fixed: "A fixed rising sign stabilizes the field; expect persistence, stubbornness, or a need to hold ground.",
  mutable: "A mutable rising sign makes the day flexible and responsive, with shifting circumstances that demand adaptation.",
};

const ASPECT_HINTS = [
  "Watch for a tension between what you want and what the situation demands—adjustment pays off.",
  "Inner and outer signals may line up more smoothly than usual; a good window to act with confidence.",
  "A gap between feeling and appearance could surface; name it rather than smooth it over.",
  "The day rewards small experiments over big commitments.",
  "What looks simple on the surface may carry older emotional charge underneath.",
  "This is a day to lead with the most obvious energy first, then refine.",
];

function pick(list, seed) {
  return list[seed % list.length];
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function seedFromEvent({ sun, moon, ascendant, utc_iso, label }) {
  const base = `${utc_iso || label}|${sun.sign}|${moon.sign}|${ascendant.sign}`;
  let hash = 0;
  for (let i = 0; i < base.length; i++) {
    hash = (hash << 5) - hash + base.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function interpretNatal({ sun, moon, ascendant }) {
  const sunQuality = QUALITIES[sun.sign].join(", ");
  const moonQuality = QUALITIES[moon.sign].join(", ");
  const ascQuality = QUALITIES[ascendant.sign].join(", ");

  return (
    `Sun in ${capitalize(sun.sign)} highlights a ${sunQuality} core identity and life direction. ` +
    `Moon in ${capitalize(moon.sign)} colors the emotional life as ${moonQuality}. ` +
    `With ${capitalize(ascendant.sign)} rising, the outer style reads as ${ascQuality}. ` +
    `Together this suggests a personality whose public expression (${ascendant.sign}), inner needs (${moon.sign}), and central purpose (${sun.sign}) are woven through those three qualities.`
  );
}

export function interpretTransit({ sun, moon, ascendant, label, utc_iso }) {
  const seed = seedFromEvent({ sun, moon, ascendant, utc_iso, label });
  const sunEl = elementOf(sun.sign);
  const moonEl = elementOf(moon.sign);
  const ascMod = modalityOf(ascendant.sign);

  const sunSentence = SUN_SENTENCES[sunEl] || "";
  const moonSentence = MOON_SENTENCES[moonEl] || "";
  const ascSentence = ASC_SENTENCES[ascMod] || "";
  const hint = pick(ASPECT_HINTS, seed);
  const tone = pick([
    "The overall tone is enterprising and outward-facing.",
    "The overall tone is grounded and matter-of-fact.",
    "The overall tone is mentally active and relational.",
    "The overall tone is inward and emotionally rich.",
  ], seed + 7);

  return (
    `On ${label ? `"${label}"` : "this day"}, the Sun in ${capitalize(sun.sign)} sets the central theme. ` +
    `${sunSentence} ` +
    `The Moon in ${capitalize(moon.sign)} shapes the feeling register: ${moonSentence} ` +
    `${capitalize(ascendant.sign)} rising colors the opening of the day. ${ascSentence} ` +
    `${tone} ${hint}`
  );
}
