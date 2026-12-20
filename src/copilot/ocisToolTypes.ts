/** The subset of JSON Schema a copilot tool declares its parameters with. */
export type JsonSchema = {
    type?: 'object' | 'string' | 'integer' | 'number' | 'boolean' | 'array';
    description?: string;
    properties?: Record<string, JsonSchema>;
    required?: string[];
    items?: JsonSchema;
};
