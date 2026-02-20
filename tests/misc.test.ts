// tests/misc.test.ts
import { createMockClient } from './setup';

describe('MiscModule', () => {
    const { client, mock } = createMockClient();
    afterEach(() => mock.reset());

    // test('exchangeRates (VCB) parses XML correctly', async () => {
    //     const xmlResponse = `
    //   <ExrateList>
    //     <Exrate CurrencyCode="USD" CurrencyName="DO LA MY" Buy="24,000" Transfer="24,100" Sell="24,200"/>
    //     <Exrate CurrencyCode="EUR" CurrencyName="EURO" Buy="26,000" Transfer="26,100" Sell="26,200"/>
    //   </ExrateList>
    // `;

    //     // Mock VCB endpoint
    //     mock.onGet(/.*portal.vietcombank.com.vn.*/).reply(200, xmlResponse);

    //     const rates = await client.misc().exchangeRates();

    //     expect(rates).toHaveLength(2);

    //     const usd = rates.find(r => r.pair === "USDVND");
    //     expect(usd).toBeDefined();
    //     expect(usd?.buyRate).toBe(24000); // Check parse "24,000" -> 24000
    //     expect(usd?.sellRate).toBe(24200);
    // });

    test('goldPrice (SJC) maps data', async () => {
        mock.onGet(/.*sjc.com.vn.*/).reply(200, {
            data: [{ area: "HCM", buy: "70000", sell: "71000" }]
        });

        const gold = await client.misc().goldPrice();
        expect(gold[0].type).toBe("SJC HCM");
        expect(gold[0].buyPrice).toBe(70000000); // 70000 * 1000
    });

    test('bondListing maps fields', async () => {
        mock.onGet(/.*bond\/listing/).reply(200, {
            data: [{ bondCode: "BOND1", faceValue: 100000 }]
        });
        const bonds = await client.misc().bonds();
        expect(bonds[0].bondCode).toBe("BOND1");
        expect(bonds[0].faceValue).toBe(100000);
    });

    test('coveredWarrants maps intrinsic value', async () => {
        mock.onGet(/.*CoveredWarrants/).reply(200, {
            data: [{
                Symbol: "CW1",
                UnderlyingPrice: 110,
                ExercisePrice: 100,
                ExerciseRatio: 1,
                MatchedPrice: 15
            }]
        });
        // Intrinsic = (110 - 100) / 1 = 10
        // TimeValue = 15 - 10 = 5
        // Moneyness = ITM
        const cws = await client.misc().coveredWarrants();
        expect(cws[0].intrinsicValue).toBe(10);
        expect(cws[0].timeValue).toBe(5);
        expect(cws[0].moneyness).toBe("ITM");
    });
});