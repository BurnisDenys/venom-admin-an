import type { LocalizedService } from "@/lib/home-uk";
import type { ServiceCategory } from "@/lib/types";

const SYNONYMS: Record<string, string[]> = {
  узд: ["ультразвук", "доплер", "сонографія", "діагностика"],
  ультразвук: ["узд", "доплер"],
  доплер: ["узд", "судин", "вен", "артерій"],
  екг: ["електрокардіограма", "електрокардіографія", "серц"],
  ехо: ["ехокардіографія", "узд серця", "серц"],
  ехокг: ["ехокардіографія", "узд серця", "серц"],
  чекап: ["пакет", "комплекс", "чек ап", "чек-ап"],
  checkup: ["пакет", "комплекс", "чекап"],
  варикоз: ["вен", "флеболог", "лазер", "склеротерапія", "коагуляція"],
  флеболог: ["судин", "вен", "варикоз"],
  кардіолог: ["серц", "екг", "холтер", "ехокардіографія", "тиск"],
  серце: ["кардіолог", "екг", "ехокардіографія", "холтер"],
  травматолог: ["суглоб", "кіст", "травм", "prp", "блокад"],
  ортопед: ["суглоб", "кіст", "травматолог", "prp"],
  гінеколог: ["гінеколог", "жіноч", "малого тазу"],
  лазер: ["лазер", "коагуляція", "вен", "евлк"],
  евлк: ["лазер", "коагуляція", "вен"],
  панчохи: ["компрес", "панчох", "гольф", "трикотаж"],
  гольфи: ["компрес", "панчох", "гольф", "трикотаж"],
  компресія: ["компрес", "панчох", "гольф"],
  прп: ["prp", "плазмотерапія", "суглоб"],
  prp: ["прп", "плазмотерапія", "суглоб"],
  холтер: ["холтер", "моніторинг", "екг", "серц"],
};

const QWERTY_TO_UK: Record<string, string> = {
  q: "й",
  w: "ц",
  e: "у",
  r: "к",
  t: "е",
  y: "н",
  u: "г",
  i: "ш",
  o: "щ",
  p: "з",
  "[": "х",
  "]": "ї",
  a: "ф",
  s: "і",
  d: "в",
  f: "а",
  g: "п",
  h: "р",
  j: "о",
  k: "л",
  l: "д",
  ";": "ж",
  "'": "є",
  z: "я",
  x: "ч",
  c: "с",
  v: "м",
  b: "и",
  n: "т",
  m: "ь",
  ",": "б",
  ".": "ю",
};

/**
 * Normalize text for resilient Ukrainian/English search matching.
 */
export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/ґ/g, "г")
    .replace(/['’`ʼ]/g, "")
    .replace(/[-–—/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Convert mistyped QWERTY Latin characters to Ukrainian keyboard layout.
 */
export function qwertyToUkrainian(value: string): string {
  return value
    .toLowerCase()
    .split("")
    .map((ch) => QWERTY_TO_UK[ch] ?? ch)
    .join("");
}

export function tokenizeQuery(query: string): string[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  return normalized.split(" ").filter(Boolean);
}

function getTokenVariants(token: string): { primary: string; synonyms: string[] } {
  const direct = SYNONYMS[token] ?? [];
  const prefixMatches: string[] = [];
  if (token.length >= 3) {
    for (const [key, values] of Object.entries(SYNONYMS)) {
      if (key.startsWith(token) && key !== token) {
        prefixMatches.push(...values);
      }
    }
  }
  return {
    primary: token,
    synonyms: Array.from(new Set([...direct, ...prefixMatches])),
  };
}

function buildSearchFields(service: LocalizedService, category?: ServiceCategory) {
  const title = normalizeSearchText(service.title);
  const note = normalizeSearchText(service.note);
  const categoryText = normalizeSearchText(
    [category?.title, category?.shortTitle, category?.summary].filter(Boolean).join(" ")
  );
  const extraText = normalizeSearchText(
    [
      service.priceLabel,
      service.preparationNote,
      ...(service.details ?? []),
      ...(service.detailContent?.overviewParagraphs ?? []),
      ...(service.detailContent?.includedItems ?? []),
    ]
      .filter(Boolean)
      .join(" ")
  );

  return { title, note, categoryText, extraText };
}

function scoreTokensAgainstFields(
  tokens: string[],
  fields: ReturnType<typeof buildSearchFields>
): number {
  let totalScore = 0;

  for (const token of tokens) {
    const { primary, synonyms } = getTokenVariants(token);
    let tokenScore = 0;

    if (fields.title.includes(primary)) {
      tokenScore += fields.title.startsWith(primary) ? 16 : 12;
    } else if (fields.categoryText.includes(primary)) {
      tokenScore += 7;
    } else if (fields.note.includes(primary)) {
      tokenScore += 6;
    } else if (fields.extraText.includes(primary)) {
      tokenScore += 3;
    } else {
      const matchedSynonym = synonyms.some(
        (syn) =>
          fields.title.includes(syn) ||
          fields.categoryText.includes(syn) ||
          fields.note.includes(syn) ||
          fields.extraText.includes(syn)
      );
      if (matchedSynonym) {
        tokenScore += 4;
      }
    }

    if (tokenScore === 0) return 0;
    totalScore += tokenScore;
  }

  return totalScore;
}

/**
 * Score how well a service matches a search query (0 = no match).
 */
export function scoreServiceMatch(
  service: LocalizedService,
  query: string,
  category?: ServiceCategory
): number {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return 1;

  const fields = buildSearchFields(service, category);
  const directScore = scoreTokensAgainstFields(tokens, fields);
  if (directScore > 0) return directScore;

  // Fallback for accidental English keyboard layout (e.g., "epl" -> "узд")
  if (/[a-z]/i.test(query)) {
    const layoutTokens = tokenizeQuery(qwertyToUkrainian(query));
    if (layoutTokens.length > 0) {
      const layoutScore = scoreTokensAgainstFields(layoutTokens, fields);
      if (layoutScore > 0) return Math.max(1, layoutScore - 2);
    }
  }

  return 0;
}

export function pluralizeServicesUk(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "послуга";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "послуги";
  return "послуг";
}
