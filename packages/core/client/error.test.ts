import ClientError from '@plaatfm/core/client/error';

describe('ClientError', () => {
    it('standard fields should be enumerable', () => {
        const error = new ClientError('https://example.com', {
            message: 'This is a message',
            intl: {id: 'test.error', defaultMessage: 'This is a message with a translation'},
            server_error_id: 'test.app_error',
            status_code: 418,
            url: 'https://example.com/api/v4/error',
        });

        const copy = {...error};

        expect(copy.message).toBe(error.message);
        expect(copy.intl).toBe(error.intl);
        expect(copy.server_error_id).toBe(error.server_error_id);
        expect(copy.status_code).toBe(error.status_code);
        expect(copy.url).toBe(error.url);
    });
});
