import {z} from 'zod';
import type {JsonSchema} from '@/lib/copilot/ocisToolTypes';

/**
 * The generated schemas come from Go structs, so only the handful of shapes
 * `gen-schemas` emits need handling. v2's `useFrontendTool` takes Zod, and the
 * `copilotTool` extension type carries JSON Schema, so something has to bridge
 * the two.
 */
function node(schema: JsonSchema): z.ZodTypeAny {
    switch (schema.type) {
        case 'string':
            return z.string();
        case 'integer':
            return z.number().int();
        case 'number':
            return z.number();
        case 'boolean':
            return z.boolean();
        case 'array':
            return z.array(schema.items ? node(schema.items) : z.unknown());
        case 'object':
            return object(schema);
        default:
            return z.unknown();
    }
}

function object(schema: JsonSchema) {
    const required = new Set(schema.required ?? []);
    const shape: Record<string, z.ZodTypeAny> = {};

    for (const [key, property] of Object.entries(schema.properties ?? {})) {
        let field = node(property);
        if (property.description) field = field.describe(property.description);
        shape[key] = required.has(key) ? field : field.optional();
    }

    return z.object(shape);
}

export function jsonSchemaToZod(schema: JsonSchema | undefined) {
    return object(schema?.type === 'object' ? schema : {type: 'object'});
}
