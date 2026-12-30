/**
 * Evergreen game guides — single source of truth for:
 *   - Dynamic pages: `src/pages/[slug].astro`
 *   - Home-page `#guides` cards: `src/pages/index.astro`
 *   - Footer links: `src/components/Footer.astro`
 *   - JSON-LD (`Article`, `BreadcrumbList`, `FAQPage`): `src/lib/jsonld.ts`
 *
 * Every FAQ answer uses `TextPart[]`, rendered visibly via `GuideText.astro`
 * and flattened via `guidePlainText()` for `FAQPage` JSON-LD so structured
 * data and visible page copy stay 100% identical with zero markup leakage.
 *
 * Factual source notes for `games-like-mafia` entries (verified against
 * publisher rulebooks/product specs; no invented stats or claims):
 * - Mafia (Dimitry Davidoff, 1986, Moscow State University): original rules
 *   featured only Mafia and uninformed Townspeople; Doctor/Detective are
 *   widely adopted later table additions.
 * - Werewolf (Andrew Plotkin, 1997): classic re-theme of Mafia; typically
 *   ~7–16+ players, human moderator (unless app-narrated), player elimination.
 * - Trust Issues (The Tech JAM, our own iPhone app): 4+ players (best 5–10;
 *   Hunter/Minion/Jester unlock at 5+, Minion + Jester together need 6+),
 *   no human moderator (iPhone narrates), elimination with ghost view in
 *   online rooms, pass-and-play offline or remote room codes, free, iOS 17+.
 * - One Night Ultimate Werewolf (Bezier Games): 3–10 players, free companion
 *   app narrates (no human moderator), single-night/no mid-game elimination,
 *   ~10-minute rounds.
 * - The Resistance: Avalon (Indie Boards & Cards): 5–10 players, no moderator,
 *   no player elimination, mission-team voting and deduction.
 * - Secret Hitler (Goat, Wolf, & Cabbage): 5–10 players, no moderator,
 *   elimination only in the late game via executive power.
 * - Blood on the Clocktower (The Pandemonium Institute): 5–20 players (5–15
 *   standard, up to 20 with Travellers), dedicated Storyteller moderator,
 *   eliminated players keep participating and retain one final "ghost vote".
 * - Spyfall (Hobby World / Cryptozoic): 3–8 players, no moderator, no
 *   elimination, short improv Q&A rounds.
 * - Two Rooms and a Boom (Tuesday Knight Games): 6–30 players, no moderator,
 *   no elimination, designed for large groups split across two rooms.
 * - Codenames (Czech Games Edition): 4–8+ players, no moderator, no
 *   elimination; team word-association game (explicitly NOT a hidden-traitor
 *   game), included for groups wanting tense clues without bluffing.
 */

import type { RoleKey } from './roles';

export type TextPart =
  | string
  | { kind: 'link'; label: string; href: string }
  | { kind: 'strong'; text: string }
  | { kind: 'role'; role: RoleKey; text: string };

export interface GuideFact {
  label: string;
  value: string;
}

export interface GuideTableRow {
  head: TextPart[];
  cells: TextPart[][];
}

export type GuideBlock =
  | { kind: 'p'; parts: TextPart[] }
  | { kind: 'ul'; items: TextPart[][] }
  | { kind: 'ol'; items: TextPart[][] }
  | { kind: 'table'; caption: string; headers: string[]; rows: GuideTableRow[] }
  | { kind: 'note'; label?: string; parts: TextPart[] };

export interface GuideSection {
  id: string;
  heading: string;
  blocks: GuideBlock[];
}

export interface GuideFaq {
  id: string;
  q: string;
  a: TextPart[];
}

export interface Guide {
  slug: string;
  navLabel: string;
  cardTitle: string;
  cardBlurb: string;
  eyebrow: string;
  title: string;
  h1: string;
  narrator?: string;
  lede: string;
  description: string;
  datePublished: string;
  dateModified: string;
  quickFacts: GuideFact[];
  sections: GuideSection[];
  faq: GuideFaq[];
  relatedSlugs: string[];
  cta: {
    heading: string;
    narrator?: string;
    body: TextPart[];
  };
}

/** Flatten typed inline segments into plain text for JSON-LD and checks. */
export function guidePlainText(parts: readonly TextPart[]): string {
  return parts
    .map((part) => {
      if (typeof part === 'string') return part;
      return part.kind === 'link' ? part.label : part.text;
    })
    .join('');
}

export const GUIDES: Guide[] = [
  /* =========================================================================
   * 1. HOW TO PLAY MAFIA
   * ========================================================================= */
  {
    slug: 'how-to-play-mafia',
    navLabel: 'How to play Mafia',
    cardTitle: 'How to play Mafia',
    cardBlurb: 'The complete beginner’s guide to Mafia game rules: roles, moderator script, voting, and win conditions.',
    eyebrow: 'Game guide',
    title: 'How to Play Mafia: Complete Rules & Script',
    h1: 'How to play Mafia',
    narrator: 'Everyone close your eyes. Yes, even the person claiming they never lie.',
    lede: 'Mafia is the classic hidden-role party game of secrets, accusations, and terrible alibis. Here are the full Mafia game rules, a first-time moderator script, and everything you need to run a smooth round tonight.',
    description:
      'Learn how to play Mafia with clear rules for first-time hosts: player counts, core roles, a step-by-step night and day script, voting rules, and win conditions.',
    datePublished: '2026-12-30',
    dateModified: '2026-12-30',
    quickFacts: [
      { label: 'Players', value: '6–16+ (best 7–12)' },
      { label: 'Setup', value: 'Deck of cards or paper slips' },
      { label: 'Play time', value: '15–30 minutes' },
      { label: 'Moderator', value: '1 human host (or an app)' },
    ],
    sections: [
      {
        id: 'what-is-mafia',
        heading: 'What is Mafia?',
        blocks: [
          {
            kind: 'p',
            parts: [
              'Mafia is a social-deduction party game where an informed minority (the ',
              { kind: 'strong', text: 'Mafia' },
              ') hides inside an uninformed majority (the ',
              { kind: 'strong', text: 'Town' },
              ' or Villagers). Play alternates between ',
              { kind: 'strong', text: 'Night' },
              ', when everyone closes their eyes and the Mafia secretly chooses a victim, and ',
              { kind: 'strong', text: 'Day' },
              ', when everyone argues out loud and votes to eliminate one suspect.',
            ],
          },
          {
            kind: 'p',
            parts: [
              'The game was invented in 1986 by Dimitry Davidoff at Moscow State University as a classroom psychology experiment. It needs no board, no dice, and almost no prep — just a circle of people willing to accuse their friends with a straight face. If your group prefers a village-and-monsters theme, ',
              { kind: 'link', label: 'Werewolf', href: '/werewolf-rules/' },
              ' uses the exact same core structure.',
            ],
          },
        ],
      },
      {
        id: 'roles',
        heading: 'Core roles (and standard modern additions)',
        blocks: [
          {
            kind: 'p',
            parts: [
              'Dimitry Davidoff’s 1986 original game used only two roles: ',
              { kind: 'strong', text: 'Mafia' },
              ' and uninformed ',
              { kind: 'strong', text: 'Townspeople' },
              '. Most groups today add two classic power roles — the ',
              { kind: 'strong', text: 'Doctor' },
              ' and the ',
              { kind: 'strong', text: 'Detective' },
              ' — to give the Town a few clues and close calls.',
            ],
          },
          {
            kind: 'ul',
            items: [
              [
                { kind: 'strong', text: 'Mafia (about 1 in 3 or 1 in 4 players):' },
                ' Know who the other Mafia members are. Each night they wake up silently together and pick one Town player to eliminate. By day, they blend in and steer suspicion onto innocent players.',
              ],
              [
                { kind: 'strong', text: 'Town / Villagers (everyone else):' },
                ' Have no night powers and do not know who anyone else is. Their weapons are attention, questions, and their daytime vote.',
              ],
              [
                { kind: 'strong', text: 'Doctor (standard modern addition, 1 player):' },
                ' Wakes up each night and secretly points to one player to protect. If the Mafia targeted that same player, the attack fails and nobody is eliminated that night.',
              ],
              [
                { kind: 'strong', text: 'Detective (standard modern addition, 1 player):' },
                ' Wakes up each night and points to one player to investigate. The moderator silently signals whether that player is Mafia (thumbs up or nod) or not Mafia (thumbs down or head shake).',
              ],
              [
                { kind: 'strong', text: 'Moderator (1 person, not playing):' },
                ' Deals the roles, runs the night script, tracks who was targeted or saved, and keeps daytime discussion moving. The moderator does not vote or give hints.',
              ],
            ],
          },
          {
            kind: 'note',
            label: 'Dealing with playing cards',
            parts: [
              'Use a regular deck with one card per player (excluding the moderator). For example, in an 8-player game: 2 Aces = Mafia, 1 Queen = Doctor, 1 King = Detective, and 4 number cards = Town. Shuffle, deal face down, let everyone peek once, then collect the cards.',
            ],
          },
        ],
      },
      {
        id: 'script',
        heading: 'Step-by-step night and day script',
        blocks: [
          {
            kind: 'p',
            parts: [
              'If you are hosting Mafia for the first time, read these steps in order. Ask everyone to tap the table lightly or hum softly during the night so small movements do not give anyone away.',
            ],
          },
          {
            kind: 'ol',
            items: [
              [
                { kind: 'strong', text: 'Deal roles privately:' },
                ' Hand out cards or slips of paper. Confirm everyone understands their role, then remind the group that talking or peeking during Night is off-limits.',
              ],
              [
                { kind: 'strong', text: 'Start the Night:' },
                ' Say: “Night falls on the town. Everyone close your eyes and put your heads down.”',
              ],
              [
                { kind: 'strong', text: 'Wake the Mafia:' },
                ' Say: “Mafia, open your eyes. Look around so you know your partners. Silently agree on one player to eliminate and point clearly at them.” Once you confirm their choice, say: “Mafia, close your eyes.”',
              ],
              [
                { kind: 'strong', text: 'Wake the Doctor (if using):' },
                ' Say: “Doctor, open your eyes. Point to one player you want to save tonight.” Note the choice, then say: “Doctor, close your eyes.” (Agree before the game whether the Doctor can save themselves or the same person two nights in a row.)',
              ],
              [
                { kind: 'strong', text: 'Wake the Detective (if using):' },
                ' Say: “Detective, open your eyes. Point to one player you want to investigate.” Silently signal Mafia or not Mafia, then say: “Detective, close your eyes.”',
              ],
              [
                { kind: 'strong', text: 'Announce the morning:' },
                ' Say: “Morning breaks. Everyone open your eyes.” Announce either who was eliminated overnight, or — if the Doctor chose the Mafia’s target — that someone was saved and everyone survived the night.',
              ],
              [
                { kind: 'strong', text: 'Discuss and accuse:' },
                ' Set a loose timer (3–5 minutes keeps energy high). Living players debate who looked nervous, who is too quiet, and whether anyone claims to be the Detective. Eliminated players stay silent.',
              ],
              [
                { kind: 'strong', text: 'Vote and resolve:' },
                ' Call a vote to eliminate one suspect, resolve the result, check win conditions, and if neither side has won, start the next Night.',
              ],
            ],
          },
        ],
      },
      {
        id: 'voting-and-elimination',
        heading: 'Voting and elimination rules',
        blocks: [
          {
            kind: 'p',
            parts: [
              'Most tabletop groups run nominations and a majority vote: someone nominates a suspect, another player seconds it, the accused gets 20–30 seconds for a defense, and the living table votes by raising hands. A simpler party variant is a countdown (“3, 2, 1, point!”) where whoever gets the most fingers pointed at them is eliminated.',
            ],
          },
          {
            kind: 'p',
            parts: [
              'Two details vary widely by house, so agree on them before Night 1:',
            ],
          },
          {
            kind: 'ul',
            items: [
              [
                { kind: 'strong', text: 'Tie votes:' },
                ' Some tables run a quick runoff vote between the tied players; others treat a tie as “no elimination today” and move straight to Night. Either works — just pick one upfront.',
              ],
              [
                { kind: 'strong', text: 'Role reveals on elimination:' },
                ' Classic beginner tables flip an eliminated player’s card face up so everyone knows whether they caught a Mafia member. Harder “closed-setup” tables keep eliminated roles secret until the game ends.',
              ],
            ],
          },
        ],
      },
      {
        id: 'win-conditions',
        heading: 'How to win Mafia',
        blocks: [
          {
            kind: 'p',
            parts: [
              'Check for a winner immediately after every night resolution and every daytime vote:',
            ],
          },
          {
            kind: 'ul',
            items: [
              [
                { kind: 'strong', text: 'Town wins' },
                ' as soon as every Mafia member has been eliminated.',
              ],
              [
                { kind: 'strong', text: 'Mafia wins' },
                ' as soon as the living Mafia equal or outnumber the remaining Town players — known as ',
                { kind: 'strong', text: 'parity' },
                ' (for example, 2 Mafia and 2 Town left). At parity, Town can no longer outvote the Mafia.',
              ],
            ],
          },
        ],
      },
      {
        id: 'first-game-tips',
        heading: 'Tips for a smooth first game',
        blocks: [
          {
            kind: 'ul',
            items: [
              [
                { kind: 'strong', text: 'Keep the first cast simple:' },
                ' Stick to Mafia, Town, Doctor, and Detective for round one. Save extra chaos roles for round two once everyone knows the rhythm.',
              ],
              [
                { kind: 'strong', text: 'Still wake eliminated power roles:' },
                ' If the Detective or Doctor is eliminated early, keep calling their name at night and pause for five seconds before moving on. Otherwise the Mafia immediately knows the Doctor is gone.',
              ],
              [
                { kind: 'strong', text: 'Cap daytime debate:' },
                ' Endless arguments stall the party. Give a one-minute warning when talk circles back to the same two suspects.',
              ],
              [
                { kind: 'strong', text: 'Remind players that lying is the game:' },
                ' Bluffing, fake-claiming Detective, and defending a shady friend are all fair play. Keep accusations about table behavior, never personal.',
              ],
            ],
          },
        ],
      },
      {
        id: 'no-moderator',
        heading: 'Playing without a human moderator',
        blocks: [
          {
            kind: 'p',
            parts: [
              'The one catch with classic Mafia is that somebody has to sit out and read the script. If nobody wants to be the moderator — or you have a smaller group of 4 to 6 people — an app can run the night for you.',
            ],
          },
          {
            kind: 'p',
            parts: [
              'Our free iPhone app, ',
              { kind: 'link', label: 'Trust Issues', href: '/' },
              ', handles the entire narrator job so everyone at the table gets a role. To be upfront about the theme: Trust Issues uses the ',
              { kind: 'link', label: 'Werewolf', href: '/werewolf-rules/' },
              ' theme (Werewolves, Seer, Doctor, and Villagers instead of mobsters and a Detective), though the deduction and voting play the same way. It runs on iOS 17+ for 4 or more players, works offline on one phone via pass-and-play or across separate iPhones in remote rooms with a 5-character code, and is free with no ads. Looking for other options without a moderator? See our guide to ',
              { kind: 'link', label: 'games like Mafia', href: '/games-like-mafia/' },
              '.',
            ],
          },
        ],
      },
    ],
    faq: [
      {
        id: 'mafia-min-players',
        q: 'How many players do you need to play Mafia?',
        a: [
          'Classic table Mafia with a human moderator works best with 7 to 12 players (plus the moderator), though you can run a quick game with 6 players (1 Mafia, 1 Detective, 1 Doctor, 3 Town). With fewer than 6 players, a single wrong vote can end the game on Day 1, or you can use an app narrator like ',
          { kind: 'link', label: 'Trust Issues', href: '/' },
          ' to play down to 4 players without anyone sitting out.',
        ],
      },
      {
        id: 'mafia-ratio',
        q: 'How many Mafia should there be?',
        a: [
          'A reliable starting ratio is roughly one Mafia member for every three to four players: 1 Mafia for 5–6 players, 2 Mafia for 7–10 players, and 3 Mafia for 11–14 players. If the Mafia keeps winning too fast, add a Doctor or Detective before cutting a Mafia slot.',
        ],
      },
      {
        id: 'mafia-vs-werewolf',
        q: 'What is the difference between Mafia and Werewolf?',
        a: [
          'The core rules are almost identical — Werewolf is Andrew Plotkin’s 1997 horror-village re-theme of Dimitry Davidoff’s 1986 Mafia. Mafia uses mobsters, Townspeople, and a Detective, while ',
          { kind: 'link', label: 'Werewolf', href: '/werewolf-rules/' },
          ' uses Werewolves, Villagers, and a Seer, and grew a larger set of fantasy bonus roles like the Hunter, Minion, and Jester.',
        ],
      },
      {
        id: 'mafia-doctor-self-save',
        q: 'Can the Doctor save themselves in Mafia?',
        a: [
          'House rules vary, so decide before dealing. Most casual groups allow the Doctor to protect themselves, with the common restriction that they cannot protect the exact same person two nights in a row.',
        ],
      },
    ],
    relatedSlugs: ['werewolf-rules', 'games-like-mafia'],
    cta: {
      heading: 'Skip the paper slips. Nobody sits out.',
      narrator: 'Roles are dealt. Someone here is already lying.',
      body: [
        'Trust Issues narrates classic Werewolf-style rounds on iPhone (iOS 17+, 4+ players, free). Pass one phone around offline or share a room code.',
      ],
    },
  },

  /* =========================================================================
   * 2. WEREWOLF RULES
   * ========================================================================= */
  {
    slug: 'werewolf-rules',
    navLabel: 'Werewolf rules',
    cardTitle: 'Werewolf game rules',
    cardBlurb: 'Player-count ratios, core and bonus roles, night wake-up order, and variations for Werewolf.',
    eyebrow: 'Game guide',
    title: 'Werewolf Game Rules: Roles, Setup & Night Order',
    h1: 'Werewolf game rules',
    narrator: 'The sun rises. Someone didn’t make it to breakfast.',
    lede: 'A complete guide to how to play Werewolf: recommended player-count setups, classic roles versus chaos roles, exact night wake-up order, and how to run a round without making one friend sit out.',
    description:
      'Complete Werewolf game rules: player-count setup table, core and extra roles (Seer, Doctor, Hunter, Minion, Jester), night wake-up order, voting, and variations.',
    datePublished: '2026-12-30',
    dateModified: '2026-12-30',
    quickFacts: [
      { label: 'Players', value: '5–16+ (sweet spot 7–12)' },
      { label: 'Teams', value: 'Village vs. Werewolves (+ solo)' },
      { label: 'Play time', value: '15–30 minutes' },
      { label: 'Origin', value: 'Andrew Plotkin (1997)' },
    ],
    sections: [
      {
        id: 'what-is-werewolf',
        heading: 'From Mafia to Werewolf',
        blocks: [
          {
            kind: 'p',
            parts: [
              'In 1997, game designer Andrew Plotkin re-themed ',
              { kind: 'link', label: 'Mafia', href: '/how-to-play-mafia/' },
              ' into a haunted village where hidden ',
              { kind: 'role', role: 'werewolf', text: 'Werewolves' },
              ' stalk the town by night and blend in as ordinary ',
              { kind: 'role', role: 'villager', text: 'Villagers' },
              ' by day. The theme stuck: a sleeping village feels natural for closing your eyes at night, and the folklore frame opened the door to memorable bonus roles.',
            ],
          },
          {
            kind: 'p',
            parts: [
              'Every round moves between two phases: ',
              { kind: 'strong', text: 'Night' },
              ', when secret roles act in silence, and ',
              { kind: 'strong', text: 'Day' },
              ', when the surviving village debates overnight clues and votes to banish one player.',
            ],
          },
        ],
      },
      {
        id: 'setup-table',
        heading: 'Recommended player-count setups',
        blocks: [
          {
            kind: 'p',
            parts: [
              'These are common starting ratios that most groups tweak after a round or two depending on how experienced the table is. (Table counts below exclude a human moderator; if an app narrates, every person in the room gets a card.)',
            ],
          },
          {
            kind: 'table',
            caption: 'Common Werewolf starting ratios by group size (groups often tweak these after round one)',
            headers: ['Players', 'Werewolves', 'Village power roles', 'Villagers / optional extras'],
            rows: [
              {
                head: ['5–6 players'],
                cells: [
                  ['1 ', { kind: 'role', role: 'werewolf', text: 'Werewolf' }],
                  [{ kind: 'role', role: 'seer', text: 'Seer' }, ', ', { kind: 'role', role: 'doctor', text: 'Doctor' }],
                  ['2–3 ', { kind: 'role', role: 'villager', text: 'Villagers' }, ' (or swap 1 for ', { kind: 'role', role: 'hunter', text: 'Hunter' }, ' / ', { kind: 'role', role: 'jester', text: 'Jester' }, ')'],
                ],
              },
              {
                head: ['7–9 players'],
                cells: [
                  ['2 ', { kind: 'role', role: 'werewolf', text: 'Werewolves' }],
                  [{ kind: 'role', role: 'seer', text: 'Seer' }, ', ', { kind: 'role', role: 'doctor', text: 'Doctor' }],
                  ['3–5 ', { kind: 'role', role: 'villager', text: 'Villagers' }, ' (or add ', { kind: 'role', role: 'hunter', text: 'Hunter' }, ', ', { kind: 'role', role: 'minion', text: 'Minion' }, ', or ', { kind: 'role', role: 'jester', text: 'Jester' }, ')'],
                ],
              },
              {
                head: ['10–14 players'],
                cells: [
                  ['2–3 ', { kind: 'role', role: 'werewolf', text: 'Werewolves' }],
                  [{ kind: 'role', role: 'seer', text: 'Seer' }, ', ', { kind: 'role', role: 'doctor', text: 'Doctor' }, ', ', { kind: 'role', role: 'hunter', text: 'Hunter' }],
                  ['4–8 ', { kind: 'role', role: 'villager', text: 'Villagers' }, ' + optional ', { kind: 'role', role: 'minion', text: 'Minion' }, ' / ', { kind: 'role', role: 'jester', text: 'Jester' }],
                ],
              },
              {
                head: ['15+ players'],
                cells: [
                  ['3–4 ', { kind: 'role', role: 'werewolf', text: 'Werewolves' }],
                  [{ kind: 'role', role: 'seer', text: 'Seer' }, ', ', { kind: 'role', role: 'doctor', text: 'Doctor' }, ', ', { kind: 'role', role: 'hunter', text: 'Hunter' }],
                  ['8+ ', { kind: 'role', role: 'villager', text: 'Villagers' }, ' + ', { kind: 'role', role: 'minion', text: 'Minion' }, ', ', { kind: 'role', role: 'jester', text: 'Jester' }, ', or table house roles'],
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'roles',
        heading: 'Core roles and popular extras',
        blocks: [
          {
            kind: 'p',
            parts: [
              'Every Werewolf circle starts with four core roles, then layers in extra roles once everyone is comfortable lying to their friends:',
            ],
          },
          {
            kind: 'ul',
            items: [
              [
                { kind: 'role', role: 'villager', text: 'Villager' },
                ' (Village team): No night ability — just observation, questions, and a daytime vote.',
              ],
              [
                { kind: 'role', role: 'werewolf', text: 'Werewolf' },
                ' (Wolf team): Wakes up with the pack at night to pick one victim. Pretends to be a helpful Villager by day.',
              ],
              [
                { kind: 'role', role: 'seer', text: 'Seer' },
                ' (Village team): Checks one player each night and learns whether that player is a Werewolf or not.',
              ],
              [
                { kind: 'role', role: 'doctor', text: 'Doctor' },
                ' / Bodyguard (Village team): Shields one player each night from a Werewolf attack. At many tabletop games, a Bodyguard cannot shield the same person two nights running; in Trust Issues, the ',
                { kind: 'role', role: 'doctor', text: 'Doctor' },
                ' can shield one player each night — including themselves.',
              ],
              [
                { kind: 'role', role: 'hunter', text: 'Hunter' },
                ' (Village team, extra): If eliminated, immediately takes one living player down with them. Some tabletop variants restrict this to night kills only, while in Trust Issues the ',
                { kind: 'role', role: 'hunter', text: 'Hunter' },
                ' fires whether eliminated at night or by day vote.',
              ],
              [
                { kind: 'role', role: 'minion', text: 'Minion' },
                ' (Wolf team, extra): Knows who the ',
                { kind: 'role', role: 'werewolf', text: 'Werewolves' },
                ' are and tries to steer votes away from them, even though the wolves do not know who the Minion is. In Trust Issues, the ',
                { kind: 'role', role: 'minion', text: 'Minion' },
                ' reads clean to the ',
                { kind: 'role', role: 'seer', text: 'Seer' },
                ' and counts as a villager for parity, yet wins right alongside the pack.',
              ],
              [
                { kind: 'role', role: 'jester', text: 'Jester' },
                ' (Team of one, extra): Wins alone if they convince the village to vote them out during the day. Getting eliminated by wolves at night does not trigger a win — that is just an ordinary death.',
              ],
            ],
          },
          {
            kind: 'note',
            label: 'Table rules vs. Trust Issues app rules',
            parts: [
              'Paper and boxed editions of Werewolf vary on edge cases (such as whether the ',
              { kind: 'role', role: 'seer', text: 'Seer' },
              ' sees a wolf helper or whether self-saves repeat). In Trust Issues, the seven roles above are built in: ',
              { kind: 'role', role: 'villager', text: 'Villager' },
              ', ',
              { kind: 'role', role: 'werewolf', text: 'Werewolf' },
              ', ',
              { kind: 'role', role: 'seer', text: 'Seer' },
              ', and ',
              { kind: 'role', role: 'doctor', text: 'Doctor' },
              ' work from 4 players up, while ',
              { kind: 'role', role: 'hunter', text: 'Hunter' },
              ', ',
              { kind: 'role', role: 'minion', text: 'Minion' },
              ', and ',
              { kind: 'role', role: 'jester', text: 'Jester' },
              ' unlock at 5+ players (using both Minion and Jester together requires 6+).',
            ],
          },
        ],
      },
      {
        id: 'night-order',
        heading: 'Night wake-up order',
        blocks: [
          {
            kind: 'p',
            parts: [
              'A consistent wake-up order prevents accidental leaks and keeps the moderator organized:',
            ],
          },
          {
            kind: 'ol',
            items: [
              [
                { kind: 'strong', text: 'Night 1 setup (if playing with a Minion):' },
                ' Have the ',
                { kind: 'role', role: 'werewolf', text: 'Werewolves' },
                ' raise a thumb while keeping their eyes closed, then briefly wake the ',
                { kind: 'role', role: 'minion', text: 'Minion' },
                ' so they see who the wolves are without the wolves learning who the Minion is.',
              ],
              [
                { kind: 'role', role: 'werewolf', text: 'Werewolves' },
                ': Wake up together, make eye contact, and silently point at one victim. Close eyes.',
              ],
              [
                { kind: 'role', role: 'doctor', text: 'Doctor' },
                ': Wakes up and points to one player to protect tonight. Close eyes.',
              ],
              [
                { kind: 'role', role: 'seer', text: 'Seer' },
                ': Wakes up and points to one player to check. The moderator signals “Werewolf” or “Not a Werewolf.” Close eyes.',
              ],
              [
                { kind: 'strong', text: 'Resolve dawn:' },
                ' Everyone opens their eyes. Announce who was eliminated (or that the night was quiet because the ',
                { kind: 'role', role: 'doctor', text: 'Doctor' },
                ' blocked the attack). If the ',
                { kind: 'role', role: 'hunter', text: 'Hunter' },
                ' died, they immediately pick someone to take down with them.',
              ],
            ],
          },
        ],
      },
      {
        id: 'day-and-voting',
        heading: 'Day discussion and voting',
        blocks: [
          {
            kind: 'p',
            parts: [
              'Once morning news lands, the surviving village talks freely. Players share reads, challenge quiet seats, and decide whether to trust anyone claiming to be the ',
              { kind: 'role', role: 'seer', text: 'Seer' },
              '. Keep in mind that a clever ',
              { kind: 'role', role: 'werewolf', text: 'Werewolf' },
              ' or ',
              { kind: 'role', role: 'minion', text: 'Minion' },
              ' can fake-claim Seer too — and someone acting wildly suspicious might be a ',
              { kind: 'role', role: 'jester', text: 'Jester' },
              ' fishing for votes.',
            ],
          },
          {
            kind: 'p',
            parts: [
              'When discussion wraps, everyone votes to eliminate one suspect (either by nomination and majority show of hands, or by simultaneous vote). The eliminated player gets a brief chance for last words, then joins the ghosts and stays quiet while the next night begins.',
            ],
          },
        ],
      },
      {
        id: 'win-conditions',
        heading: 'Win conditions',
        blocks: [
          {
            kind: 'ul',
            items: [
              [
                { kind: 'strong', text: 'Village wins' },
                ' the moment the last ',
                { kind: 'role', role: 'werewolf', text: 'Werewolf' },
                ' is eliminated.',
              ],
              [
                { kind: 'strong', text: 'Werewolves win' },
                ' the moment living wolves match or outnumber the rest of the living table (parity). If a ',
                { kind: 'role', role: 'minion', text: 'Minion' },
                ' is in play, they win alongside the pack.',
              ],
              [
                { kind: 'strong', text: 'Jester wins alone' },
                ' immediately if the village votes them out during the day.',
              ],
            ],
          },
        ],
      },
      {
        id: 'variations',
        heading: 'Popular Werewolf variations',
        blocks: [
          {
            kind: 'ul',
            items: [
              [
                { kind: 'strong', text: 'No-reveal eliminations:' },
                ' Eliminated players do not flip their cards, forcing the village to track claims purely from voting history.',
              ],
              [
                { kind: 'strong', text: 'First-night peace (Day 1 talk first):' },
                ' Some tables skip the Night 1 kill so nobody gets knocked out before speaking a single word.',
              ],
              [
                { kind: 'strong', text: 'Timed debates:' },
                ' Running a strict 3- or 4-minute day clock forces crisp accusations and prevents a 12-person table from talking for half an hour.',
              ],
              [
                { kind: 'strong', text: 'No-elimination social deduction:' },
                ' If early elimination frustrates your group, check out ',
                { kind: 'link', label: 'games like Mafia and Werewolf', href: '/games-like-mafia/' },
                ' — including One Night Ultimate Werewolf and Avalon.',
              ],
            ],
          },
        ],
      },
      {
        id: 'narrate-with-trust-issues',
        heading: 'Run Werewolf without anyone sitting out',
        blocks: [
          {
            kind: 'p',
            parts: [
              'Running a clean night by hand takes practice — one accidental glance or skipped role can spoil the round, and the moderator never gets to play. ',
              { kind: 'link', label: 'Trust Issues', href: '/' },
              ' is our free iPhone app (iOS 17+, 4+ players) built to take over the narrator chair completely.',
            ],
          },
          {
            kind: 'p',
            parts: [
              'The app deals private cards on each screen, runs the night in silence, and tallies the daytime vote. Pass one iPhone around the couch for offline pass-and-play, or spin up an online room with a 5-character code so everyone uses their own iPhone — across the living room or on a video call across time zones.',
            ],
          },
        ],
      },
    ],
    faq: [
      {
        id: 'werewolf-best-count',
        q: 'What is the best number of players for Werewolf?',
        a: [
          'Seven to twelve players is the sweet spot: big enough for two Werewolves plus a Seer and Doctor, small enough that everyone gets airtime during the day. With an app narrator like ',
          { kind: 'link', label: 'Trust Issues', href: '/' },
          ', you can play cleanly starting at 4 players because nobody has to sit out as moderator.',
        ],
      },
      {
        id: 'werewolf-seer-minion',
        q: 'Does the Seer see the Minion as a Werewolf?',
        a: [
          'Usually no — that is what makes the Minion dangerous. In Trust Issues, the Minion reads clean to the Seer and counts as a villager for parity, even though they secretly help and win with the Werewolves.',
        ],
      },
      {
        id: 'werewolf-eliminated-players',
        q: 'What do eliminated players do in Werewolf?',
        a: [
          'In classic tabletop Werewolf, eliminated players stay silent and watch the rest of the round (often keeping their eyes open at night so they can see the secret actions). In Trust Issues online rooms, eliminated players get last words and a ghost view so they can follow along without spoiling the table.',
        ],
      },
      {
        id: 'werewolf-jester-night',
        q: 'Does the Jester win if Werewolves kill them at night?',
        a: [
          'No. The Jester only wins by getting voted out by the village during the day. If the wolves eliminate the Jester at night, the Jester simply dies and the game continues.',
        ],
      },
    ],
    relatedSlugs: ['how-to-play-mafia', 'games-like-mafia'],
    cta: {
      heading: 'Let your phone run the night.',
      narrator: 'Night falls. Everybody gets a role this time.',
      body: [
        'Play Werewolf with 4+ friends on iPhone — free on the App Store, with offline pass-and-play and remote rooms.',
      ],
    },
  },

  /* =========================================================================
   * 3. GAMES LIKE MAFIA
   * ========================================================================= */
  {
    slug: 'games-like-mafia',
    navLabel: 'Games like Mafia',
    cardTitle: 'Games like Mafia',
    cardBlurb: 'Compare Werewolf, Trust Issues, One Night, Avalon, Secret Hitler, Clocktower, Spyfall, and more.',
    eyebrow: 'Game guide',
    title: '9 Games Like Mafia: How to Pick the Right One',
    h1: 'Games like Mafia',
    narrator: 'Different boxes, different tables. Same terrible alibis.',
    lede: 'Love Mafia’s table-wide accusations, or wish it worked without a moderator, without early elimination, or with 4 players instead of 12? Here is an honest comparison of 9 games like Mafia to fit your group.',
    description:
      'Compare 9 games like Mafia — Werewolf, Trust Issues, One Night Ultimate Werewolf, Avalon, Secret Hitler, Blood on the Clocktower, Spyfall, Two Rooms and a Boom, and Codenames.',
    datePublished: '2026-12-30',
    dateModified: '2026-12-30',
    quickFacts: [
      { label: 'Games compared', value: '9 tabletop & app picks' },
      { label: 'Group sizes', value: '3 to 30 players' },
      { label: 'No-moderator picks', value: '7 of 9 games' },
      { label: 'No-elimination picks', value: '5 of 9 games' },
    ],
    sections: [
      {
        id: 'comparison-table',
        heading: 'Quick comparison: 9 games like Mafia',
        blocks: [
          {
            kind: 'p',
            parts: [
              'Start with your group’s biggest constraint — headcount, whether anyone wants to moderate, and how your friends feel about sitting out after an early elimination:',
            ],
          },
          {
            kind: 'table',
            caption: 'Comparison of 9 social-deduction and party games like Mafia by player count, moderator requirement, elimination, and best fit',
            headers: ['Game', 'Players', 'Moderator needed?', 'Elimination?', 'Best for'],
            rows: [
              {
                head: [{ kind: 'link', label: 'Werewolf', href: '/werewolf-rules/' }, ' (classic)'],
                cells: [['~7–16+'], ['Yes (unless using an app)'], ['Yes'], ['Big groups in a circle']],
              },
              {
                head: [{ kind: 'link', label: 'Trust Issues', href: '/' }, ' (our app)'],
                cells: [
                  ['4+ (best 5–10)'],
                  ['No (iPhone narrates)'],
                  ['Yes (ghost view in online rooms)'],
                  ['Classic Werewolf/Mafia with nobody sitting out — offline pass-and-play or remote rooms, free, iOS 17+'],
                ],
              },
              {
                head: [{ kind: 'strong', text: 'One Night Ultimate Werewolf' }],
                cells: [['3–10'], ['No (free companion app)'], ['No elimination'], ['Fast 10-minute rounds and smaller groups']],
              },
              {
                head: [{ kind: 'strong', text: 'The Resistance: Avalon' }],
                cells: [['5–10'], ['No'], ['No elimination'], ['Pure logic and mission-team voting without sitting out']],
              },
              {
                head: [{ kind: 'strong', text: 'Secret Hitler' }],
                cells: [['5–10'], ['No'], ['Late-game only'], ['Loud table debate and shifting alliances']],
              },
              {
                head: [{ kind: 'strong', text: 'Blood on the Clocktower' }],
                cells: [
                  ['5–20 (5–15 standard, up to 20 with Travellers)'],
                  ['Yes (dedicated Storyteller)'],
                  ['Dead players stay in the talk + 1 final “ghost vote”'],
                  ['Dedicated game nights that want deep abilities'],
                ],
              },
              {
                head: [{ kind: 'strong', text: 'Spyfall' }],
                cells: [['3–8'], ['No'], ['No elimination'], ['Improv questioning and quick rounds']],
              },
              {
                head: [{ kind: 'strong', text: 'Two Rooms and a Boom' }],
                cells: [['6–30'], ['No'], ['No elimination'], ['Huge parties with two spaces']],
              },
              {
                head: [{ kind: 'strong', text: 'Codenames' }],
                cells: [
                  ['4–8+'],
                  ['No'],
                  ['No elimination'],
                  ['Team word-association clues without bluffing (not a hidden-traitor game)'],
                ],
              },
            ],
          },
          {
            kind: 'note',
            parts: ['Not affiliated with any other game or publisher listed above.'],
          },
        ],
      },
      {
        id: 'pick-by-table',
        heading: 'How to pick the right game for your group',
        blocks: [
          {
            kind: 'ul',
            items: [
              [
                { kind: 'strong', text: 'Want classic Mafia without a human moderator?' },
                ' Use ',
                { kind: 'link', label: 'Trust Issues', href: '/' },
                ' (our own free iPhone app) for full multi-round Werewolf, or grab ',
                { kind: 'strong', text: 'One Night Ultimate Werewolf' },
                ' if you only want a single 10-minute puzzle.',
              ],
              [
                { kind: 'strong', text: 'Hate early player elimination?' },
                ' Pick ',
                { kind: 'strong', text: 'The Resistance: Avalon' },
                ' for tight deduction, ',
                { kind: 'strong', text: 'One Night Ultimate Werewolf' },
                ' for brisk chaos, or ',
                { kind: 'strong', text: 'Blood on the Clocktower' },
                ' if you have a volunteer Storyteller and want eliminated players to stay fully involved.',
              ],
              [
                { kind: 'strong', text: 'Small group (3–6 players)?' },
                ' Classic ',
                { kind: 'link', label: 'Mafia', href: '/how-to-play-mafia/' },
                ' feels cramped below 7. Try ',
                { kind: 'strong', text: 'Spyfall' },
                ', ',
                { kind: 'strong', text: 'One Night Ultimate Werewolf' },
                ', or ',
                { kind: 'link', label: 'Trust Issues', href: '/' },
                ' (works from 4 players up).',
              ],
              [
                { kind: 'strong', text: 'Huge party (15–30 players)?' },
                ' Run classic ',
                { kind: 'link', label: 'Werewolf', href: '/werewolf-rules/' },
                ' in a big circle, ',
                { kind: 'strong', text: 'Blood on the Clocktower' },
                ' (up to 20 with Travellers), or ',
                { kind: 'strong', text: 'Two Rooms and a Boom' },
                ' if you have two adjoining rooms.',
              ],
              [
                { kind: 'strong', text: 'Someone at the table hates lying?' },
                ' Pull out ',
                { kind: 'strong', text: 'Codenames' },
                ' — all the sweaty table tension and clever clues, zero hidden traitors.',
              ],
            ],
          },
        ],
      },
      {
        id: 'closer-look',
        heading: 'A closer look at each game',
        blocks: [
          {
            kind: 'ul',
            items: [
              [
                { kind: 'link', label: 'Werewolf', href: '/werewolf-rules/' },
                ' (classic): Andrew Plotkin’s 1997 re-theme of Mafia. Zero-gear, great for big groups (~7–16+) sitting in a circle, as long as one person is happy moderating.',
              ],
              [
                { kind: 'link', label: 'Trust Issues', href: '/' },
                ' (our own iPhone app): Full disclosure — this is the app we make. Built for 4+ players (best 5–10) on iOS 17+, free with no ads. Your iPhone narrates the night so nobody sits out; play offline pass-and-play on one phone or join remote rooms with a 5-character code, where eliminated players get a ghost view.',
              ],
              [
                { kind: 'strong', text: 'One Night Ultimate Werewolf (Bezier Games):' },
                ' 3–10 players, no elimination, and a free companion app runs the night. Roles can swap in the dark, so you might not even finish the night on the team you started on — turning the 5-minute discussion into a frantic logic puzzle.',
              ],
              [
                { kind: 'strong', text: 'The Resistance: Avalon (Indie Boards & Cards):' },
                ' 5–10 players, no moderator, no elimination. Instead of voting players out, the table votes on teams to send on five quests. Every vote is public information, making it a favorite for groups who love pure deduction.',
              ],
              [
                { kind: 'strong', text: 'Secret Hitler:' },
                ' 5–10 players, no moderator, elimination only in the late game. Players elect a President and Chancellor each round to pass policies from a hidden deck, creating loud arguments over whether someone got unlucky or intentionally sabotaged the draw.',
              ],
              [
                { kind: 'strong', text: 'Blood on the Clocktower (The Pandemonium Institute):' },
                ' 5–20 players (5–15 standard, up to 20 with Travellers) with a dedicated Storyteller. Every player gets a unique ability, and eliminated players stay in the conversation and keep one final “ghost vote” for the rest of the game.',
              ],
              [
                { kind: 'strong', text: 'Spyfall (Hobby World / Cryptozoic):' },
                ' 3–8 players, no moderator, no elimination. Everyone except the Spy gets the same secret location card. Take turns asking sneaky questions to expose the Spy without giving away the location.',
              ],
              [
                { kind: 'strong', text: 'Two Rooms and a Boom (Tuesday Knight Games):' },
                ' 6–30 players, no moderator, no elimination. Split into two rooms, trade hostages over timed rounds, and try to keep the President and the Bomber apart (or together, depending on your team).',
              ],
              [
                { kind: 'strong', text: 'Codenames (Czech Games Edition):' },
                ' 4–8+ players, no moderator, no elimination. To be crystal clear, Codenames is a ',
                { kind: 'strong', text: 'team word-association game, not a hidden-traitor game' },
                ' — we include it because it delivers the same tense, table-wide reading of your friends when half the room is tired of bluffing.',
              ],
            ],
          },
        ],
      },
    ],
    faq: [
      {
        id: 'like-mafia-no-moderator',
        q: 'What is the best game like Mafia with no moderator?',
        a: [
          'For classic multi-round Werewolf/Mafia where everyone plays, our free iPhone app ',
          { kind: 'link', label: 'Trust Issues', href: '/' },
          ' lets your phone run the night. For tabletop boxes with no moderator, One Night Ultimate Werewolf uses a free companion app for 10-minute rounds, while The Resistance: Avalon and Secret Hitler need no moderator at all.',
        ],
      },
      {
        id: 'like-mafia-no-elimination',
        q: 'Which games like Mafia have no player elimination?',
        a: [
          'One Night Ultimate Werewolf, The Resistance: Avalon, Spyfall, Two Rooms and a Boom, and Codenames all keep every player active until the end of the round. Blood on the Clocktower does eliminate players, but dead players keep talking and hold one final “ghost vote.”',
        ],
      },
      {
        id: 'like-mafia-4-players',
        q: 'What games like Mafia work well with 4 or 5 players?',
        a: [
          'Spyfall (3–8), One Night Ultimate Werewolf (3–10), and ',
          { kind: 'link', label: 'Trust Issues', href: '/' },
          ' (4+ players) all play smoothly at 4–5 people. Once you hit 5 players, The Resistance: Avalon, Secret Hitler, and Blood on the Clocktower also open up.',
        ],
      },
      {
        id: 'like-mafia-remote',
        q: 'Which games like Mafia work over a video call or remotely?',
        a: [
          'Games where players can hold private roles on their own screens work best over Zoom, FaceTime, or Discord. ',
          { kind: 'link', label: 'Trust Issues', href: '/' },
          ' runs online rooms with a 5-character code so remote iPhone players can hop on a voice or video call for day debates while the app handles private night actions.',
        ],
      },
    ],
    relatedSlugs: ['how-to-play-mafia', 'werewolf-rules'],
    cta: {
      heading: 'Want classic Mafia/Werewolf on your phone tonight?',
      narrator: 'One room code. Zero human moderators.',
      body: [
        'Trust Issues is free on iPhone (iOS 17+, 4+ players). Play offline with one phone passed around or join a room from anywhere.',
      ],
    },
  },
];

export const GUIDE_BY_SLUG = new Map<string, Guide>(GUIDES.map((g) => [g.slug, g]));
