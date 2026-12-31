/**
 * Reads a dish description and decides what the illustrated plate should show.
 * This is a quick keyword reader for the drawing only: the real recipe still
 * comes from the AI service.
 */

const SPICE_RE =
  /\b(?:no[ -]spice|not spicy|(?:extra|very|super) (?:hot|spicy)|mild(?:ly)?(?: spicy| spice)?|medium (?:spicy|spice|hot)|spicy|hot(?! ?(?:dog|pot))(?: spice)?)\b/gi;

export const SPICE_LEVELS = ["No spice", "Mild", "Medium", "Hot", "Extra hot"];
const SPICE_PHRASES = ["no spice", "mild spice", "medium spicy", "spicy", "extra spicy"];

/** 0 to 4, or null when the text does not mention spice. */
export function readSpice(text = "") {
  const found = text.toLowerCase().match(SPICE_RE);
  if (!found) return null;
  const s = found[found.length - 1];
  if (/^no/.test(s)) return 0;
  if (/^mild/.test(s)) return 1;
  if (/^medium/.test(s)) return 2;
  if (/^(extra|very|super)/.test(s)) return 4;
  return 3;
}

/** Replace whatever the text says about spice with the chosen level. */
export function writeSpice(text, level) {
  const rest = text
    .replace(SPICE_RE, "")
    .replace(/\s+,/g, ",")
    .replace(/,\s*(?=,|$)/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,]+|[\s,]+$/g, "");
  return rest ? `${rest}, ${SPICE_PHRASES[level]}` : SPICE_PHRASES[level];
}

const PROTEINS = [
  ["chicken", /\bchicken|\bmurgh/],
  ["paneer", /\bpaneer/],
  ["tofu", /\btofu/],
  ["egg", /\beggs?\b|\banda\b|\bomelet/],
  ["fish", /\bfish|\bsalmon|\bpomfret/],
  ["prawn", /\bprawn|\bshrimp/],
  ["mutton", /\bmutton|\blamb|\bgoat|\bkeema/],
  ["soya", /\bsoya/],
];

const EXTRAS = [
  ["onion", /\bonions?/],
  ["tomato", /\btomato(?!\w*[ -](?:gravy|sauce))/],
  ["capsicum", /\bcapsicum|\bbell pepper/],
  ["mushroom", /\bmushroom/],
  ["potato", /\bpotato|\baloo/],
  ["carrot", /\bcarrot/],
  ["peas", /\bpeas?\b|\bmatar/],
  ["corn", /\bcorn\b/],
  ["cashew", /\bcashew|\bkaju|\bnuts?\b/],
  ["garlic", /\bgarlic|\blehsun/],
  ["leaf", /\bcoriander|\bcilantro|\bmint|\bpudina|\bbasil|\bherb/],
  ["lemon", /\blemon|\blime/],
  ["butter", /\bbutter\b|\bmakhani|\bghee/],
  ["cream", /\bcream|\bmalai|\bmakhani/],
];

const SAUCES = [
  ["#4E8B33", /\bpalak|\bspinach|\bhariyali|\bgreen (?:curry|gravy|chutney)/],
  ["#F1DDB0", /\bwhite (?:gravy|sauce)|\bmalai|\bkorma|\balfredo/],
  ["#EDAF22", /\bdal\b|\bdaal\b|\bkadhi|\bsambar|\byellow/],
  ["#E05A26", /\btomato|\bmakhani|\bbutter|\btikka masala|\bred\b/],
];
const DEFAULT_SAUCE = "#BC6427";

const BASES = [
  ["noodles", /\bnoodle|\bhakka|\bmaggi|\bpasta|\bspaghetti|\bramen|\bchow ?mein/],
  ["rice", /\brice|\bbiryani|\bpulao|\bpulav|\bkhichdi/],
  ["bread", /\bnaan|\broti|\bparatha|\bchapati|\bdosa|\bpizza|\bkulcha|\buttapam/],
  ["greens", /\bsalad/],
];

/** Drop things the customer does not want: "no onion no garlic", "without cream". */
function dropRefusals(text) {
  return text.replace(/\b(?:no|without|skip|minus)\s+[a-z]+(?:\s*(?:,|and|or|&)\s*(?=no\b)|\s+(?:and|or)\s+[a-z]+)*/g, " ");
}

export function readDish(raw = "") {
  const spice = readSpice(raw);
  const text = dropRefusals(raw.toLowerCase());
  const find = (list) => list.find(([, re]) => re.test(text))?.[0] ?? null;
  const proteins = PROTEINS.filter(([, re]) => re.test(text)).map(([k]) => k).slice(0, 2);
  const extras = EXTRAS.filter(([, re]) => re.test(text)).map(([k]) => k).slice(0, 7);

  const base = find(BASES);
  const dry = /\bdry\b|\bgrill|\btandoor|\bfried|\broast|\bbaked/.test(text);
  const saucy = /\bgravy|\bcurry|\bmasala|\bmakhani|\bkorma|\bdal\b|\bdaal\b|\bkadhi|\bsambar|\bsauce|\bpalak|\bsoup|\bstew/.test(text);
  const hasSauce = saucy || (!base && !dry && proteins.length > 0);

  return {
    base,
    sauce: hasSauce ? find(SAUCES) ?? DEFAULT_SAUCE : null,
    proteins,
    extras,
    spice: spice ?? 0,
    oily: /\bghee|\bbutter\b|\bextra oil|\bregular oil/.test(text),
    empty: !base && !hasSauce && !proteins.length && !extras.length,
  };
}

/** Turn a structured dish (from the AI, or a saved order) into readable text. */
export function dishToText(d) {
  if (!d) return "";
  const summary = d.summary || d.dishSummary || "";
  return [
    summary,
    d.protein,
    ...(d.ingredients || []),
    d.cookingStyle,
    d.spiceLevel ? `${d.spiceLevel} spice` : "",
  ]
    .filter(Boolean)
    .join(", ");
}
