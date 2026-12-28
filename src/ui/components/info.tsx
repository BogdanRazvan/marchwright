import {
  addMods,
  atLevel,
  buildTree,
  describe,
  rarityName as coreRarityName,
  intoTree,
  previewStats,
  traitLevel,
  traitsOf,
  type AbilityDef,
  type ActiveTrait,
  type BattleStyle,
  type BossSkill,
  type IntoTree,
  type ItemDef,
  type ItemId,
  type RecipeTree,
  type StatMods,
  type TraitId,
  type UnitDef,
  type UnitId,
} from '../../core';
import { MarkedText, SkillText } from './SkillText';
import { useEffect, useRef, type ReactNode } from 'react';
import { assetUrl } from '../../assets/manifest';
import { spellLook, type Delivery } from '../../art/spellLook';
import { unitStage } from '../../render3d/unitStage';
import { attachSprite, hasSprite } from '../spriteStage';
import type { SpriteRole } from '../../art/sprites/types';
import { WOLF_FORMS } from '../../art/sprites/units/moonbound';
import { holdUnit } from '../hold';
import {
  attackNote,
  formatMods,
  neverAttacks,
  statLines,
  styleHint,
  styleLabel,
  thresholdLabel,
} from '../format';
import { skillKind } from '../skillKind';
import { gameCtx as ctx, useGame } from '../store';
import { parentsOf, useHoverLine } from '../hoverLine';
import { factionColors, rarityColors, tierColors, tierNames } from '../theme';
import { Gold } from './Icon';
import { PassiveTag } from './PassiveTag';
import { Tip } from './Tip';

// ---------- small visual atoms ----------

type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;

export const rarityColor = (level: number): string =>
  rarityColors[level - 1] ?? rarityColors[rarityColors.length - 1] ?? '#9c9282';

export const rarityName = (rarity: number): string => coreRarityName(ctx.config, rarity);

/**
 * The character figure alone: the unit's pixel sprite (or, for a unit not drawn yet, its 3D model) on
 * a transparent background, feet at the bottom, idling (or a still with `animate={false}`).
 */
export function UnitFigure({
  def,
  size = 120,
  className,
  animate = true,
  role,
  wolf = false,
  wide = 1,
  snug = false,
  atOnce = false,
}: {
  def: UnitId;
  size?: number;
  className?: string;
  animate?: boolean;
  /** A sprite animation looped instead of idle (3D model figures idle). */
  role?: SpriteRole;
  /** Its werewolf (spec 0120), when it has one. */
  wolf?: boolean;
  /** The canvas's width in box widths: above 1 it runs past the sides, so a held out whip does not halve its unit's size. */
  wide?: number;
  /** A figure too big for its canvas shrinks only as far as it needs, not to half its size. */
  snug?: boolean;
  /** Draw a still right away instead of in the background: for a short list, like a library page. */
  atOnce?: boolean;
}) {
  const d = ctx.content.db.units[def];
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !d) return;
    // Drawn units show their pixel sprite, as in battle; the rest keep the 3D model.
    if (hasSprite(d.id)) {
      const form = wolf ? WOLF_FORMS[d.id] : undefined;
      const fig = attachSprite(el, d.id, {
        animate,
        snug,
        atOnce,
        ...(role ? { role } : {}),
        // A wolf holds no raised weapon: show all of it, head too (the Moon Colossus is twice as tall).
        ...(form ? { def: form, whole: true } : {}),
      });
      return () => fig.dispose();
    }
    return unitStage.attach(el, d, { animate });
  }, [d, animate, role, wolf, snug, atOnce]);
  return (
    <canvas
      ref={ref}
      className={`figure ${wide > 1 ? 'wide' : ''} ${className ?? ''}`}
      style={{ '--fig': `${size}px`, '--wide': wide } as CSSVars}
      role="img"
      aria-label={wolf ? `${d?.name ?? def}, as a wolf` : (d?.name ?? def)}
    />
  );
}

/**
 * A unit as a small standing figure on a faction-tinted ground, with a rarity ring at its feet.
 * Used wherever a unit appears in a list (draft picks, rest, summary, evolution).
 */
export function UnitPortrait({
  def,
  size = 72,
  animate = true,
  wolf = false,
  atOnce = false,
}: {
  def: UnitId;
  size?: number;
  animate?: boolean;
  wolf?: boolean;
  atOnce?: boolean;
}) {
  const d = ctx.content.db.units[def];
  const style: CSSVars = {
    width: size,
    height: size,
    '--fc': d ? (factionColors[d.faction] ?? '#8f8a80') : '#8f8a80',
    '--rc': rarityColor(d?.rarity ?? 1),
  };
  return (
    <span className={`portrait r${d?.rarity ?? 1}`} style={style}>
      <UnitFigure def={def} size={size} animate={animate} wolf={wolf} atOnce={atOnce} />
    </span>
  );
}

export function ItemIcon({ id, size = 40, tip = true }: { id: ItemId; size?: number; tip?: boolean }) {
  const it = ctx.content.db.items[id];
  const img = (
    <img
      className={`item-icon t${it?.tier ?? 1}`}
      src={assetUrl('item', id)}
      width={size}
      height={size}
      alt={it?.name ?? id}
      draggable={false}
    />
  );
  return tip ? <Tip content={<ItemTooltip id={id} />}>{img}</Tip> : img;
}

/** The items a unit carries, as a small row of icons with tooltips (spec 0092); nothing when it has none. */
export function CarriedItems({ items, size = 22 }: { items: readonly ItemId[]; size?: number }) {
  if (items.length === 0) return null;
  return (
    <span
      className="carried-items"
      aria-label={`Carries ${items.map((i) => ctx.content.db.items[i]?.name ?? i).join(', ')}`}
    >
      {items.map((it, k) => (
        <ItemIcon key={k} id={it} size={size} />
      ))}
    </span>
  );
}

export function TraitBadge({ id, size = 22 }: { id: TraitId; size?: number }) {
  const t = ctx.content.db.traits[id];
  const color = factionColors[id];
  return (
    <span
      className={`trait-badge ${t?.kind ?? ''}`}
      style={color ? ({ '--tc': color } as CSSVars) : undefined}
    >
      <img src={assetUrl('trait', id)} width={size} height={size} alt="" draggable={false} />
      {t?.name ?? id}
    </span>
  );
}

/**
 * A unit's battle styles as tags, in the order its file lists them; hover one for what it means.
 * `tip={false}` inside a floating tooltip: a Tip there would close that tooltip when it unmounts.
 */
export function StyleTags({ styles, tip = true }: { styles: readonly BattleStyle[]; tip?: boolean }) {
  return (
    <span className="style-tags">
      {styles.map((s) => {
        const tag = (
          <span key={s} className="style-tag">
            {styleLabel[s]}
          </span>
        );
        if (!tip) return tag;
        const hint = (
          <div className="tt">
            <div className="tt-title">{styleLabel[s]}</div>
            <div>{styleHint[s]}</div>
          </div>
        );
        return (
          <Tip key={s} content={hint}>
            {tag}
          </Tip>
        );
      })}
    </span>
  );
}

/** Star marks on a unit chip: none at 1 star, one star per star from 2 up. */
export function StarPips({ def }: { def: UnitId }) {
  const d = ctx.content.db.units[def];
  if (!d || d.stars <= 1) return null;
  return (
    <span className="chip-pips" aria-label={`${d.stars} stars`}>
      {'★'.repeat(d.stars)}
    </span>
  );
}

/** How many times a unit has evolved, plus one: ★ to ★★★★. */
export function StarTag({ stars }: { stars: number }) {
  return (
    <span className="star-tag" aria-label={`${stars} star${stars === 1 ? '' : 's'}`} title={`${stars} star`}>
      {'★'.repeat(stars)}
    </span>
  );
}

/** How likely a unit is to be offered: Common, Rare, Unique, Legendary. */
export function RarityTag({ level }: { level: number }) {
  return (
    <span className={`rarity-tag r${level}`} style={{ '--rc': rarityColor(level) } as CSSVars}>
      {rarityName(level)}
    </span>
  );
}

// ---------- tooltips ----------

export function UnitTooltip({
  def,
  items = [],
  bonus = {},
  fights = bonus,
  traits = [],
  inline = false,
  lineage,
  listItems = true,
  wolf = false,
  god,
}: {
  def: UnitId;
  /** The god that chose it (spec 0173). */
  god?: TraitId | undefined;
  items?: readonly ItemId[];
  bonus?: StatMods;
  /** All it fights with, when that is more than `bonus`: a wound, blessings, the warlord (`battleBonus`). */
  fights?: StatMods;
  traits?: readonly ActiveTrait[];
  /** Shown in the page (the library), not in a floating tooltip: its style tags get their hints. */
  inline?: boolean;
  /** Where it comes from and goes (the library): a band between the name and the stats. */
  lineage?: ReactNode;
  /** False when the caller lists the items itself (the prep card, with Unequip buttons). */
  listItems?: boolean;
  /** Its wolf form (spec 0120, the library): wolf stats, in reach, and how it turns. */
  wolf?: boolean;
}) {
  const d = ctx.content.db.units[def];
  if (!d) return <div>Unknown unit</div>;
  const w = wolf ? d.passive?.wolf : undefined;
  // A wolf casts its line's wolf skill (spec 0121); the man's view names it below his own.
  const wolfSkill = d.passive?.wolf?.ability ? ctx.content.db.abilities[d.passive.wolf.ability] : undefined;
  const ab = (w && wolfSkill) || ctx.content.db.abilities[d.ability];
  const base = previewStats(
    ctx.content,
    ctx.config,
    def,
    items,
    w ? addMods(fights, w.stats) : fights,
    traits,
  );
  // A wolf fights in reach (as `recompute` sets it in battle).
  const s = base && w ? { ...base, range: 1, minRange: 0 } : base;
  const bonusLines = formatMods(bonus);
  return (
    <div className="tt tt-unit">
      <div className="tt-unit-head">
        <UnitPortrait def={def} size={64} animate={false} />
        <div className="tt-unit-id">
          <div className="tt-head">
            <span className="tt-title">{d.name}</span>
            <RarityTag level={d.rarity} />
            <StarTag stars={d.stars} />
            {d.stars === 1 && <span className="tt-cost">Cost {d.cost}</span>}
          </div>
          <div className="tt-row">
            <TraitBadge id={d.faction} /> {d.class && <TraitBadge id={d.class} />}{' '}
            {god && <TraitBadge id={god} />} <StyleTags styles={d.styles} tip={inline} />
          </div>
        </div>
      </div>
      {lineage ?? <UnitLine def={def} />}
      {w && (
        <div className="tt-ability tt-wolf">
          <b className="tt-ability-name">
            Wolf form <span className="dim small">the stats below are the wolf's</span>
          </b>
          <div className="small">
            <MarkedText
              line={`Turns wolf once a fight, under ${w.atPct}% health, or when the moon rises (3 or more Moonbound), and [heal:heals ${Math.round(atLevel(w.healPct, d.stars))}%] of its health. As a wolf: ${[...formatMods(w.stats).map((m) => `[buff:${m}]`), 'range 1'].join(', ')}.`}
            />
          </div>
        </div>
      )}
      {s && (
        <div className="stat-grid">
          {statLines(s, ctx.config.battle.attackTempo, ctx.config.battle.damageSpread, neverAttacks(d)).map(
            (l) => (
              <div key={l.label}>
                <span className="dim">{l.label}</span>{' '}
                {/* The attack in its damage colour (spec 0054): red physical, purple magic, white pure. */}
                {l.label === 'Attack' ? (
                  <span className={`dmg-stat dmg-${d.attackDamageType ?? 'physical'}`}>{l.value}</span>
                ) : (
                  l.value
                )}
              </div>
            ),
          )}
        </div>
      )}
      {s && !neverAttacks(d) && attackNote(d.attackShape, s.minRange, d.attackDamageType) && (
        <div className="tt-ability small">{attackNote(d.attackShape, s.minRange, d.attackDamageType)}</div>
      )}
      {d.passive && (
        <div className="tt-ability tt-passive">
          <b className="tt-ability-name">
            {d.passive.name} <PassiveTag passive={d.passive} />
          </b>
          <SkillText
            line={describe(d.passive.description, d.passive, 'triggers', {
              level: d.stars,
              ailments: ctx.config.ailments,
            })}
          />
        </div>
      )}
      {ab && (d.stats.maxMana > 0 || ab.everyAttacks !== undefined) && (
        <div className="tt-ability">
          <b className="tt-ability-name">
            {ab.name} <SpellTag ability={ab} faction={d.faction} />
          </b>
          <SkillText
            line={describe(ab.description, ab, 'ability', {
              level: d.stars,
              ailments: ctx.config.ailments,
            })}
          />
          {!w && wolfSkill && !inline && (
            <div className="dim small">
              As a wolf, {d.name} casts {wolfSkill.name} instead.
            </div>
          )}
        </div>
      )}
      {d.bossSkills && <HiddenSkills def={d} />}
      {inline && !w && d.passive?.wolf && (
        <div className="tt-ability tt-werewolf">
          <div className="tt-werewolf-head">
            <UnitPortrait def={def} size={64} animate={false} wolf />
            <div>
              <b className="tt-ability-name">
                Werewolf <span className="dim small">the other form</span>
              </b>
              <div className="small">
                <MarkedText
                  line={`Turns once a fight, under ${d.passive.wolf.atPct}% health or when the moon rises (3 or more Moonbound), and [heal:heals ${Math.round(atLevel(d.passive.wolf.healPct, d.stars))}%]. As a wolf: ${[...formatMods(d.passive.wolf.stats).map((m) => `[buff:${m}]`), 'melee, range 1'].join(', ')}.`}
                />
              </div>
            </div>
          </div>
          {wolfSkill && (
            <>
              <b className="tt-ability-name">
                {wolfSkill.name} <SpellTag ability={wolfSkill} faction={d.faction} />{' '}
                <span className="dim small">wolf skill</span>
              </b>
              <SkillText
                line={describe(wolfSkill.description, wolfSkill, 'ability', {
                  level: d.stars,
                  ailments: ctx.config.ailments,
                })}
              />
            </>
          )}
        </div>
      )}
      {[d.faction, d.class, god].map(
        (id) => id && <TraitNote key={id} id={id} count={traits.find((t) => t.trait === id)?.count ?? 0} />,
      )}
      {listItems && items.length > 0 && (
        <div className="tt-row">
          {items.map((i, k) => (
            <span key={k} className="tt-item">
              <ItemIcon id={i} size={22} tip={false} /> {ctx.content.db.items[i]?.name}
            </span>
          ))}
        </div>
      )}
      {bonusLines.length > 0 && <div className="dim small">Permanent: {bonusLines.join(', ')}</div>}
    </div>
  );
}

/**
 * An act boss's skills (spec 0153): only that they are hidden, until one is used in the fight on screen
 * (`used`), which then reads like any skill.
 */
export function HiddenSkills({ def, used = [] }: { def: UnitDef; used?: readonly BossSkill[] }) {
  // How many skills a boss brings depends on the run's trial (spec 0162).
  const phases = useGame((g) => g.ctx.config.battle.bossPhasesPct.length);
  const shrugs = useGame((g) => Math.round(100 * (1 - g.ctx.config.battle.bossDebuffMult)));
  const left = phases + 1 - used.length;
  const hidden = used.length
    ? `${left} more skill${left === 1 ? '' : 's'} still hidden.`
    : ctx.content.db.abilities[def.ability]?.description;
  return (
    <>
      {used.map((k) => (
        <div key={k.id} className="tt-ability">
          <b className="tt-ability-name">
            {k.name} <SpellTag ability={k} faction={def.faction} />
          </b>
          <SkillText
            line={describe(k.description, k, 'ability', { level: def.stars, ailments: ctx.config.ailments })}
          />
          <div className="dim small">
            <MarkedText line={`Every [time:${k.everySec}s].`} />
          </div>
        </div>
      ))}
      {left > 0 && <div className="tt-ability dim">{hidden}</div>}
      <div className="tt-ability dim">
        Boss: stuns, roots, sleep, silence and stat cuts are {shrugs}% weaker on it. It can’t be taunted,
        pushed, pulled or made to switch sides. Burn, frost, poison, bleed and hex work in full.
      </div>
    </>
  );
}

/** A unit's faction or class trait in its tooltip: what each count of it does, the reached one lit. */
function TraitNote({ id, count }: { id: TraitId; count: number }) {
  const t = ctx.content.db.traits[id];
  if (!t) return null;
  const level = traitLevel(t, count);
  return (
    <div className="tt-ability tt-trait">
      <b className="tt-ability-name">
        {t.name} <span className="dim small">{t.kind}</span>
      </b>
      {t.thresholds.map((th, i) => (
        <div key={th.count} className={`threshold small ${level === i ? 'active' : ''}`}>
          <b>({thresholdLabel(th)})</b>{' '}
          <MarkedText
            line={describe(th.description, th, 'triggers', { level: 1, ailments: ctx.config.ailments })}
          />
        </div>
      ))}
    </div>
  );
}

/** A unit's downgrade (what it evolves from) and upgrades (what it evolves into), by name. */
function UnitLine({ def }: { def: UnitId }) {
  const d = ctx.content.db.units[def];
  if (!d || d.pool === 'enemy') return null;
  const name = (id: UnitId): string => ctx.content.db.units[id]?.name ?? id;
  const from = parentsOf(ctx.content, def);
  if (from.length === 0 && d.evolvesInto.length === 0) return null;
  return (
    <div className="tt-line small">
      {from.length > 0 && (
        <div>
          <span className="dim">Evolves from</span> {from.map(name).join(' or ')}
        </div>
      )}
      {d.evolvesInto.length > 0 && (
        <div>
          <span className="dim">Evolves into</span> {d.evolvesInto.map(name).join(' or ')}
        </div>
      )}
    </div>
  );
}

/** Its tier's name; a relic (spec 0153) says so instead. */
const itemKind = (it: ItemDef): string =>
  it.relic ? 'Relic' : it.tier === 1 ? 'Component' : (tierNames[it.tier - 1] ?? `Tier ${it.tier}`);

export function ItemTooltip({
  id,
  recipes = true,
}: {
  id: ItemId;
  /** Show what it builds from and into; off where items never combine (the Fighting Pit). */
  recipes?: boolean;
}) {
  const it = ctx.content.db.items[id];
  if (!it) return <div>Unknown item</div>;
  const mods = formatMods(it.stats);
  const text = describe(it.description, it, 'triggers', {
    level: 1,
    ailments: ctx.config.ailments,
  });
  return (
    <div className="tt">
      <div className="tt-head">
        <span className="tt-title">{it.name}</span>
        <span className="tier" style={{ color: tierColors[it.tier - 1] }}>
          {itemKind(it)}
        </span>
      </div>
      {mods.length > 0 && (
        <ul className="mods">
          {mods.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {it.tier > 1 && (
        <div className="tt-effect">
          <MarkedText line={text} />
        </div>
      )}
      {recipes && <RecipeChain id={id} />}
    </div>
  );
}

/** An item laid out inline with spans only (fits inside a button): icon, name, tier, stats and effect. */
export function ItemFacts({ id }: { id: ItemId }) {
  const it = ctx.content.db.items[id];
  if (!it) return null;
  const mods = formatMods(it.stats);
  const text = describe(it.description, it, 'triggers', {
    level: 1,
    ailments: ctx.config.ailments,
  });
  return (
    <span className="item-facts">
      <span className="item-facts-head">
        <ItemIcon id={id} size={44} />
        <span className="item-facts-id">
          <b>{it.name}</b>
          <span className="tier" style={{ color: tierColors[it.tier - 1] }}>
            {itemKind(it)}
          </span>
        </span>
      </span>
      {mods.map((m) => (
        <span key={m} className="item-facts-mod">
          {m}
        </span>
      ))}
      {it.tier > 1 && (
        <span className="item-facts-effect">
          <MarkedText line={text} />
        </span>
      )}
    </span>
  );
}

/** Both directions of the recipe chain, as small trees. Scales to any number of tiers. */
export function RecipeChain({ id, depth = 2 }: { id: ItemId; depth?: number }) {
  const from = buildTree(ctx.content, id);
  const into = intoTree(ctx.content, id);
  return (
    <div className="chain">
      {from.from && (
        <div>
          <div className="dim small">Built from</div>
          <FromTree tree={from} />
        </div>
      )}
      {into.length > 0 && (
        <div>
          <div className="dim small">Builds into</div>
          <IntoList nodes={into} depth={depth} />
        </div>
      )}
    </div>
  );
}

function FromTree({ tree }: { tree: RecipeTree }) {
  if (!tree.from) return null;
  return (
    <div className="from-tree">
      {tree.from.map((child, i) => (
        <div key={i} className="from-node">
          <ItemIcon id={child.item} size={24} tip={false} />
          <span>{ctx.content.db.items[child.item]?.name}</span>
          <FromTree tree={child} />
        </div>
      ))}
    </div>
  );
}

function IntoList({ nodes, depth }: { nodes: readonly IntoTree[]; depth: number }) {
  return (
    <div className="into-list">
      {nodes.map((n) => (
        <div key={`${n.others.join('+')}-${n.output}`} className="into-node">
          <span className="into-line">
            <span className="dim">+</span>
            {n.others.map((o, k) => (
              <ItemIcon key={k} id={o} size={20} tip={false} />
            ))}
            <span className="dim">→</span>
            <ItemIcon id={n.output} size={22} tip={false} />
            <span>{ctx.content.db.items[n.output]?.name}</span>
          </span>
          {depth > 1 && n.then.length > 0 && <IntoList nodes={n.then} depth={depth - 1} />}
        </div>
      ))}
    </div>
  );
}

/** `most`: the most of this trait the run can field; tiers past it are left out. */
export function TraitTooltip({
  id,
  count = 0,
  most = Infinity,
}: {
  id: TraitId;
  count?: number;
  most?: number;
}) {
  const t = ctx.content.db.traits[id];
  if (!t) return <div>Unknown trait</div>;
  const members = Object.values(ctx.content.db.units).filter(
    (u) => u.pool === 'player' && traitsOf(u).includes(id),
  );
  return (
    <div className="tt">
      <div className="tt-head">
        <span className="tt-title">{t.name}</span>
        <span className="dim">{t.kind === 'god' ? 'God' : t.kind === 'faction' ? 'Faction' : 'Class'}</span>
      </div>
      {t.blurb && <div className="tt-blurb">{t.blurb}</div>}
      {t.thresholds.map((th, i) => {
        if (th.count > most) return null;
        const active = traitLevel(t, count) === i;
        const mods = formatMods(th.stats ?? {});
        return (
          <div key={th.count} className={`threshold ${active ? 'active' : ''}`}>
            <b>({thresholdLabel(th)})</b>{' '}
            <MarkedText
              line={describe(th.description, th, 'triggers', {
                level: 1,
                ailments: ctx.config.ailments,
              })}
            />
            {mods.length > 0 && <span className="dim"> {mods.join(', ')}</span>}
            <span className="dim small" hidden={t.kind === 'god'}>
              {' '}
              {th.appliesTo === 'allAllies'
                ? th.memberStats || th.memberTriggers
                  ? `· all allies, more for ${t.name} units`
                  : '· all allies'
                : `· ${t.name} units`}
            </span>
          </div>
        );
      })}
      <div className="dim small">
        {t.kind === 'god'
          ? 'Counts the units on the board this god has chosen.'
          : `Counts distinct lines on the board (a unit and its evolution count once). Units: ${members.map((m) => m.name).join(', ')}`}
      </div>
    </div>
  );
}

/**
 * A team's synergies, the same in the fight, the Warband panel and the army menu: one small icon chip per trait with its units as tier dots; hover a chip for the full trait. Active traits come first, lit in their colour.
 */
export function TraitChips({
  traits,
  label,
  side,
  named = false,
  reachable,
}: {
  traits: readonly ActiveTrait[];
  label: string;
  side: 'player' | 'enemy';
  /** Each chip shows its synergy's name (the battle's left column, spec 0086). */
  named?: boolean;
  /** The most each trait can count in this run (`reachableTraits`): tiers past it are not drawn. */
  reachable?: ReadonlyMap<TraitId, number>;
}) {
  // No synergy on the side: no label and no "None", the column stays empty.
  if (traits.length === 0) return null;
  const sorted = [...traits].sort((a, b) => Number(b.level >= 0) - Number(a.level >= 0));
  return (
    <div className={`trait-chips ${side}${named ? ' named' : ''}`} aria-label={label}>
      <span className="tc-label">{label}</span>
      {sorted.map((t) => {
        const def = ctx.content.db.traits[t.trait];
        if (!def) return null;
        const color = factionColors[t.trait];
        const most = reachable ? Math.max(t.count, reachable.get(t.trait) ?? 0) : Infinity;
        const tiers = def.thresholds.filter((th) => th.count <= most);
        // No bonus of this trait is possible in this run: no chip.
        if (tiers.length === 0) return null;
        const next = tiers.find((th) => th.count > t.count)?.count;
        return (
          <Tip key={t.trait} content={<TraitTooltip id={t.trait} count={t.count} most={most} />}>
            <span
              className={`trait-chip ${t.level >= 0 ? 'active' : ''}`}
              style={color ? ({ '--tc': color } as CSSVars) : undefined}
              aria-label={`${def.name}: ${t.count}${next ? ` of ${next}` : ''}`}
            >
              <img src={assetUrl('trait', t.trait)} width={34} height={34} alt="" draggable={false} />
              <span className="tc-body">
                {named && <span className="tc-name">{def.name}</span>}
                <TierDots thresholds={tiers} count={t.count} />
              </span>
            </span>
          </Tip>
        );
      })}
    </div>
  );
}

/**
 * A trait's units as dots under its chip, in one cluster per tier: the Barrow Host (3 and 6) shows
 * three dots, a slash, then three more. Filled dots are units on the board. Units past the top tier
 * draw no dots, which would read as one more tier; only a trait that breaks on extra units (an
 * exact count, like the Eastern Dynasty) names them, as "+1".
 */
function TierDots({
  thresholds,
  count,
}: {
  thresholds: readonly { readonly count: number; readonly match?: 'atLeast' | 'exactly' }[];
  count: number;
}) {
  const sizes: number[] = [];
  let prev = 0;
  for (const th of thresholds) {
    sizes.push(th.count - prev);
    prev = th.count;
  }
  const over = thresholds.at(-1)?.match === 'exactly' ? count - prev : 0;
  let start = 0;
  return (
    <span className="tc-dots" aria-hidden="true">
      {sizes.map((n, c) => {
        const from = start;
        start += n;
        return (
          <span key={c} className="tc-cluster">
            {Array.from({ length: n }, (_, k) => (
              <i key={k} className={from + k < count ? 'on' : ''} />
            ))}
          </span>
        );
      })}
      {over > 0 && <span className="tc-over">+{over}</span>}
    </span>
  );
}

/** Offer card used by draft, rewards, the inn and evolution. */
export function UnitCard({
  def,
  onClick,
  disabled,
  footer,
  note,
  stamp,
  compact,
  index = 0,
  drag,
}: {
  def: UnitId;
  onClick?: () => void;
  disabled?: boolean;
  footer?: React.ReactNode;
  note?: string | null;
  /** Big diagonal mark over a spent offer ("Recruited", "Sold"). */
  stamp?: string | null;
  compact?: boolean;
  /** Position in its row, for the staggered reveal. */
  index?: number;
  /** Drag data (`offer:<index>`): the card can be dropped on a board or bench slot to buy it there. */
  drag?: string;
}) {
  const d = ctx.content.db.units[def];
  if (!d) return null;
  const style: CSSVars = {
    '--rc': rarityColor(d.rarity),
    '--fc': factionColors[d.faction] ?? '#8f8a80',
    '--i': index,
  };
  const evolves = note?.startsWith('Evolves') ?? false;
  return (
    <Tip content={<UnitTooltip def={def} />}>
      <button
        className={`unit-card r${d.rarity} ${compact ? 'compact' : ''} ${stamp ? 'spent' : ''}`}
        onClick={onClick}
        disabled={disabled}
        style={style}
        draggable={drag !== undefined && !disabled}
        onDragStart={
          drag === undefined
            ? undefined
            : (e) => {
                e.dataTransfer.setData('text/plain', drag);
                // Carry just the figure, hanging from the cursor (spec 0066), not the whole card.
                holdUnit(e, def);
              }
        }
      >
        <span className="uc-gem" />
        <span className="uc-stage">
          <UnitFigure def={def} size={compact ? 176 : 224} />
          {note && !evolves && <span className="uc-note">{note}</span>}
        </span>
        {note && evolves && <span className="uc-note evolve">{note}</span>}
        <span className="uc-plate">
          <span className="uc-rarity">
            {rarityName(d.rarity)} <StarTag stars={d.stars} />
          </span>
          <span className="card-name">{d.name}</span>
          <span className="card-traits">
            <TraitBadge id={d.faction} size={20} />
            {d.class && <TraitBadge id={d.class} size={20} />}
            <StyleTags styles={d.styles} />
          </span>
          {d.passive && (
            <span className="uc-path">
              <b>{d.passive.name}</b> {d.passive.role}
            </span>
          )}
        </span>
        {footer && <span className="card-footer">{footer}</span>}
        {stamp && <span className="uc-stamp">{stamp}</span>}
      </button>
    </Tip>
  );
}

/**
 * A recruit in the prep screen's row (spec 0056): only what the choice needs. Portrait, name,
 * faction and class, cost and how many copies you already own. Everything else (rarity, styles,
 * skill) stays in the hover tooltip.
 */
/** A recruit's trait progress (spec 0057): distinct lines of it on your line, its next threshold. */
export interface RecruitTrait {
  readonly id: TraitId;
  readonly count: number;
  readonly next: number;
  /** Buying this recruit adds one (it is not on your line yet). */
  readonly adds: boolean;
}

/** Room for the Beast Tamer's whip and hoop at full size, a little past the card's edges. */
const CARD_WIDE = 4 / 3;

/**
 * A recruit offer (specs 0056, 0057; recruit cards design pick D): a frame in its rarity colour with the
 * rarity named on a corner ribbon, the figure, name, faction and class as icons with synergy pips,
 * and the price on a coin medallion across the bottom edge. Owned copies stay in the label.
 */
export function RecruitCard({
  def,
  cost,
  owned,
  inLine = 0,
  evolves,
  traits,
  sold,
  short,
  need = 0,
  disabled,
  onClick,
  index = 0,
  drag,
  medal,
  label: named,
}: {
  def: UnitId;
  cost: number;
  /** Copies of this unit you already have, line and bench together. */
  owned: number;
  /** Your units of its evolution line (itself, its bases or evolutions), on the line and the bench. */
  inLine?: number;
  /** Buying it completes a merge: the unit levels up. */
  evolves: boolean;
  /** Faction then class, with their counts on your line. */
  traits: readonly RecruitTrait[];
  sold: boolean;
  /** Not enough gold: the medallion turns red and says how much is missing. */
  short: boolean;
  /** Gold still missing when `short`. */
  need?: number;
  disabled: boolean;
  onClick: () => void;
  index?: number;
  drag?: string;
  /** Replaces the price on the bottom medallion (the Fighting Pit's Take or owner). */
  medal?: ReactNode;
  /** Replaces the spoken label built from the price. */
  label?: string;
}) {
  // A card that goes away under the pointer (a reroll, leaving) stops lighting its line.
  useEffect(
    () => () => {
      if (useHoverLine.getState().def === def) useHoverLine.getState().set(null);
    },
    [def],
  );
  const d = ctx.content.db.units[def];
  if (!d) return null;
  const rarity = rarityColors[d.rarity - 1] ?? rarityColors[0] ?? '#9c9282';
  const style: CSSVars = { '--rc': rarity, '--i': index };
  const traitText = traits
    .map((t) => {
      const name = ctx.content.db.traits[t.id]?.name ?? t.id;
      return `${name} ${Math.min(t.count, t.next)} of ${t.next}${t.adds && t.count < t.next ? `, makes ${t.count + 1}` : ''}`;
    })
    .join('. ');
  const label =
    named ??
    `${d.name}, ${RARITY_NAME[d.rarity - 1] ?? ''}, ${cost} gold, you own ${owned}${inLine > 0 ? `, ${inLine} of its line on your side` : ''}${evolves ? ', recruiting levels it up' : ''}. ${traitText}${sold ? '. Recruited' : short && need > 0 ? `. Need ${need} more gold` : ''}`;
  // No hover card: a recruit's details show once it is on your side and picked (2026-12-06).
  return (
    <button
      className={`recruit-card ${sold ? 'spent' : ''} ${evolves && !sold ? 'evolves' : ''} ${inLine > 0 && !sold ? 'in-line' : ''}`}
      onClick={onClick}
      onPointerEnter={() => useHoverLine.getState().set(def)}
      onPointerLeave={() => useHoverLine.getState().set(null)}
      onFocus={() => useHoverLine.getState().set(def)}
      onBlur={() => useHoverLine.getState().set(null)}
      disabled={disabled}
      style={style}
      aria-label={label}
      draggable={drag !== undefined && !disabled}
      onDragStart={
        drag === undefined
          ? undefined
          : (e) => {
              e.dataTransfer.setData('text/plain', drag);
              // Carry just the figure, hanging from the cursor (spec 0066), not the whole card.
              holdUnit(e, def);
            }
      }
    >
      <span className="rc-rarity">{RARITY_NAME[d.rarity - 1]}</span>
      <span className="rc-stage">
        <UnitFigure def={def} size={120} wide={CARD_WIDE} snug />
        {evolves && !sold && <span className="rc-evolve">★★ Level up</span>}
      </span>
      <span className="rc-name">{d.name}</span>
      <span className="rc-traits" aria-hidden="true">
        {traits.map((t) => (
          <span
            key={t.id}
            className="rc-trait"
            style={{ '--tc': factionColors[t.id] ?? '#8f8a80' } as CSSVars}
          >
            <img src={assetUrl('trait', t.id)} width={24} height={24} alt="" draggable={false} />
            <span className="rc-pips">
              {/* One dot per unit up to the top tier: units past it add no bonus, so no dot. */}
              {Array.from({ length: t.next }, (_, k) => (
                <i key={k} className={k < t.count ? 'on' : k === t.count && t.adds ? 'next' : ''} />
              ))}
            </span>
          </span>
        ))}
      </span>
      {/* The price on a coin medallion across the bottom edge (recruit cards design pick D). */}
      <span className={`rc-cost ${short ? 'short' : ''}`}>
        {medal ??
          (sold ? (
            'Recruited'
          ) : (
            <>
              <Gold amount={cost} size={16} />
              {short && need > 0 && <span className="rc-need">need {need}</span>}
            </>
          ))}
      </span>
    </button>
  );
}

const RARITY_NAME = ['Common', 'Rare', 'Unique', 'Legendary'];

/** A unit tile's rarity frame colour (recruit cards design pick D), for `--rc` on the tile. */
export function rarityVars(def: UnitId): CSSVars {
  const r = ctx.content.db.units[def]?.rarity ?? 1;
  return { '--rc': rarityColors[r - 1] ?? rarityColors[0] ?? '#9c9282' };
}

/** The rarity named on a ribbon in a unit tile's top-left corner (recruit cards design pick D). */
export function RarityRibbon({ def }: { def: UnitId }) {
  const r = ctx.content.db.units[def]?.rarity ?? 1;
  return <span className="rc-rarity">{RARITY_NAME[r - 1]}</span>;
}

const DELIVERY_NAME: Readonly<Record<Delivery, string>> = {
  missile: 'missile',
  beam: 'beam',
  meteor: 'rain from above',
  smite: 'strike',
  nova: 'burst around self',
  ground: 'area at target',
  dash: 'dash strike',
  volley: 'volley',
  flurry: 'flurry',
  spin: 'spin',
  guard: 'guard',
  buff: 'self buff',
  rally: 'team buff',
  summon: 'summon',
  veil: 'vanish',
  mark: 'mark',
  siege: 'marked strike',
};

const NO_BLOW: ReadonlySet<Delivery> = new Set(['guard', 'buff', 'rally', 'summon', 'veil']);

/**
 * What the skill deals and its shape ("Physical · strike"). The words and colour come from its effects, so an
 * element shows only when the skill applies it, whatever colours it has in battle.
 */
export function SpellTag({
  ability,
  faction,
}: {
  ability: Pick<AbilityDef, 'id' | 'steps'>;
  faction: string;
}) {
  const kind = skillKind(ability);
  const { delivery } = spellLook(ability, faction);
  // A shape that only fits a skill without damage ("self buff") would contradict the damage named before it.
  const shape = kind.tone === 'support' || NO_BLOW.has(delivery) ? '' : ` · ${DELIVERY_NAME[delivery]}`;
  return (
    <span className={`spell-tag sk-${kind.tone}`}>
      <i aria-hidden="true" />
      {kind.label}
      {shape}
    </span>
  );
}
