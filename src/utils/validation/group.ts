/** The shape of a group name. Whether it is taken is the container's lookup. */
export function validateGroupName(name: string): string | undefined {
    if (name.trim() === '') return 'Group name cannot be empty';
    if (name.length > 255) return 'Group name cannot exceed 255 characters';
    return undefined;
}
