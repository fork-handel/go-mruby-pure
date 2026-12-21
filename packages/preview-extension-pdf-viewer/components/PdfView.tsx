import { Linking } from "react-native";
import type { PreviewViewProps } from "@plaatfm/extension-system";
import PdfViewerComponent from "@plaatfm/preview-extension-pdf-viewer/components/PdfViewer";

/**
 * Content-only wrapper: drive/resource loading and chrome are the
 * preview shell's job (src/app/(logged_in)/(home)/preview/).
 */
export default function PdfView({driveId, resource}: PreviewViewProps) {
    return (
        <PdfViewerComponent
            driveId={driveId}
            resource={resource}
            // Linking.openURL drops the auth headers webdav.source() returns;
            // fine for a public/link-shared file, not for an authenticated one.
            onOpen={({uri}) => Linking.openURL(uri)}
        />
    );
}
