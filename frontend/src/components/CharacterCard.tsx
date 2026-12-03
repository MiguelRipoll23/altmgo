'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { formatNumber } from './DataDisplay';
import { CharacterAddressEditor } from './CharacterAddressEditor';
import { Badge } from './ui/badge';
import { MaximumLevel, characterLevelProgress, characterTitle, isClientTitle } from '../lib/game';

/** One of the caller's own characters, as the game would draw it. */
export type OwnedCharacter = {
  id: number;
  name: string;
  rank: number;
  experience: number;
  totalRewards: number;
  comment: string;
  lastSeenAt: string | null;
  publicAddress: string | null;
  clan: { name: string; rank: number } | null;
};

/**
 * One character as a card in the news panel's palette: a slate header with the
 * level and experience, a dark body with the name, the level bar, the title and
 * the reward total, and the external address set along its foot.
 *
 * The card is at rest in the news colours and takes the orange accent only while
 * it is hovered or focused — the border, the header, the name, the bar and the
 * link line all turn at once, from the card's `group`. The whole card links to the
 * character, and the address editor sits below the link so typing in it never
 * opens the character.
 */
export function CharacterCard({
  character,
  onChanged,
}: {
  character: OwnedCharacter;
  onChanged: () => void;
}) {
  const { level } = characterLevelProgress(character.experience);

  return (
    <li className="group flex min-w-0 flex-col border border-white/15 bg-[#2c3537] shadow-[0_12px_30px_rgba(0,0,0,0.35)] transition-colors duration-200 hover:border-mgo-orange">
      <Link
        href={`/dashboard/characters/${character.id}`}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <header className="flex min-w-0 items-center gap-3 bg-[#5d7b80] px-3 py-1 text-white transition-colors duration-200 group-hover:bg-mgo-orange">
          <span className="shrink-0 bg-[#86a9ad] px-2 font-display text-sm font-extrabold tabular-nums text-[#0d1416] transition-colors duration-200 group-hover:bg-mgo-orange-bright">
            Lv {formatNumber(level)}
          </span>
          {character.clan === null ? (
            <span className="truncate font-display text-xs font-extrabold uppercase tracking-[0.12em] text-white/90">
              Character
            </span>
          ) : (
            // A clan names itself, so its name keeps the case its owner wrote it in.
            <span className="truncate text-sm text-white/90">{character.clan.name}</span>
          )}
          <span className="ml-auto shrink-0 font-display text-sm font-bold tabular-nums tracking-wider">
            {formatNumber(character.experience)} exp
          </span>
        </header>

        <div className="flex flex-1 flex-col gap-3 px-4 py-3">
          <h2 className="min-w-0 truncate text-xl font-semibold leading-tight text-[#e8eeee] transition-colors duration-200 group-hover:text-mgo-orange sm:text-2xl">
            {character.name}
          </h2>

          <LevelBar experience={character.experience} />

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base">
            <CharacterTitleCell rank={character.rank} />
            <span className="tabular-nums text-[#e8eeee]/70">
              {formatNumber(character.totalRewards)} rewards
            </span>
          </div>

          <span className="mt-auto inline-flex items-center gap-1 pt-1 font-label text-sm uppercase tracking-[0.14em] text-mgo-teal transition-colors duration-200 group-hover:text-mgo-orange">
            See the character
            <ChevronRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </Link>

      <div className="border-t border-white/15 bg-[#263032] px-4 py-3">
        <CharacterAddressEditor
          characterId={character.id}
          address={character.publicAddress}
          onChanged={onChanged}
        />
      </div>
    </li>
  );
}

/**
 * The level bar a card carries: the one figure on it that reads as progress rather
 * than as a fact. It is a slate track with a slate fill, turning orange with the
 * card.
 */
function LevelBar({ experience }: { experience: number }) {
  const { level, ratio } = characterLevelProgress(experience);

  return (
    <div
      role="meter"
      aria-valuenow={level}
      aria-valuemin={0}
      aria-valuemax={MaximumLevel}
      aria-label="Level"
      className="h-1.5 w-full overflow-hidden bg-black/40"
    >
      <div
        className="h-full bg-[#86a9ad] transition-[width,background-color] duration-300 group-hover:bg-mgo-orange"
        style={{ width: `${Math.round(ratio * 100)}%` }}
      />
    </div>
  );
}

/**
 * A character's title, drawn as the animal the client draws.
 *
 * A rank past the client's own table is shown as a muted figure beside the name
 * rather than as a badge, because the client has no badge for it: the title is
 * real and it is latched, it is simply one the client cannot draw, and a page that
 * dressed it as a title the game shows would be claiming something the game does
 * not do.
 */
export function CharacterTitleCell({ rank }: { rank: number }) {
  if (rank === 0) {
    return <span className="text-[#e8eeee]/60">No title</span>;
  }

  return (
    <span className="flex items-center gap-2">
      <span className={isClientTitle(rank) ? 'text-[#e8eeee]' : 'text-[#e8eeee]/60'}>
        {characterTitle(rank)}
      </span>
      {isClientTitle(rank) ? null : <Badge variant="secondary">not drawn by the client</Badge>}
    </span>
  );
}
