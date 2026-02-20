// tests/setup.ts
import { VnStockClient } from '../src';
import MockAdapter from 'axios-mock-adapter';

export const createMockClient = () => {
    const client = new VnStockClient({
        debug: true,
        retries: 0, // Tắt retry mặc định để test nhanh hơn, trừ khi test logic retry
        retryDelay: 0
    });

    // @ts-ignore: Truy cập private property httpClient để gắn mock
    const mock = new MockAdapter(client.httpClient);

    return { client, mock };
};