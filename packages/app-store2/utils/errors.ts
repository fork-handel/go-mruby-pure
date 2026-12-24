export const isErrorWithMessage = (obj: unknown): obj is {message: string} =>
    typeof obj === 'object' && obj !== null && 'message' in obj && typeof obj.message === 'string';

export const isErrorWithDetails = (obj: unknown): obj is {details: Error} =>
    typeof obj === 'object' &&
    obj !== null &&
    'details' in obj &&
    typeof obj.details !== 'undefined' &&
    obj.details !== null;

export const getErrorMessage = (error: unknown): string => {
    if (typeof error === 'string') {
        return error;
    }
    if (isErrorWithMessage(error)) {
        return error.message;
    }
    return String(error);
};

export const getFullErrorMessage = (error: unknown, depth = 0): string => {
    const message = getErrorMessage(error);
    if (isErrorWithDetails(error)) {
        if (depth > 2) {
            return `${message}; ${getErrorMessage(error)}`;
        }
        return `${message}; ${getFullErrorMessage(error.details, depth + 1)}`;
    }
    return message;
};
