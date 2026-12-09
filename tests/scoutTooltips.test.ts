import { describe, expect, it } from 'vitest';
import { config as gameConfig } from '../src/content/config';
import { nodeLabel, placeGains, placeRisks, scoutLine } from '../src/ui/format';

describe('scout tooltips (spec 0064)', () => {
  it('gives every kind of place a scout line and something it pays', () => {
    for (const kind of Object.keys(nodeLabel)) {
      expect(scoutLine(kind, gameConfig).length, kind).toBeGreaterThan(10);
      expect(placeGains[kind]?.length, kind).toBeGreaterThan(0);
    }
  });
  it('takes its counts from the config', () => {
    const more = {
      ...gameConfig,
      places: {
        ...gameConfig.places,
        treasure: { ...gameConfig.places.treasure, choices: 7 },
        siege: { ...gameConfig.places.siege, prizeGold: 77 },
      },
    };
    expect(scoutLine('treasure', more)).toContain('7');
    expect(scoutLine('siege', more)).toContain('77 gold');
  });
  it('says what losing the boss costs as the config sets it', () => {
    const retry = {
      ...gameConfig,
      run: { ...gameConfig.run, loss: { ...gameConfig.run.loss, boss: 'retry' as const } },
    };
    expect(placeRisks('boss', gameConfig)).toEqual(
      gameConfig.run.loss.boss === 'endRun' ? ['The run'] : ['Health'],
    );
    expect(placeRisks('boss', retry)).toEqual(['Health']);
  });
});
