// Validation runs on submit and returns the message to show, or undefined when the value is fine.

const MAX_NAME_BYTES = 256;

/**
 * File and folder names, as useIsResourceNameValid's `isFileNameValid`: non-empty, no "/" or "\",
 * not "." or "..", no leading/trailing whitespace, <=256 bytes, and not taken by a sibling.
 */
export function validateResourceName(name: string, siblings: readonly {name: string}[]): string | undefined {
    if (!name) return 'The name cannot be empty';
    if (name.includes('/')) return 'The name cannot contain "/"';
    if (name.includes('\\')) return 'The name cannot contain "\\"';
    if (name === '.') return 'The name cannot be equal to "."';
    if (name === '..') return 'The name cannot be equal to ".."';
    if (name.trim() !== name) return 'The name cannot start or end with whitespace';
    if (new TextEncoder().encode(name).length > MAX_NAME_BYTES) return 'The name is too long';
    if (siblings.some((r) => r.name === name)) return `The name »${name}« is already taken`;
    return undefined;
}

const FORBIDDEN_IN_SPACE_NAME = /[/\\.:?*"><|]/;

/** Space names, as `isSpaceNameValid`: non-empty, no edge whitespace, <=256 bytes, none of `/ \ . : ? * " < > |`. */
export function validateSpaceName(name: string): string | undefined {
    if (name.trim() === '') return 'The Space name cannot be empty';
    if (new TextEncoder().encode(name).length > MAX_NAME_BYTES) return 'The Space name is too long';
    if (name.trim() !== name) return 'The Space name cannot start or end with whitespace';
    if (FORBIDDEN_IN_SPACE_NAME.test(name)) {
        return 'The Space name cannot contain the following characters: / \\ . : ? * " > < |';
    }
    return undefined;
}

/** A required entry with nothing in it. */
export const validateRequired = (value: string, what: string) =>
    value.trim() === '' ? `${what} cannot be empty` : undefined;
