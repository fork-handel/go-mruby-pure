/** What the Layout's scrolling surface offers the hooks that move it. */
export interface ScrollBoxHandle {
    scrollTo: (offset: {x?: number; y?: number; animated?: boolean}) => void;
}

export interface ScrollOffset {
    x: number;
    y: number;
}
