

import { AxiosInstance } from "axios";
import {
    VnStockConfig,
    OHLCVCandle,
    IntradayTick,
    ActiveBuySellSummary,
    InvestorTypeStats,
    CompanyOverview,
    Shareholder,
    Officer,
    CorporateEvent,
    InsiderTrading,
    BalanceSheet,
    IncomeStatement,
    CashFlow,
    FinancialRatio,
    ForeignTrading,
    PriceBoardItem,
    StockListing,
    StockGroup,
    IndustrySector,
    MarketIndex,
    ScreenerFilter,
    ScreenerResult,
    NewsItem,
    ExchangeRate,
    GoldPrice,
    Bond,
    CoveredWarrant,
    FuturesContract,
    Interval,
    ReportPeriod,
    DataSource,
    Exchange,
} from "./types";

import { createHttpClient, today } from "./utils/http";

// Import TCBS functions
import {
    fetchTcbsOHLCV,
    fetchTcbsIntraday,
    fetchTcbsActiveBuySellSummary,
    fetchTcbsInvestorTypeStats,
    fetchTcbsCompanyOverview,
    fetchTcbsShareholders,
    fetchTcbsOfficers,
    fetchTcbsCorporateEvents,
    fetchTcbsInsiderTrading,
    fetchTcbsBalanceSheet,
    fetchTcbsIncomeStatement,
    fetchTcbsCashFlow,
    fetchTcbsFinancialRatio,
    fetchTcbsForeignTrading,
    fetchTcbsNews,
    fetchTcbsMarketIndex,
    fetchTcbsScreener,
} from "./modules/tcbs";

// Import DNSE functions
import {
    fetchDnseOHLCV,
    fetchDnseDerivativeOHLCV,
    fetchDnseListing,
    fetchDnseFuturesContracts,
    fetchDnseIndexOHLCV,
    getDnseIntervalLimits,
} from "./modules/dnse";

// Import VCI/SSI functions
import {
    fetchAllListing,
    fetchIndexComponents,
    fetchAllIndexGroups,
    fetchIndustrySectors,
    fetchPriceBoard,
    fetchForeignRoomByExchange,
} from "./modules/vci";

// Import Misc functions
import {
    fetchVcbExchangeRates,
    fetchSjcGoldPrice,
    fetchBondListing,
    fetchBondDetail,
    fetchCoveredWarrants,
    fetchFundListing,
    fetchFundNavHistory,
} from "./modules/misc";
import { fetchVndirectOHLCV } from "./modules/vndirect";

// ────────────────────────────────────────────────────────────
// QUOTE MODULE CLASS
// Quản lý dữ liệu giá cho một mã cổ phiếu
// ────────────────────────────────────────────────────────────

/**
 * Module quản lý dữ liệu giá cho một mã cổ phiếu
 * Khởi tạo qua: client.quote("VCB")
 */
export class QuoteModule {
    private readonly client: AxiosInstance;
    private readonly config: VnStockConfig;

    constructor(
        private readonly symbol: string,
        client: AxiosInstance,
        config: VnStockConfig
    ) {
        this.client = client;
        this.config = config;
    }

    /**
     * Lấy dữ liệu OHLCV lịch sử
     *
     * @param params.start - Ngày bắt đầu (YYYY-MM-DD). Mặc định: 1 năm trước
     * @param params.end - Ngày kết thúc (YYYY-MM-DD). Mặc định: hôm nay
     * @param params.interval - Khung thời gian. Mặc định: D1 (1 ngày)
     * @param params.source - Nguồn dữ liệu: TCBS (ngày, dài hạn) hoặc DNSE (đa khung giờ)
     *
     * @example
     * const candles = await quote.history({
     *   start: "2023-01-01",
     *   end: "2024-01-01",
     *   interval: Interval.D1,
     *   source: DataSource.TCBS
     * })
     */
    async history({
        start,
        end = today(),
        interval = Interval.D1,
        source = DataSource.TCBS,
    }: {
        start: string;
        end?: string;
        interval?: Interval;
        source?: DataSource;
    }): Promise<OHLCVCandle[]> {

        if (source === DataSource.DNSE) {
            return fetchDnseOHLCV(this.client, this.symbol, start, end, interval, this.config.debug);
        }
        if (source === DataSource.VNDIRECT) {
            return fetchVndirectOHLCV(this.client, this.symbol, start, end, interval, this.config.debug);
        }
        // Mặc định dùng TCBS (chỉ hỗ trợ resolution D, dài hạn hơn)
        return fetchTcbsOHLCV(this.client, this.symbol, start, end, this.config.debug);
    }

    /**
     * Lấy dữ liệu khớp lệnh intraday (trong phiên)
     *
     * Phân loại lệnh:
     * - "BU": Chủ động mua (Active Buy) - áp lực mua mạnh
     * - "SD": Chủ động bán (Active Sell) - áp lực bán mạnh
     * - "": Lệnh ATC/ATO hoặc không xác định
     *
     * @param page - Trang (bắt đầu từ 0)
     * @param pageSize - Số lệnh mỗi trang (tối đa 100)
     *
     * @example
     * const ticks = await quote.intraday(0, 100)
     * const buyTicks = ticks.filter(t => t.orderType === "BU")
     */
    async intraday(page = 0, pageSize = 100): Promise<IntradayTick[]> {
        return fetchTcbsIntraday(this.client, this.symbol, page, pageSize, this.config.debug);
    }

    /**
     * Lấy thống kê tổng hợp chủ động mua/bán trong phiên
     * Tự động gộp tối đa 1000 lệnh từ nhiều trang
     *
     * Hữu ích để phân tích áp lực mua/bán:
     * - netVolume > 0: áp lực mua đang chiếm ưu thế
     * - netVolume < 0: áp lực bán đang chiếm ưu thế
     *
     * @example
     * const summary = await quote.activeBuySellSummary()
     * console.log(`Net Volume: ${summary.netVolume}`) // dương = áp lực mua
     */
    async activeBuySellSummary(maxPages = 10): Promise<ActiveBuySellSummary> {
        return fetchTcbsActiveBuySellSummary(this.client, this.symbol, maxPages, this.config.debug);
    }

    /**
     * Phân tích lệnh theo loại nhà đầu tư (Shark/Grey Wolf/Sheep)
     * Phân loại dựa trên giá trị lệnh:
     * - Cá mập (Shark): giá trị lệnh > 1 tỷ VND
     * - Sói xám (Grey Wolf): 200 triệu ≤ giá trị ≤ 1 tỷ VND
     * - Cừu (Sheep): giá trị < 200 triệu VND
     *
     * @example
     * const stats = await quote.investorTypeStats()
     * console.log(`Cá mập mua: ${stats.shark.buyVolume} CP`)
     */
    async investorTypeStats(): Promise<InvestorTypeStats> {
        return fetchTcbsInvestorTypeStats(this.client, this.symbol, this.config.debug);
    }

    /**
     * Lấy tin tức liên quan đến mã cổ phiếu
     * @param limit - Số lượng tin tức (mặc định: 20)
     */
    async news(limit = 20): Promise<NewsItem[]> {
        return fetchTcbsNews(this.client, this.symbol, limit, this.config.debug);
    }
}

// ────────────────────────────────────────────────────────────
// COMPANY MODULE CLASS
// ────────────────────────────────────────────────────────────

/**
 * Module thông tin công ty
 * Khởi tạo qua: client.company("VCB")
 */
export class CompanyModule {
    constructor(
        private readonly symbol: string,
        private readonly client: AxiosInstance,
        private readonly config: VnStockConfig
    ) { }

    /**
     * Thông tin tổng quan công ty
     * Bao gồm: tên, sàn, ngành, mô tả, vốn điều lệ, số cổ phiếu lưu hành, ...
     *
     * @example
     * const overview = await company.overview()
     * console.log(overview.name, overview.industry)
     */
    async overview(): Promise<CompanyOverview> {
        return fetchTcbsCompanyOverview(this.client, this.symbol, this.config.debug);
    }

    /**
     * Danh sách cổ đông lớn (nắm > 5% vốn)
     *
     * @example
     * const shareholders = await company.shareholders()
     */
    async shareholders(): Promise<Shareholder[]> {
        return fetchTcbsShareholders(this.client, this.symbol, this.config.debug);
    }

    /**
     * Danh sách lãnh đạo và HĐQT
     *
     * @example
     * const officers = await company.officers()
     */
    async officers(): Promise<Officer[]> {
        return fetchTcbsOfficers(this.client, this.symbol, this.config.debug);
    }

    /**
     * Lịch sử sự kiện doanh nghiệp
     * (cổ tức, phát hành thêm cổ phiếu, ĐHCĐ, chia tách, ...)
     *
     * @example
     * const events = await company.events()
     */
    async events(): Promise<CorporateEvent[]> {
        return fetchTcbsCorporateEvents(this.client, this.symbol, this.config.debug);
    }

    /**
     * Giao dịch nội bộ (Ban lãnh đạo/cổ đông lớn mua bán)
     *
     * @example
     * const insiders = await company.insiderTrading()
     */
    async insiderTrading(): Promise<InsiderTrading[]> {
        return fetchTcbsInsiderTrading(this.client, this.symbol, this.config.debug);
    }

    /**
     * Giao dịch nước ngoài theo lịch sử
     *
     * @param start - Ngày bắt đầu (YYYY-MM-DD)
     * @param end - Ngày kết thúc (YYYY-MM-DD)
     *
     * @example
     * const foreign = await company.foreignTrading("2024-01-01", "2024-12-31")
     */
    async foreignTrading(start: string, end = today()): Promise<ForeignTrading[]> {
        return fetchTcbsForeignTrading(this.client, this.symbol, start, end, this.config.debug);
    }
}

// ────────────────────────────────────────────────────────────
// FINANCE MODULE CLASS
// ────────────────────────────────────────────────────────────

/**
 * Module báo cáo tài chính
 * Khởi tạo qua: client.finance("VCB")
 */
export class FinanceModule {
    constructor(
        private readonly symbol: string,
        private readonly client: AxiosInstance,
        private readonly config: VnStockConfig
    ) { }

    /**
     * Bảng cân đối kế toán (Balance Sheet)
     *
     * @param period - "year" | "quarter"
     * @param limit - Số kỳ trả về (mặc định: 8)
     *
     * @example
     * const bs = await finance.balanceSheet("year", 5)
     * console.log(bs[0].totalAssets) // tổng tài sản kỳ mới nhất
     */
    async balanceSheet(
        period: ReportPeriod = ReportPeriod.YEAR,
        limit = 8
    ): Promise<BalanceSheet[]> {
        return fetchTcbsBalanceSheet(this.client, this.symbol, period, limit, this.config.debug);
    }

    /**
     * Kết quả hoạt động kinh doanh (Income Statement)
     *
     * @param period - "year" | "quarter"
     * @param limit - Số kỳ trả về
     *
     * @example
     * const income = await finance.incomeStatement("quarter", 8)
     * console.log(income[0].revenue) // doanh thu
     */
    async incomeStatement(
        period: ReportPeriod = ReportPeriod.YEAR,
        limit = 8
    ): Promise<IncomeStatement[]> {
        return fetchTcbsIncomeStatement(this.client, this.symbol, period, limit, this.config.debug);
    }

    /**
     * Lưu chuyển tiền tệ (Cash Flow Statement)
     *
     * @param period - "year" | "quarter"
     * @param limit - Số kỳ trả về
     *
     * @example
     * const cf = await finance.cashFlow("year")
     * console.log(cf[0].freeCashFlow) // free cash flow
     */
    async cashFlow(
        period: ReportPeriod = ReportPeriod.YEAR,
        limit = 8
    ): Promise<CashFlow[]> {
        return fetchTcbsCashFlow(this.client, this.symbol, period, limit, this.config.debug);
    }

    /**
     * Chỉ số tài chính (Financial Ratios)
     * Bao gồm: P/E, P/B, ROE, ROA, D/E, Current Ratio, ...
     *
     * @param period - "year" | "quarter"
     * @param limit - Số kỳ trả về
     *
     * @example
     * const ratios = await finance.ratio("year")
     * console.log(ratios[0].roe) // ROE kỳ mới nhất (%)
     */
    async ratio(
        period: ReportPeriod = ReportPeriod.YEAR,
        limit = 8
    ): Promise<FinancialRatio[]> {
        return fetchTcbsFinancialRatio(this.client, this.symbol, period, limit, this.config.debug);
    }

    /**
     * Lấy toàn bộ báo cáo tài chính trong một lần gọi
     * (Balance Sheet + Income Statement + Cash Flow + Ratios)
     *
     * @param period - "year" | "quarter"
     * @param limit - Số kỳ trả về
     *
     * @example
     * const all = await finance.all("year", 5)
     */
    async all(
        period: ReportPeriod = ReportPeriod.YEAR,
        limit = 8
    ): Promise<{
        balanceSheet: BalanceSheet[];
        incomeStatement: IncomeStatement[];
        cashFlow: CashFlow[];
        ratio: FinancialRatio[];
    }> {
        const [balanceSheet, incomeStatement, cashFlow, ratio] = await Promise.all([
            this.balanceSheet(period, limit),
            this.incomeStatement(period, limit),
            this.cashFlow(period, limit),
            this.ratio(period, limit),
        ]);

        return { balanceSheet, incomeStatement, cashFlow, ratio };
    }
}

// ────────────────────────────────────────────────────────────
// LISTING MODULE CLASS
// ────────────────────────────────────────────────────────────

/**
 * Module quản lý danh sách mã và nhóm chứng khoán
 * Khởi tạo qua: client.listing()
 */
export class ListingModule {
    constructor(
        private readonly client: AxiosInstance,
        private readonly config: VnStockConfig
    ) { }

    /**
     * Lấy toàn bộ danh sách mã chứng khoán niêm yết (HOSE + HNX + UPCOM)
     *
     * @param source - Nguồn dữ liệu (SSI mặc định, DNSE fallback)
     *
     * @example
     * const allStocks = await listing.all()
     * const hoseOnly = allStocks.filter(s => s.exchange === "HOSE")
     */
    async all(source: DataSource = DataSource.SSI): Promise<StockListing[]> {
        if (source === DataSource.DNSE) {
            return fetchDnseListing(this.client, this.config.debug);
        }
        return fetchAllListing(this.client, this.config.debug);
    }

    /**
     * Lấy danh sách mã theo sàn giao dịch
     *
     * @param exchange - Sàn: HOSE | HNX | UPCOM
     *
     * @example
     * const hoseStocks = await listing.byExchange(Exchange.HOSE)
     */
    async byExchange(exchange: Exchange): Promise<StockListing[]> {
        const all = await this.all();
        return all.filter(
            (s) => s.exchange.toUpperCase() === exchange.toUpperCase()
        );
    }

    /**
     * Lấy danh sách mã trong một nhóm chỉ số
     *
     * Các nhóm: VN30, VN100, VNMidCap, VNSmallCap, VNAllShare,
     *           HNX30, HNXLargeCap, HNXMidCap, HNXSmallCap,
     *           UPCOM50, UPCOMLARGE, UPCOMMID, UPCOMSMALL
     *
     * @param indexName - Tên nhóm chỉ số
     *
     * @example
     * const vn30 = await listing.indexGroup("VN30")
     * console.log(vn30.symbols) // ["VCB", "HPG", "VNM", ...]
     */
    async indexGroup(indexName: string): Promise<StockGroup> {
        return fetchIndexComponents(this.client, indexName, this.config.debug);
    }

    /**
     * Lấy tất cả các nhóm chỉ số và thành phần
     *
     * @example
     * const groups = await listing.allIndexGroups()
     */
    async allIndexGroups(): Promise<StockGroup[]> {
        return fetchAllIndexGroups(this.client, this.config.debug);
    }

    /**
     * Lấy danh mục phân loại ngành (ICB)
     *
     * @example
     * const sectors = await listing.sectors()
     */
    async sectors(): Promise<IndustrySector[]> {
        return fetchIndustrySectors(this.client, this.config.debug);
    }
}

// ────────────────────────────────────────────────────────────
// TRADING MODULE CLASS
// ────────────────────────────────────────────────────────────

/**
 * Module dữ liệu giao dịch thị trường
 * Khởi tạo qua: client.trading()
 */
export class TradingModule {
    constructor(
        private readonly client: AxiosInstance,
        private readonly config: VnStockConfig
    ) { }

    /**
     * Lấy bảng giá realtime cho nhiều mã cùng lúc
     * Bao gồm: bid/ask 3 bước, khối lượng nước ngoài, room, P/E, P/B, ...
     *
     * @param symbols - Danh sách mã (tối đa 200 mã)
     *
     * @example
     * const board = await trading.priceBoard(["VCB", "HPG", "VNM"])
     * const vcb = board.find(b => b.symbol === "VCB")
     */
    async priceBoard(symbols: string[]): Promise<PriceBoardItem[]> {
        return fetchPriceBoard(this.client, symbols, this.config.debug);
    }

    /**
     * Dữ liệu room nước ngoài toàn thị trường theo sàn
     *
     * @param exchange - Sàn giao dịch
     * @param date - Ngày cụ thể (YYYY-MM-DD), null = hôm nay
     *
     * @example
     * const rooms = await trading.foreignRoom(Exchange.HOSE)
     */
    async foreignRoom(exchange: Exchange = Exchange.HOSE, date?: string) {
        return fetchForeignRoomByExchange(this.client, exchange, date, this.config.debug);
    }
}

// ────────────────────────────────────────────────────────────
// MARKET MODULE CLASS
// ────────────────────────────────────────────────────────────

/**
 * Module dữ liệu thị trường tổng quan
 * Khởi tạo qua: client.market()
 */
export class MarketModule {
    constructor(
        private readonly client: AxiosInstance,
        private readonly config: VnStockConfig
    ) { }

    /**
     * Lấy lịch sử chỉ số thị trường
     *
     * Các chỉ số TCBS: VNINDEX, HNXIndex, UpcomIndex, VN30, VNMidCap, VNSmallCap, HNX30
     * Các chỉ số DNSE: VNINDEX, HNXINDEX, UPCOMINDEX, VN30, HNX30, VNMidCap, VNSmallCap
     *
     * @param indexName - Tên chỉ số (VD: "VNINDEX")
     * @param start - Ngày bắt đầu (YYYY-MM-DD)
     * @param end - Ngày kết thúc (YYYY-MM-DD)
     * @param interval - Khung thời gian (chỉ DNSE hỗ trợ phút)
     * @param source - Nguồn dữ liệu
     *
     * @example
     * const vnindex = await market.index("VNINDEX", "2024-01-01", "2024-12-31")
     */
    async index(
        indexName: string,
        start: string,
        end = today(),
        interval: Interval = Interval.D1,
        source: DataSource = DataSource.TCBS
    ): Promise<MarketIndex[] | OHLCVCandle[]> {
        if (source === DataSource.DNSE) {
            return fetchDnseIndexOHLCV(this.client, indexName, start, end, interval, this.config.debug);
        }
        return fetchTcbsMarketIndex(this.client, indexName, start, end, this.config.debug);
    }

    /**
     * Sàng lọc cổ phiếu theo bộ tiêu chí
     *
     * @param filter - Tiêu chí lọc (P/E, P/B, ROE, vốn hoá, ngành, ...)
     * @param limit - Số kết quả tối đa (mặc định: 50)
     *
     * @example
     * const results = await market.screener({
     *   exchange: Exchange.HOSE,
     *   minROE: 15,
     *   maxPE: 20,
     *   minMarketCap: 1_000_000_000_000 // 1 nghìn tỷ VND
     * })
     */
    async screener(filter: ScreenerFilter = {}, limit = 50): Promise<ScreenerResult[]> {
        return fetchTcbsScreener(this.client, filter, limit, this.config.debug);
    }

    /**
     * Lấy dữ liệu OHLCV cho hợp đồng phái sinh (VN30F)
     *
     * @param symbol - Mã hợp đồng (VD: "VN30F2503")
     * @param start - Ngày bắt đầu
     * @param end - Ngày kết thúc
     * @param interval - Khung thời gian
     *
     * @example
     * const futures = await market.derivativeHistory("VN30F2503", "2024-01-01", "2024-03-31")
     */
    async derivativeHistory(
        symbol: string,
        start: string,
        end = today(),
        interval: Interval = Interval.D1
    ): Promise<OHLCVCandle[]> {
        return fetchDnseDerivativeOHLCV(this.client, symbol, start, end, interval, this.config.debug);
    }

    /**
     * Danh sách hợp đồng tương lai VN30F đang giao dịch
     *
     * @example
     * const contracts = await market.futuresContracts()
     */
    async futuresContracts(): Promise<FuturesContract[]> {
        return fetchDnseFuturesContracts(this.client, this.config.debug);
    }
}

// ────────────────────────────────────────────────────────────
// MISC MODULE CLASS (Ngoại hối, Vàng, Trái phiếu, Chứng quyền)
// ────────────────────────────────────────────────────────────

/**
 * Module dữ liệu bổ sung: ngoại hối, vàng, trái phiếu, chứng quyền
 * Khởi tạo qua: client.misc()
 */
export class MiscModule {
    constructor(
        private readonly client: AxiosInstance,
        private readonly config: VnStockConfig
    ) { }

    /**
     * Tỷ giá hối đoái từ Vietcombank
     * Bao gồm tỷ giá mua/bán/chuyển khoản cho 15+ loại ngoại tệ
     *
     * @param date - Ngày cụ thể (YYYY-MM-DD), null = hôm nay
     *
     * @example
     * const rates = await misc.exchangeRates()
     * const usd = rates.find(r => r.pair === "USDVND")
     */
    async exchangeRates(date?: string): Promise<ExchangeRate[]> {
        return fetchVcbExchangeRates(this.client, date, this.config.debug);
    }

    /**
     * Giá vàng SJC (mua vào và bán ra)
     *
     * @example
     * const gold = await misc.goldPrice()
     * console.log(`SJC bán ra: ${gold[0].sellPrice.toLocaleString()} VND/lượng`)
     */
    async goldPrice(): Promise<GoldPrice[]> {
        return fetchSjcGoldPrice(this.client, this.config.debug);
    }

    /**
     * Danh sách trái phiếu doanh nghiệp từ TCBS
     *
     * @param page - Trang (bắt đầu từ 0)
     * @param pageSize - Số trái phiếu mỗi trang
     *
     * @example
     * const bonds = await misc.bonds()
     */
    async bonds(page = 0, pageSize = 20): Promise<Bond[]> {
        return fetchBondListing(this.client, page, pageSize, this.config.debug);
    }

    /**
     * Chi tiết một trái phiếu cụ thể
     *
     * @param bondCode - Mã trái phiếu (VD: "TCB.H2025.01")
     *
     * @example
     * const bond = await misc.bondDetail("TCB.H2025.01")
     */
    async bondDetail(bondCode: string) {
        return fetchBondDetail(this.client, bondCode, this.config.debug);
    }

    /**
     * Danh sách chứng quyền đang giao dịch
     *
     * @param underlyingSymbol - Lọc theo mã cơ sở (VD: "VCB"). null = lấy tất cả
     *
     * @example
     * const warrants = await misc.coveredWarrants("VCB")
     * const itm = warrants.filter(w => w.moneyness === "ITM") // In the money
     */
    async coveredWarrants(underlyingSymbol?: string): Promise<CoveredWarrant[]> {
        return fetchCoveredWarrants(this.client, underlyingSymbol, this.config.debug);
    }

    /**
     * Danh sách quỹ mở (open-end funds)
     *
     * @example
     * const funds = await misc.funds()
     */
    async funds() {
        return fetchFundListing(this.client, this.config.debug);
    }

    /**
     * Lịch sử NAV của một quỹ đầu tư
     *
     * @param fundCode - Mã quỹ (VD: "TCBF", "VCBF-BCF")
     * @param start - Ngày bắt đầu (YYYY-MM-DD)
     * @param end - Ngày kết thúc (YYYY-MM-DD)
     *
     * @example
     * const nav = await misc.fundNav("TCBF", "2024-01-01", "2024-12-31")
     */
    async fundNav(fundCode: string, start: string, end = today()) {
        return fetchFundNavHistory(this.client, fundCode, start, end, this.config.debug);
    }

    /**
     * Thông tin giới hạn dữ liệu theo interval của DNSE
     * Hữu ích để thông báo người dùng về giới hạn
     *
     * @param interval - Khung thời gian
     *
     * @example
     * const info = misc.dnseIntervalInfo(Interval.M1)
     * console.log(info.description) // "Dữ liệu 1 phút: tối đa 90 ngày gần nhất"
     */
    dnseIntervalInfo(interval: Interval) {
        return getDnseIntervalLimits(interval);
    }
}

// ────────────────────────────────────────────────────────────
// MAIN CLIENT CLASS
// ────────────────────────────────────────────────────────────

/**
 * # VnStockClient
 *
 * Client chính để truy cập dữ liệu chứng khoán Việt Nam.
 * Hoàn toàn miễn phí, không cần API key, không cần đăng ký.
 *
 * ## Nguồn dữ liệu được hỗ trợ:
 * - **TCBS** (api.tcbs.com.vn): OHLCV ngày, intraday, báo cáo tài chính, công ty, screener
 * - **DNSE** (services.entrade.com.vn): OHLCV đa khung thời gian (1m đến 1 tháng), phái sinh
 * - **SSI** (fc-data.ssi.com.vn): Danh sách mã, bảng giá, nhóm chỉ số
 * - **VCB** (portal.vietcombank.com.vn): Tỷ giá ngoại tệ
 * - **SJC** (sjc.com.vn): Giá vàng
 *
 * ## Cách sử dụng:
 *
 * ```typescript
 * import { VnStockClient, Interval, DataSource, Exchange, ReportPeriod } from 'vn-stock-sdk'
 *
 * const client = new VnStockClient({ debug: true })
 *
 * // Dữ liệu giá lịch sử (OHLCV)
 * const candles = await client.quote("VCB").history({
 *   start: "2024-01-01",
 *   end: "2024-12-31",
 *   interval: Interval.D1
 * })
 *
 * // Dữ liệu 1 phút từ DNSE
 * const minuteData = await client.quote("VNM").history({
 *   start: "2024-12-01",
 *   interval: Interval.M1,
 *   source: DataSource.DNSE
 * })
 *
 * // Khớp lệnh intraday + phân tích chủ động mua/bán
 * const activeSummary = await client.quote("HPG").activeBuySellSummary()
 * console.log(`Áp lực mua: ${activeSummary.totalBuyVolume.toLocaleString()} CP`)
 *
 * // Thông tin công ty
 * const company = await client.company("VCB").overview()
 * const shareholders = await client.company("VCB").shareholders()
 *
 * // Báo cáo tài chính
 * const finance = client.finance("VCB")
 * const bs = await finance.balanceSheet(ReportPeriod.YEAR, 5)
 * const income = await finance.incomeStatement(ReportPeriod.QUARTER, 8)
 * const ratios = await finance.ratio()
 *
 * // Danh sách mã và nhóm
 * const allStocks = await client.listing().all()
 * const vn30 = await client.listing().indexGroup("VN30")
 *
 * // Sàng lọc cổ phiếu
 * const topROE = await client.market().screener({
 *   exchange: Exchange.HOSE,
 *   minROE: 20,
 *   maxPE: 15
 * })
 *
 * // Chỉ số thị trường
 * const vnindex = await client.market().index("VNINDEX", "2024-01-01")
 *
 * // Tỷ giá và vàng
 * const usdRate = await client.misc().exchangeRates()
 * const goldPrice = await client.misc().goldPrice()
 * ```
 */
export class VnStockClient {
    private readonly httpClient: AxiosInstance;
    private readonly config: VnStockConfig;

    /**
     * Khởi tạo VnStockClient
     *
     * @param config - Cấu hình tuỳ chọn
     * @param config.timeout - Timeout mỗi request (ms). Mặc định: 30000
     * @param config.retries - Số lần thử lại khi lỗi. Mặc định: 3
     * @param config.retryDelay - Delay giữa các lần thử (ms). Mặc định: 1000
     * @param config.debug - Bật log debug. Mặc định: false
     * @param config.userAgent - User-Agent tuỳ chỉnh
     * @param config.extraHeaders - Headers tuỳ chỉnh thêm vào mỗi request
     *
     * @example
     * // Khởi tạo với cấu hình mặc định
     * const client = new VnStockClient()
     *
     * // Khởi tạo với debug và timeout dài hơn
     * const client = new VnStockClient({ debug: true, timeout: 60_000 })
     */
    constructor(config: VnStockConfig = {}) {
        this.config = {
            timeout: 30_000,
            retries: 3,
            retryDelay: 1000,
            debug: false,
            ...config,
        };
        this.httpClient = createHttpClient(this.config);
    }

    /**
     * Module dữ liệu giá cho một mã cổ phiếu
     *
     * @param symbol - Mã chứng khoán (VD: "VCB", "HPG")
     *
     * @example
     * const quote = client.quote("VCB")
     * const candles = await quote.history({ start: "2024-01-01" })
     */
    quote(symbol: string): QuoteModule {
        return new QuoteModule(symbol, this.httpClient, this.config);
    }

    /**
     * Module thông tin công ty
     *
     * @param symbol - Mã chứng khoán
     *
     * @example
     * const company = client.company("VCB")
     * const overview = await company.overview()
     */
    company(symbol: string): CompanyModule {
        return new CompanyModule(symbol, this.httpClient, this.config);
    }

    /**
     * Module báo cáo tài chính
     *
     * @param symbol - Mã chứng khoán
     *
     * @example
     * const finance = client.finance("VCB")
     * const bs = await finance.balanceSheet()
     */
    finance(symbol: string): FinanceModule {
        return new FinanceModule(symbol, this.httpClient, this.config);
    }

    /**
     * Module danh sách mã và nhóm chứng khoán
     *
     * @example
     * const listing = client.listing()
     * const allStocks = await listing.all()
     */
    listing(): ListingModule {
        return new ListingModule(this.httpClient, this.config);
    }

    /**
     * Module giao dịch thị trường (bảng giá, room ngoại)
     *
     * @example
     * const trading = client.trading()
     * const board = await trading.priceBoard(["VCB", "HPG"])
     */
    trading(): TradingModule {
        return new TradingModule(this.httpClient, this.config);
    }

    /**
     * Module dữ liệu thị trường tổng quan (index, screener, phái sinh)
     *
     * @example
     * const market = client.market()
     * const index = await market.index("VNINDEX", "2024-01-01")
     */
    market(): MarketModule {
        return new MarketModule(this.httpClient, this.config);
    }

    /**
     * Module dữ liệu bổ sung (ngoại hối, vàng, trái phiếu, chứng quyền, quỹ)
     *
     * @example
     * const misc = client.misc()
     * const gold = await misc.goldPrice()
     */
    misc(): MiscModule {
        return new MiscModule(this.httpClient, this.config);
    }
}