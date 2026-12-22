/**
 * A FIFO with a concurrency cap, standing in for the `p-queue` upstream uses
 * (web-pkg/src/composables/resources/useLoadPreview.ts: `new PQueue({
 * concurrency: 4 })`).
 *
 * Not a promise queue: the work here is a component asking for a turn, and it
 * finishes when the image reports back, so a slot is taken and released rather
 * than wrapped around a call.
 */
export type Queue = {
    /**
     * Runs `start` as soon as a slot is free. The returned function gives the
     * slot back -- call it when the work is done, and on unmount, where it also
     * drops the request if its turn never came.
     */
    acquire(start: () => void): () => void;
};

export function createQueue(limit: number): Queue {
    let active = 0;
    const waiting: (() => void)[] = [];

    const pump = () => {
        while (active < limit && waiting.length) {
            active += 1;
            waiting.shift()!();
        }
    };

    return {
        acquire(start) {
            let state: 'waiting' | 'running' | 'released' = 'waiting';

            const run = () => {
                state = 'running';
                start();
            };

            waiting.push(run);
            pump();

            return () => {
                if (state === 'released') return;

                if (state === 'waiting') waiting.splice(waiting.indexOf(run), 1);
                else active -= 1;

                state = 'released';
                pump();
            };
        },
    };
}
