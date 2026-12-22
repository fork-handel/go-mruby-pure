export type ResolveStrategy = 'KEEP_BOTH' | 'MERGE' | 'REPLACE' | 'SKIP';
export type ResolveConflict = {strategy: ResolveStrategy; doForAllConflicts: boolean};
