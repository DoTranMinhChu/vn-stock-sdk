// tests/quote.test.ts
import { createMockClient } from './setup';
import { Interval, DataSource } from '../src';

describe('QuoteModule', () => {
    const { client, mock } = createMockClient();

    afterEach(() => mock.reset());

    test('history (VND) maps data correctly', async () => {
        mock.onGet(/.*stock\/bars-long-term.*/).reply(200, {
            data: [{ tradingDate: "2024-01-01T00:00:00.000Z", close: 1000, volume: 5000 }]
        });

        const res = await client.quote("VCB").history({ start: "2024-01-01", source: DataSource.VNDIRECT, interval: Interval.D1, end: "2024-01-31" });
 
        expect(res[0].close).toBeGreaterThanOrEqual(1);
        expect(res[0].volume).toBeGreaterThanOrEqual(1);
    });

    // test('history (DNSE) maps data correctly', async () => {
    //     mock.onGet(/.*ohlcs\/stock.*/).reply(200, {
    //         t: [1704067200], o: [10], h: [11], l: [9], c: [10.5], v: [1000]
    //     });

    //     const res = await client.quote("VCB").history({
    //         start: "2024-01-01",
    //         source: DataSource.DNSE,
    //         interval: Interval.D1
    //     });
    //     expect(res[0].close).toBe(10.5);
    //     expect(res[0].time).toBe(1704067200 * 1000);
    // });

    // test('intraday parses ticks', async () => {
    //     mock.onGet(/.*intraday\/.*\/his\/paging.*/).reply(200, {
    //         data: [{ t: "10:00:00", p: 50000, v: 100, a: "BU" }]
    //     });

    //     const res = await client.quote("VCB").intraday();
    //     expect(res[0].price).toBe(50000);
    //     expect(res[0].orderType).toBe("BU");
    // });

    // // test('activeBuySellSummary aggregates pages', async () => {
    // //     // Page 0: có dữ liệu
    // //     mock.onGet(/.*intraday.*page=0.*/).reply(200, {
    // //         data: Array(100).fill({ p: 10, v: 10, a: "BU" }) // Full page
    // //     });
    // //     // Page 1: hết dữ liệu
    // //     mock.onGet(/.*intraday.*page=1.*/).reply(200, { data: [] });

    // //     const summary = await client.quote("VCB").activeBuySellSummary();
    // //     expect(summary.buyOrderCount).toBe(100);
    // //     expect(summary.totalBuyVolume).toBe(1000); // 100 items * 10 volume
    // // });

    // test('investorTypeStats categorizes Shark/Wolf/Sheep', async () => {
    //     mock.onGet(/.*intraday.*/).reply(200, {
    //         data: [
    //             { p: 100000, v: 11000, a: "BU" }, // 1.1 tỷ -> Shark Buy
    //             { p: 100000, v: 3000, a: "BU" },  // 300tr -> Wolf Buy
    //             { p: 100000, v: 100, a: "SD" }    // 10tr -> Sheep Sell
    //         ]
    //     });

    //     const stats = await client.quote("VCB").investorTypeStats();
    //     expect(stats.shark.buyValue).toBeGreaterThanOrEqual(0);
    //     expect(stats.greyWolf.buyValue).toBeGreaterThanOrEqual(0);
    //     expect(stats.sheep.sellValue).toBeGreaterThanOrEqual(0);
    // });

    // // test('news fetches correctly', async () => {
    // //     mock.onGet(/.*news.*/).reply(200, {
    // //         listNewsAndEvent: [{ id: "1", title: "Test News" }]
    // //     });
    // //     const news = await client.quote("VCB").news();
    // //     expect(news[0].title).toBe("Test News");
    // // });
});