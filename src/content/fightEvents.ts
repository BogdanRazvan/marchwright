/** What each fight event says when it opens (spec 0095). The numbers come from config, never from here. */
export interface FightEventText {
  readonly title: string;
  readonly story: string;
}

export const FIGHT_EVENT_TEXT: Readonly<Record<'traveler' | 'storm' | 'wind' | 'rain', FightEventText>> = {
  traveler: {
    title: 'A traveler on the road',
    story:
      'A lone sellsword sits on a milestone, sharpening his blade, and watches both lines form. "I fight for whoever pays," he says. "And if nobody does, I fight for the other side."',
  },
  storm: {
    title: 'Lightning storm',
    story:
      'Black clouds roll in over the field and the air tastes of iron. The bolts care nothing for banners: they strike friend and foe alike.',
  },
  wind: {
    title: 'Gale',
    story:
      'A howling wind sweeps the plain, tearing at cloaks and banners. Every step forward is a fight of its own.',
  },
  rain: {
    title: 'Heavy rain',
    story: 'The sky opens. Bowstrings go slack and arrows wobble and fall short in the downpour.',
  },
};
