// tests/finance.test.ts
import { createMockClient } from './setup';
import { ReportPeriod } from '../src';

describe('FinanceModule', () => {
    const { client, mock } = createMockClient();
    afterEach(() => mock.reset());

    // test('balanceSheet maps fields', async () => {
    //     mock.onGet(/.*balancesheet/).reply(200, {
    //         listBalanceSheet: [{ year: 2023, asset: 1000, equity: 500 }]
    //     });
    //     const res = await client.finance("VIC").balanceSheet();
    //     expect(res[0].totalAssets).toBe(1000);
    //     expect(res[0].equity).toBe(500);
    // });

    // test('incomeStatement maps fields', async () => {
    //     mock.onGet(/.*incomestatement/).reply(200, {
    //         listIncomeStatement: [{ revenue: 2000, postTaxProfit: 200 }]
    //     });
    //     const res = await client.finance("VCB").incomeStatement();
    //     expect(res[0].revenue).toBe(2000);
    //     expect(res[0].netProfit).toBe(200);
    // });

    // test('cashFlow maps fields', async () => {
    //     mock.onGet(/.*cashflow/).reply(200, {
    //         listCashFlow: [{ operationCashFlow: 300 }]
    //     });
    //     const res = await client.finance("VCB").cashFlow();
    //     expect(res[0].operatingCashFlow).toBe(300);
    // });

    // test('ratio maps fields', async () => {
    //     mock.onGet(/.*financialratio/).reply(200, {
    //         listFinancialRatio: [{ priceToEarning: 15, roe: 0.2 }]
    //     });
    //     const res = await client.finance("VCB").ratio();
    //     expect(res[0].pe).toBe(15);
    //     expect(res[0].roe).toBe(20);
    // });

    test('finance.all() calls all endpoints', async () => {
        // Mock tất cả endpoint
        mock.onGet(/.*balancesheet/).reply(200, { listBalanceSheet: [] });
        mock.onGet(/.*incomestatement/).reply(200, { listIncomeStatement: [] });
        mock.onGet(/.*cashflow/).reply(200, { listCashFlow: [] });
        mock.onGet(/.*financialratio/).reply(200, { listFinancialRatio: [] });

        const all = await client.finance("VCB").all(ReportPeriod.YEAR);
        expect(all.balanceSheet).toBeDefined();
        expect(all.incomeStatement).toBeDefined();
        expect(all.cashFlow).toBeDefined();
        expect(all.ratio).toBeDefined();
    });
});