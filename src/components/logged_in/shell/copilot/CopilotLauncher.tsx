import {useAgent, useCopilotKit} from '@copilotkit/react-native/headless';
import {randomUUID} from 'expo-crypto';
import {useState} from 'react';
import {PopoverPanel, useAnchor} from '@/components/Popover';
import {useServerUrl} from '@/context/server';
import {useWebConfig} from '@/hooks/web_config';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkScrolledWindow from '@/components/adw/GtkScrolledWindow';
import GtkEntry from '@/components/adw/GtkEntry';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

function CopilotChat() {
    const {agent, isReady} = useAgent();
    const {copilotkit} = useCopilotKit();
    const [input, setInput] = useState('');

    async function send() {
        const text = input.trim();
        if (!text || !isReady) return;
        agent.addMessage({id: randomUUID(), role: 'user', content: text});
        setInput('');
        await copilotkit.runAgent({agent});
    }

    return (
        <GtkBox className='flex-1'>
            <GtkScrolledWindow className='flex-1 p-3' contentContainerClassName='gap-2'>
                {agent.messages.map((message) =>
                    message.content ? (
                        <GtkBox
                            key={message.id}
                            className={
                                message.role === 'user'
                                    ? 'max-w-[85%] self-end px-3 py-2'
                                    : 'max-w-[85%] self-start px-3 py-2'
                            }
                        >
                            <GtkLabel className={message.role === 'user' ? '' : ''}>{String(message.content)}</GtkLabel>
                        </GtkBox>
                    ) : null,
                )}
                {agent.isRunning ? <AdwSpinner className='self-start' /> : null}
            </GtkScrolledWindow>

            <GtkBox className='flex-row items-center gap-2 border-t p-2'>
                <GtkEntry
                    value={input}
                    onChangeText={setInput}
                    onSubmitEditing={send}
                    editable={isReady}
                    placeholder='Ask the copilot'
                    accessibilityLabel='Message'
                    submitBehavior='submit'
                    className='flex-1 border px-4 py-2'
                />
                {agent.isRunning ? (
                    <GtkButton
                        accessibilityRole='button'
                        accessibilityLabel='Stop'
                        onPress={() => copilotkit.stopAgent({agent})}
                        className='size-9 items-center justify-center'
                    >
                        <GtkImage name='square' size={16} className='' />
                    </GtkButton>
                ) : (
                    <GtkButton
                        accessibilityRole='button'
                        accessibilityLabel='Send'
                        onPress={send}
                        className='size-9 items-center justify-center'
                    >
                        <GtkImage name='arrow-up' size={18} className='' />
                    </GtkButton>
                )}
            </GtkBox>
        </GtkBox>
    );
}

export default function CopilotLauncher() {
    const menu = useAnchor();
    const serverUrl = useServerUrl();
    // Extensions are registered before config.json has landed, so the gate is
    // here rather than at registration: without a runtime there is no provider
    // above us, and `CopilotChat`'s hooks would have nothing to read.
    const {copilotRuntimeUrl} = useWebConfig(serverUrl);

    if (!copilotRuntimeUrl) return null;

    return (
        <>
            <GtkBox ref={menu.ref} collapsable={false}>
                <GtkButton
                    accessibilityRole='button'
                    accessibilityLabel='Copilot'
                    accessibilityState={{expanded: !!menu.anchor}}
                    onPress={() => (menu.anchor ? menu.close() : menu.open())}
                    className='size-9 items-center justify-center'
                >
                    <GtkImage name='bot-message-square' size={20} className='' />
                </GtkButton>
            </GtkBox>

            <PopoverPanel anchor={menu.anchor} onClose={menu.close} width={420} align='end'>
                <GtkBox className='h-[600px] w-full overflow-hidden border'>
                    <CopilotChat />
                </GtkBox>
            </PopoverPanel>
        </>
    );
}
