import { VnStockClient, Interval, DataSource, ReportPeriod } from '../src';

// Lưu ý: Các test này gọi API thật nên có thể chậm hoặc fail nếu mạng lỗi
describe('Live Integration Tests (Real API Calls)', () => {
    const client = new VnStockClient({ debug: true }); // Bật debug để xem log nếu lỗi
    const TEST_SYMBOL = "HPG";

    // test('Quote: fetch history from TCBS', async () => {
    //     const data = await client.quote(TEST_SYMBOL).history({
    //         start: "2024-01-01",
    //         end: "2024-01-30",
    //         source: DataSource.TCBS
    //     });
    //     console.log(`TCBS History: ${data.length} records`);
    //     expect(data.length).toBeGreaterThan(0);
    //     expect(data[0].close).toBeGreaterThan(0);
    // });

    // test('Quote: fetch intraday', async () => {
    //     const ticks = await client.quote(TEST_SYMBOL).intraday();
    //     console.log(`Intraday Ticks: ${ticks.length}`);
    //     // Intraday có thể rỗng nếu ngoài giờ hoặc mới bắt đầu phiên, nhưng không được throw error
    //     expect(Array.isArray(ticks)).toBe(true);
    // });

    // test('Finance: fetch balance sheet', async () => {
    //     const bs = await client.finance(TEST_SYMBOL).balanceSheet(ReportPeriod.YEAR, 2);
    //     console.log(`Balance Sheet: Got ${bs.length} years`);
    //     expect(bs.length).toBeGreaterThan(0);
    //     expect(bs[0].totalAssets).toBeGreaterThan(0);
    // });

    // test('Company: fetch overview', async () => {
    //     const overview = await client.company(TEST_SYMBOL).overview();
    //     console.log(`Company: ${overview.name}`);
    //     expect(overview.symbol).toBe(TEST_SYMBOL);
    //     expect(overview.marketCap).toBeGreaterThan(0);
    // });

    // test('Listing: fetch all stocks', async () => {
    //     const stocks = await client.listing().all();
    //     console.log("stocks ==> ",stocks)
    //     console.log(`Total stocks listed: ${stocks.length}`);
    //     expect(stocks.length).toBeGreaterThan(100); // Ít nhất phải có vài trăm mã
    // }, 60000); // Timeout cao cho listing

    // test('Market: fetch VNINDEX', async () => {
    //     const index = await client.market().index("VNINDEX", "2024-01-01");
    //     expect(index.length).toBeGreaterThan(0);
    // });

    test('Misc: fetch Exchange Rates (VCB)', async () => {
        const rates = await client.misc().exchangeRates();
        console.log(`Exchange Rates count: ${rates.length}`);
        expect(rates.length).toBeGreaterThan(0);
        const usd = rates.find(r => r.pair === 'USDVND');
        expect(usd).toBeDefined();
    });
});