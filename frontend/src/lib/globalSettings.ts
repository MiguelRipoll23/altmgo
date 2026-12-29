/** One setting of the whole game, as the game server states it. */
export type GlobalSetting = {
  name: string;
  enabled: boolean;
  enabledByDefault: boolean;
  updatedAt: string | null;
};

/** What `/api/admin/global-settings` answers, to a read and to a save. */
export type GlobalSettingList = { settings: GlobalSetting[] };

/** How the page words a setting. */
export type GlobalSettingDescription = {
  name: string;
  label: string;
  hint: string;
  /** The setting this one does nothing without. */
  requires?: string;
};

/** The settings in the groups the page draws them in. */
export const GlobalSettingGroups: { title: string; settings: GlobalSettingDescription[] }[] = [
  {
    title: 'Weapons',
    settings: [
      {
        name: 'patriotForEveryone',
        label: 'Patriot for everyone',
        hint: 'Every player can use the Patriot, unless the room restricts it.',
      },
      {
        name: 'patriot',
        label: 'Patriot',
        hint: 'Lists the Patriot in the weapon restrictions of a room. On its own it gives nobody the weapon: turn on Patriot for everyone too.',
      },
    ],
  },
  {
    title: 'Rooms',
    settings: [
      {
        name: 'lockOnOption',
        label: 'Lock On option',
        hint: 'Hosts can turn Lock On (AUTO AIM) on or off. While this is off, lock on is always enabled.',
      },
      {
        name: 'quickJoin',
        label: 'Quick-Join',
        hint: 'Shows Quick-Join a Game in the lobby and Allow Quick-Join in the room settings.',
      },
      {
        name: 'iceboundInferno',
        label: 'Icebound Inferno',
        hint: 'Offers the map. While this is off, map lists skip it or show “????”.',
      },
    ],
  },
  {
    title: 'Rewards and rankings',
    settings: [
      {
        name: 'rewardPoints',
        label: 'Reward points',
        hint: 'Shows the REWARDS counter, the Reward Shop, the Reward Ranking, the longer clan card and face paint.',
      },
      {
        name: 'rewardShop',
        label: 'Reward Shop',
        hint: 'Shows the shop in the lobby menu. Needs reward points.',
        requires: 'rewardPoints',
      },
      {
        name: 'gradePointRanking',
        label: 'Clan Grade Point Ranking',
        hint: 'While this is off, the ranking says that nothing has been tabulated yet.',
      },
    ],
  },
  {
    title: 'Events and lobby',
    settings: [
      {
        name: 'tournamentListChart',
        label: 'Chart in the tournament list',
        hint: 'Shows Tournament Chart in the menu of the tournament list.',
      },
      {
        name: 'eventTeamChart',
        label: 'Chart in the team menu',
        hint: 'Shows Tournament Chart in the team menu of an event.',
      },
      {
        name: 'mgoEyes',
        label: 'MGO EYES',
        hint: 'Shows the developers’ column in the lobby menu.',
      },
    ],
  },
];
