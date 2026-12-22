/** An ISO `YYYY-MM-DD` date that parses and is not before `min`. */
export function validateDate(value: string, min?: string): string | undefined {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Enter a date as YYYY-MM-DD';
    const earliest = min ? new Date(min) : undefined;
    if (earliest && !Number.isNaN(earliest.getTime()) && date < earliest) return `The date cannot be before ${min}`;
    return undefined;
}
