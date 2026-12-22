import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {forwardRef} from 'react';

import {fetchMe} from '@plaatfm/core/commands/remote/user';
import {useServerUrl} from '@plaatfm/core/context/server';
import {observeCurrentUser} from '@plaatfm/core/queries/servers/user';
import useDidMount from '@plaatfm/ui/useDidMount';

import TextEditor from '@plaatfm/preview-extension-text-editor/components/TextEditor/text_editor';
import type {
    TextEditorHandle,
    TextEditorProps,
} from '@plaatfm/preview-extension-text-editor/components/TextEditor/text_editor';
import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};
type Props = Omit<TextEditorProps, 'me' | 'innerRef'>;

const Enhanced = withDatabase(withObservables([], ({database}: WithDatabaseArgs) => ({
    me: observeCurrentUser(database),
}))(TextEditor));

const Connected = forwardRef<TextEditorHandle, Props>(function ConnectedTextEditor(props, ref) {
    const serverUrl = useServerUrl();
    useDidMount(() => {
        void fetchMe(serverUrl);
    });
    return <Enhanced {...props} innerRef={ref}/>;
});

export type {TextEditorHandle};
export default Connected;
