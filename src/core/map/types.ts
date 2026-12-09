import type { BranchFlavour, LaneThemeId, NodeType, SiteThemeId } from '../defs';
import type { NodeId } from '../ids';

/** The price of a road (spec 0059): health. Gold tolls went on 2026-12-07. */
export interface Toll {
  readonly kind: 'health';
  readonly amount: number;
}

/** A promise a place makes about a later one: a quest camp, a bounty target. */
export type MarkKind = 'camp' | 'bounty';

/** What a hoard holds (spec 0060), rolled with the map; the amount resolves on arrival. */
export type HoardPrize = 'gold' | 'item' | 'unit';

export interface MapNode {
  readonly id: NodeId;
  readonly floor: number; // 1-based; floor 1 is the entry row
  readonly col: number; // the row on the sideways map
  readonly type: NodeType;
  readonly next: readonly NodeId[]; // edges upward
  /** The price of the road to each child that has one. */
  readonly tolls?: Readonly<Record<NodeId, Toll>>;
  /** At most one promise mark, and the place that set it. */
  readonly mark?: { readonly kind: MarkKind; readonly from: NodeId };
  /** The lane (0 to 2) the place belongs to; a branch place keeps its lane's. Absent on a shared place. */
  readonly lane?: number;
  /** The side branch the place is on (spec 0060). */
  readonly branch?: { readonly flavour: BranchFlavour; readonly id: number };
  /** A lane fork's place (spec 0068): beside its lane for one floor, between two of the lane's places. */
  readonly twin?: true;
  /** A hoard's prize, hidden from the player until they arrive (spec 0107). */
  readonly prize?: HoardPrize;
  /** A hoard whose detour saw a lost fight: it holds nothing (spec 0107). */
  readonly lost?: true;
  /** A place inside an excursion site (spec 0071): its gate and depth (1 to the lord's). */
  readonly site?: { readonly gate: NodeId; readonly depth: number };
}

/** The site behind an excursion gate (spec 0071). */
export interface SiteDef {
  readonly theme: SiteThemeId;
  readonly name: string;
  /** The depth 1 places. */
  readonly first: readonly NodeId[];
  /** The lord, alone on the last depth. */
  readonly last: NodeId;
  /** Depths, the lord's included. */
  readonly depth: number;
}

export interface MapGraph {
  readonly floors: number;
  /** Run floor of the act's first row (act 2 starts after act 1's floors); absent means 1. */
  readonly firstFloor?: number;
  readonly columns: number;
  readonly nodes: Readonly<Record<NodeId, MapNode>>;
  readonly start: readonly NodeId[]; // floor-1 nodes
  readonly boss: NodeId;
  /** The theme of each lane, by lane index (spec 0060). */
  readonly lanes: readonly LaneThemeId[];
  /** The site behind each excursion gate, by gate id (spec 0071). Absent: no sites. */
  readonly sites?: Readonly<Record<NodeId, SiteDef>>;
}
