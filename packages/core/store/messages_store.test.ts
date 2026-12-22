import {getMessages, removeMessage, showErrorMessage, showMessage, subject} from '@plaatfm/core/store/messages_store';
import {advanceTimers, disableFakeTimers, enableFakeTimers} from '@test/timer_helpers';

describe('messages_store', () => {
    beforeEach(() => {
        subject.next([]);
        enableFakeTimers();
    });

    afterEach(() => {
        disableFakeTimers();
    });

    it('showMessage appends a message with default timeout', () => {
        showMessage({title: 'Hello'});
        expect(getMessages()).toHaveLength(1);
        expect(getMessages()[0].title).toBe('Hello');
        expect(getMessages()[0].timeout).toBe(5000);
    });

    it('showErrorMessage appends a danger message with no auto-dismiss', () => {
        showErrorMessage({title: 'Oops'});
        expect(getMessages()).toHaveLength(1);
        expect(getMessages()[0]).toMatchObject({title: 'Oops', status: 'danger', timeout: 0});
    });

    it('removeMessage removes by id', () => {
        const m = showMessage({title: 'Hi'});
        removeMessage(m.id);
        expect(getMessages()).toHaveLength(0);
    });

    it('auto-dismisses after timeout', async () => {
        showMessage({title: 'Bye', timeout: 1000});
        expect(getMessages()).toHaveLength(1);
        await advanceTimers(1000);
        expect(getMessages()).toHaveLength(0);
    });
});
