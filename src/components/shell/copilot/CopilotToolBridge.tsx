import {APP_COPILOT_TOOLS} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {useFrontendTool} from '@copilotkit/react-native/headless';
import {jsonSchemaToZod} from '@/lib/copilot/jsonSchemaToZod';
import type {JsonSchema} from '@/lib/copilot/ocisToolTypes';
import {type Extension} from '@plaatfm/extension-system/extension-types';

type CopilotTool = Extract<Extension, {type: 'copilotTool'}>;

/** One component per tool, so the hook count per component stays fixed. */
function Tool({tool}: {tool: CopilotTool}) {
    useFrontendTool(
        {
            name: tool.name,
            description: tool.description,
            parameters: jsonSchemaToZod(tool.parameters as JsonSchema | undefined),
            handler: async (args: Record<string, unknown>) => tool.handler(args),
        },
        [tool.id],
    );
    return null;
}

/**
 * The host for `app.copilot.tools`: every enabled tool registered at the point
 * becomes a CopilotKit frontend tool. Renders nothing.
 */
export default function CopilotToolBridge() {
    const {copilotTool: tools} = useExtensionPoint(APP_COPILOT_TOOLS);

    return (
        <>
            {tools
                .filter((tool) => tool.isAvailable?.() ?? true)
                .map((tool) => (
                    <Tool key={tool.id} tool={tool} />
                ))}
        </>
    );
}
