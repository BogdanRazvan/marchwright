import type { BranchFlavour, LaneThemeId, NodeType } from '../defs';
import type { NodeId } from '../ids';

/** The price of a road (spec 0059). */
export type Toll =
  { readonly kind: 'gold'; readonly amount: number } | { readonly kind: 'health'; readonly amount: number };

/** A promise a place makes about a later one: a quest camp, a bounty target, the caravan's shop. */
export type MarkKind = 'camp' | 'bounty' | 'caravan';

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
  /** A hoard's prize. */
  readonly prize?: HoardPrize;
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
}
