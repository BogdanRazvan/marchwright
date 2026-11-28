import type { NodeType } from '../defs';
import type { NodeId } from '../ids';

export interface MapNode {
  readonly id: NodeId;
  readonly floor: number; // 1-based; floor 1 is the entry row
  readonly col: number;
  readonly type: NodeType;
  readonly next: readonly NodeId[]; // edges upward
}

export interface MapGraph {
  readonly floors: number;
  /** Run floor of the act's first row (act 2 starts at 16); absent means 1. */
  readonly firstFloor?: number;
  readonly columns: number;
  readonly nodes: Readonly<Record<NodeId, MapNode>>;
  readonly start: readonly NodeId[]; // floor-1 nodes
  readonly boss: NodeId;
}
