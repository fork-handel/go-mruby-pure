declare module 'base-64' {
    const base64: {
        encode(input: string): string;
        decode(input: string): string;
    };
    export = base64;
    export as namespace base64;
}
