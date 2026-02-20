// tests/utils.test.ts
import { timestampToDate, validateSymbol, getWithRetry } from '../src/utils/http';
import MockAdapter from 'axios-mock-adapter';
import axios from 'axios';

describe('Utils', () => {


    test('timestampToDate converts correctly', () => {
        const ts = new Date('2024-01-01').getTime();
        expect(timestampToDate(ts)).toBe('2024-01-01');
    });

    test('validateSymbol handles inputs', () => {
        expect(validateSymbol('vcb')).toBe('VCB');
        expect(validateSymbol('  hpg  ')).toBe('HPG');
        expect(() => validateSymbol('')).toThrow();
    });
});

describe('HTTP Client & Retry', () => {


    test('getWithRetry throws after max retries', async () => {
        const client = axios.create();
        const mock = new MockAdapter(client);
        mock.onGet('/fail').reply(500);

        await expect(getWithRetry(client, '/fail', {}, 2, 10, false))
            .rejects.toThrow();
    });
});