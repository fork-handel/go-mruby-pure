import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {forwardRef} from 'react';

import {fetchMe} from '@/actions/remote/user';
import {useServerUrl} from '@/context/server';
import useDidMount from '@/hooks/useDidMount';
import {observeCurrentUser} from '@/queries/servers/user';

import TextEditor from '@/extensions/text-editor/components/TextEditor/text_editor';
import type {
    TextEditorHandle,
    TextEditorProps,
} from '@/extensions/text-editor/components/TextEditor/text_editor';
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
