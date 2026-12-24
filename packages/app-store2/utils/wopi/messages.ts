import type {Wopi} from '@/client/wopi/Wopi';

/** One message from the host, once its origin is allowed: the handshake first, the rest only after it. */
export async function handleHostMessage(w: Wopi, msg: any) {
    const v = msg.Values ?? {};

    // allowed before the handshake completes
    switch (msg.MessageId) {
        case 'Close_Session':
            return w.teardown();
        case 'Get_User_State': {
            const idle = Date.now() - w.lastActivity > 5 * 60_000;
            return w.post('Get_User_State_Resp', {
                State: idle ? 'idle' : 'active',
                Elapsed: Date.now() - w.lastActivity,
            });
        }
        case 'Host_PostmessageReady': {
            if (w.hostReady) return;
            w.hostReady = true;
            w.appLoaded = true;
            const {fileName, appName} = w.store;
            document.title = `${fileName} - ${appName}`;
            w.post('Doc_Title', {
                Title: `${fileName} - ${appName}`,
                DocName: fileName,
                DocType: 'text',
                ProductName: appName,
            });
            return w.post('App_LoadingStatus', {
                Status: 'Document_Loaded',
                DocumentLoadedTime: Date.now() - w.loadedAt,
            });
        }
        case 'Show_Button':
        case 'Hide_Button':
        case 'Remove_Button':
        case 'Error_Messages':
        case 'Show_Menubar':
        case 'Hide_Menubar':
        case 'Show_Ruler':
        case 'Hide_Ruler':
        case 'Show_StatusBar':
        case 'Hide_StatusBar':
        case 'Show_Command':
        case 'Hide_Command':
        case 'Show_Menu_Item':
        case 'Hide_Menu_Item':
        case 'Show_Sidebar':
        case 'Hide_Sidebar':
        case 'Collapse_Notebookbar':
        case 'Extend_Notebookbar':
        case 'Show_NotebookTab':
        case 'Hide_NotebookTab':
        case 'Remove_Statusbar_Element':
        case 'Insert_Button':
        case 'Insert_ContextualButton':
        case 'Hint_OnscreenKeyboard':
        case 'Hint_NoOnscreenKeyboard':
            return; // chrome this client doesn't have
    }
    if (!w.hostReady) return console.error('PostMessage ignored: not ready.');
    if (msg.MessageId === 'Grab_Focus') return w.hooks.focus?.();
    if (!w.appLoaded) {
        return console.error(`Document not loaded yet; ignoring '${msg.MessageId}'.`);
    }

    const info = w.store.info;
    switch (msg.MessageId) {
        case 'Set_Settings':
            break; // AlwaysActive: nothing to keep alive here
        case 'Disable_Default_UIAction':
            if (v.action && v.disable !== undefined) {
                w.disabledDefaults[v.action] = v.disable;
            }
            break;
        case 'Get_Views':
            w.post('Get_Views_Resp', [
                {
                    ViewId: 0,
                    UserName: info.userFriendlyName,
                    UserId: info.userId,
                    UserExtraInfo: {},
                    Color: 0,
                    ReadOnly: !w.writable,
                    IsCurrentView: true,
                },
            ]);
            break;
        case 'Reset_Access_Token':
            if (msg.Values) w.resetAccessToken(v);
            break;
        case 'Action_Save':
            w.notifySave = Boolean(v.Notify);
            await w.save({
                dontSaveIfUnmodified: Boolean(v.DontSaveIfUnmodified),
                extendedData: v.ExtendedData && encodeURIComponent(v.ExtendedData),
            });
            break;
        case 'Action_Close':
            void w.teardown();
            break;
        case 'Action_Fullscreen':
            if (document.fullscreenElement) void document.exitFullscreen();
            else void document.documentElement.requestFullscreen?.();
            break;
        case 'Action_Print':
            if (!info.hidePrintOption) window.print();
            break;
        case 'Action_Export':
            w.post('Action_Save_Resp', {success: false, result: 'unsupported'});
            break;
        case 'Action_InsertGraphic':
        case 'Action_InsertMultimedia':
            if (v.url) w.hooks.insertText?.(v.url);
            break;
        case 'Action_InsertLink':
            if (v.url) {
                w.hooks.insertText?.(v.text && v.text !== v.url ? `${v.text} (${v.url})` : v.url);
            }
            break;
        case 'Action_Paste':
            if (v.Mimetype && v.Data) w.hooks.insertText?.(String(v.Data));
            break;
        case 'Action_Copy':
            w.post('Action_Copy_Resp', {
                Mimetype: v.Mimetype ?? 'text/plain',
                Data: w.hooks.selectedText?.() ?? '',
            });
            break;
        case 'Action_ShowBusy':
            w.hooks.setStatus(v.Label ?? 'busy...');
            break;
        case 'Action_HideBusy':
            w.hooks.setStatus(w.modified ? 'modified' : w.status);
            break;
        case 'Get_Export_Formats':
            w.post('Get_Export_Formats_Resp', []);
            break;
        case 'Get_Comments':
            w.post('Get_Comments_Resp', {Comments: []});
            break;
        case 'Action_SaveAs':
            if (v.Filename != null) await w.saveAs(v.Filename, v.Notify);
            break;
        case 'Action_ChangeUIMode':
            w.post('Action_ChangeUIMode_Resp', {Mode: v.Mode});
            break;
        case 'Send_UNO_Command':
            break; // no UNO here
    }
}
