import type { PreviewViewProps } from "@plaatfm/extension-system";
import ExternalPreviewFrame from "@plaatfm/extension-system/external-preview/components/ExternalPreviewFrame";
import { useExternalPreviewOpen } from "@plaatfm/extension-system/external-preview/queries/useExternalPreviewOpen";

/**
 * The external preview component: a server-run editor/viewer (Collabora,
 * OnlyOffice, …) opened by provider name against a file id, rendered in
 * a frame inside the preview shell. The shell selects it by claim like
 * every other preview handler — there is no separate route for it.
 */
export default function ExternalPreviewApp({ claim, resource }: PreviewViewProps) {
    const provider = claim?.name ?? "Office";
    const opened = useExternalPreviewOpen(provider, resource.id);
    return (
        <ExternalPreviewFrame
            appName={provider}
            resource={resource}
            isLoading={opened.isPending}
            opened={opened.data}
            error={opened.error ? (opened.error as Error).message : null}
        />
    );
}
