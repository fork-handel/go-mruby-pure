/** Where each video was left, so reopening one picks up rather than restarts. */
const positions = new Map<string, number>();

/** Near the end is a finished video, which should start over, not resume. */
export function rememberPosition(path: string, seconds: number, duration?: number) {
    if (duration && seconds > duration - 5) positions.delete(path);
    else if (seconds > 5) positions.set(path, seconds);
}

export function resumeFor(path: string) {
    return positions.get(path) ?? -1;
}
