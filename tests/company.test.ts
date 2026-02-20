// tests/company.test.ts
import { createMockClient } from './setup';

describe('CompanyModule', () => {
    const { client, mock } = createMockClient();
    afterEach(() => mock.reset());

    // test('overview maps correctly', async () => {
    //     mock.onGet(/.*company\/.*\/overview/).reply(200, {
    //         companyName: "Vietcombank", exchange: "HOSE", marketCap: 500000
    //     });
    //     const res = await client.company("VCB").overview();
    //     expect(res.name).toBe("Vietcombank");
    //     expect(res.marketCap).toBe(500000);
    // });

    // test('shareholders maps correctly', async () => {
    //     mock.onGet(/.*large-shareholders/).reply(200, {
    //         listShareHolder: [{ name: "State Bank", quantity: 1000, percentage: 74 }]
    //     });
    //     const res = await client.company("VCB").shareholders();
    //     expect(res[0].name).toBe("State Bank");
    //     expect(res[0].ownershipPercent).toBe(74);
    // });

    test('officers maps correctly', async () => {
        mock.onGet(/.*key-officers/).reply(200, {
            listKeyOfficer: [{ name: "Mr A", position: "CEO" }]
        });
        const res = await client.company("VCB").officers();
        expect(res[0].name).toBe("Mr A");
        expect(res[0].title).toBe("CEO");
    });

    test('events maps correctly', async () => {
        mock.onGet(/.*events/).reply(200, {
            listEvent: [{ type: "DIVIDEND", ratio: "1000 VND" }]
        });
        const res = await client.company("VCB").events();
        expect(res[0].ratio).toBe("1000 VND");
    });

    test('insiderTrading maps correctly', async () => {
        mock.onGet(/.*insider-dealing/).reply(200, {
            listInsiderDealing: [{ name: "Mr B", dealingAction: "BUY", dealingQuantity: 100 }]
        });
        const res = await client.company("VCB").insiderTrading();
        expect(res[0].tradeType).toBe("BUY");
        expect(res[0].executedVolume).toBe(100);
    });

    test('foreignTrading maps correctly', async () => {
        mock.onGet(/.*foreign-activity/).reply(200, {
            data: [{ tradingDate: 1704067200, buyForeignQuantity: 100, sellForeignQuantity: 50 }]
        });
        const res = await client.company("VCB").foreignTrading("2024-01-01");
        expect(res[0].foreignNetVolume).toBe(50);
    });
});