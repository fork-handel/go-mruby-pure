const USERNAME_PATTERN =
    /^[a-zA-Z_][a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]*(@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)*$/;
// RFC-lite check, no email-validator dep in this repo.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The shape of a user name. Whether it is taken is the container's lookup. */
export function validateUserName(name: string): string | undefined {
    if (name.trim() === '') return 'User name cannot be empty';
    if (/\s/.test(name)) return 'User name cannot contain white spaces';
    if (name.length > 255) return 'User name cannot exceed 255 characters';
    if (!USERNAME_PATTERN.test(name)) return 'User name cannot contain special characters';
    if (!isNaN(parseInt(name[0], 10))) return 'User name cannot start with a number';
    return undefined;
}

export function validateDisplayName(name: string): string | undefined {
    if (name.trim() === '') return 'First and last name cannot be empty';
    if (name.length > 255) return 'First and last name cannot exceed 255 characters';
    return undefined;
}

export function validateEmail(mail: string): string | undefined {
    return EMAIL_PATTERN.test(mail) ? undefined : 'Please enter a valid email';
}

export function validatePassword(password: string): string | undefined {
    return password.trim() === '' ? 'Password cannot be empty' : undefined;
}

/** Change-password rules: the new one differs from the current one and is repeated exactly. */
export function validateNewPassword(current: string, next: string, repeated: string) {
    return {
        newPassword:
            current.trim() && current.trim() === next.trim()
                ? 'New password must be different from current password'
                : undefined,
        repeated: next.trim() !== repeated.trim() ? 'Password and password confirmation must be identical' : undefined,
    };
}
