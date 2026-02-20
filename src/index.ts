// ============================================================
// src/index.ts
// Entry point chính của thư viện vn-stock-sdk
// Export toàn bộ public API
// ============================================================

// ── Main Client ──────────────────────────────────────────────
export {
    VnStockClient,
    QuoteModule,
    CompanyModule,
    FinanceModule,
    ListingModule,
    TradingModule,
    MarketModule,
    MiscModule,
} from "./client";

// ── Types & Interfaces ───────────────────────────────────────
export type {
    // Config
    VnStockConfig,

    // OHLCV & Price
    OHLCVCandle,
    HistoryParams,
    IntradayTick,
    ActiveBuySellSummary,
    InvestorTypeStats,
    PriceBoardItem,

    // Company
    CompanyOverview,
    Shareholder,
    Officer,
    CorporateEvent,
    InsiderTrading,

    // Financial Reports
    FinancialParams,
    BalanceSheet,
    IncomeStatement,
    CashFlow,
    FinancialRatio,

    // Listing & Groups
    StockListing,
    StockGroup,
    IndustrySector,

    // Foreign Trading
    ForeignTrading,
    ProprietaryTrading,

    // Market
    MarketIndex,
    MarketOverview,

    // Screener
    ScreenerFilter,
    ScreenerResult,

    // Bonds & Derivatives
    Bond,
    FuturesContract,
    CoveredWarrant,

    // News & Events
    NewsItem,
    MarketEvent,

    // Misc
    ExchangeRate,
    GoldPrice,

    // Pagination
    PaginatedResponse,
    ApiResponse,
} from "./types";

// ── Enums ─────────────────────────────────────────────────────
export {
    Exchange,
    DataSource,
    Interval,
    ReportPeriod,
    TraderType,
} from "./types";

// ── Utilities ─────────────────────────────────────────────────
export {
    VnStockError,
    dateToTimestamp,
    timestampToDate,
    today,
    validateSymbol,
} from "./utils/http";

// ── Direct API Functions (Advanced Usage) ────────────────────
// Dành cho người dùng muốn dùng trực tiếp các hàm không qua client

// TCBS
export {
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

// DNSE
export {
    fetchDnseOHLCV,
    fetchDnseDerivativeOHLCV,
    fetchDnseListing,
    fetchDnseFuturesContracts,
    fetchDnseIndexOHLCV,
    getDnseIntervalLimits,
} from "./modules/dnse";

// VCI/SSI
export {
    fetchAllListing,
    fetchIndexComponents,
    fetchAllIndexGroups,
    fetchIndustrySectors,
    fetchPriceBoard,
    fetchForeignRoomByExchange,
} from "./modules/vci";

// Misc
export {
    fetchVcbExchangeRates,
    fetchSjcGoldPrice,
    fetchBondListing,
    fetchBondDetail,
    fetchCoveredWarrants,
    fetchFundListing,
    fetchFundNavHistory,
    SUPPORTED_CURRENCIES,
} from "./modules/misc";

// ── Constants ──────────────────────────────────────────────────

/**
 * Danh sách tên các chỉ số thị trường được hỗ trợ
 */
export const SUPPORTED_INDICES = {
    TCBS: [
        "VNINDEX",
        "HNXIndex",
        "UpcomIndex",
        "VN30",
        "VNMidCap",
        "VNSmallCap",
        "HNX30",
        "VNAllShare",
        "VNX50",
        "VNXALL",
    ],
    DNSE: [
        "VNINDEX",
        "HNXINDEX",
        "UPCOMINDEX",
        "VN30",
        "HNX30",
        "VNMidCap",
        "VNSmallCap",
    ],
} as const;

/**
 * Danh sách nhóm chỉ số được hỗ trợ
 */
export const INDEX_GROUPS = [
    "VN30",
    "VN100",
    "VNMidCap",
    "VNSmallCap",
    "VNAllShare",
    "HNX30",
    "HNXLargeCap",
    "HNXMidCap",
    "HNXSmallCap",
    "UPCOM50",
    "UPCOMLARGE",
    "UPCOMMID",
    "UPCOMSMALL",
    "VNXALL",
    "VNX50",
] as const;

/**
 * Phiên bản của thư viện
 */
export const VERSION = "1.0.0";