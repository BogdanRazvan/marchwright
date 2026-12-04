import type { NodeType } from '../defs';
import type { NodeId } from '../ids';

/** The price of a road (spec 0059). */
export type Toll =
  { readonly kind: 'gold'; readonly amount: number } | { readonly kind: 'health'; readonly amount: number };

/** A promise a place makes about a later one: a quest camp, a bounty target, the caravan's shop. */
export type MarkKind = 'camp' | 'bounty' | 'caravan';

export interface MapNode {
  readonly id: NodeId;
  readonly floor: number; // 1-based; floor 1 is the entry row
  readonly col: number;
  readonly type: NodeType;
  readonly next: readonly NodeId[]; // edges upward
  /** The price of the road to each child that has one. */
  readonly tolls?: Readonly<Record<NodeId, Toll>>;
  /** Children reached over a bridge into the ravine. */
  readonly bridges?: readonly NodeId[];
  /** At most one promise mark, and the place that set it. */
  readonly mark?: { readonly kind: MarkKind; readonly from: NodeId };
}

export interface MapGraph {
  readonly floors: number;
  /** Run floor of the act's first row (act 2 starts after act 1's floors); absent means 1. */
  readonly firstFloor?: number;
  readonly columns: number;
  readonly nodes: Readonly<Record<NodeId, MapNode>>;
  readonly start: readonly NodeId[]; // floor-1 nodes
  readonly boss: NodeId;
  /** The floors the ravine spans (the same numbering as the nodes' floors). */
  readonly ravine?: { readonly from: number; readonly to: number };
}
