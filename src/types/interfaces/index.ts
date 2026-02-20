// ============================================================
// src/types/index.ts
// Toàn bộ TypeScript types cho thư viện vn-stock-sdk
// ============================================================

// ────────────────────────────────────────────────────────────
// ENUMS
// ────────────────────────────────────────────────────────────

/**
 * Sàn giao dịch chứng khoán Việt Nam
 */
export enum Exchange {
    HOSE = "HOSE", // Sở Giao dịch Chứng khoán TP.HCM
    HNX = "HNX",   // Sở Giao dịch Chứng khoán Hà Nội
    UPCOM = "UPCOM", // Thị trường UPCoM
}

/**
 * Nguồn dữ liệu được hỗ trợ
 */
export enum DataSource {
    TCBS = "TCBS",   // Techcom Securities (api.tcbs.com.vn)
    DNSE = "DNSE",   // DNSE Securities (services.entrade.com.vn)
    SSI = "SSI",     // SSI Securities
    VCI = "VCI",     // VCI/VCSC Securities
    VNDIRECT = "VNDIRECT",
}

/**
 * Khung thời gian (timeframe) cho dữ liệu OHLCV
 */
export enum Interval {
    // Phút
    M1 = "1",     // 1 phút (chỉ DNSE, tối đa 90 ngày gần nhất)
    M5 = "5",     // 5 phút
    M15 = "15",   // 15 phút
    M30 = "30",   // 30 phút
    M45 = "45",   // 45 phút
    // Giờ
    H1 = "60",    // 1 giờ
    H4 = "240",   // 4 giờ
    // Ngày/Tuần/Tháng
    D1 = "D",     // 1 ngày (TCBS: không giới hạn; DNSE: tối đa 10 năm)
    W1 = "W",     // 1 tuần
    MN = "M",     // 1 tháng
}

/**
 * Kỳ báo cáo tài chính
 */
export enum ReportPeriod {
    YEAR = "year",       // Báo cáo năm
    QUARTER = "quarter", // Báo cáo quý
}

/**
 * Loại nhà đầu tư nước ngoài
 */
export enum TraderType {
    FOREIGN_BUY = "FOREIGN_BUY",   // Mua ròng nước ngoài
    FOREIGN_SELL = "FOREIGN_SELL", // Bán ròng nước ngoài
    PROPRIETARY = "PROPRIETARY",   // Tự doanh
}

// ────────────────────────────────────────────────────────────
// CẤU HÌNH CLIENT
// ────────────────────────────────────────────────────────────

/**
 * Cấu hình khởi tạo VnStockClient
 */
export interface VnStockConfig {
    /** Timeout (ms) cho mỗi request. Mặc định: 30000 */
    timeout?: number;
    /** Số lần thử lại khi request thất bại. Mặc định: 3 */
    retries?: number;
    /** Delay (ms) giữa các lần thử lại. Mặc định: 1000 */
    retryDelay?: number;
    /** User-Agent tuỳ chỉnh */
    userAgent?: string;
    /** Bật/tắt log debug. Mặc định: false */
    debug?: boolean;
    /** Headers tuỳ chỉnh thêm vào mỗi request */
    extraHeaders?: Record<string, string>;
}

// ────────────────────────────────────────────────────────────
// MODULE: OHLCV & GIÁ
// ────────────────────────────────────────────────────────────

/**
 * Một nến OHLCV
 */
export interface OHLCVCandle {
    /** Thời gian mở cửa nến (Unix timestamp milliseconds) */
    time: number;
    /** Ngày giao dịch (YYYY-MM-DD) */
    date: string;
    /** Giá mở cửa (VND) */
    open: number;
    /** Giá cao nhất (VND) */
    high: number;
    /** Giá thấp nhất (VND) */
    low: number;
    /** Giá đóng cửa (VND) */
    close: number;
    /** Khối lượng giao dịch (đơn vị: cổ phiếu) */
    volume: number;
}

/**
 * Tham số lấy dữ liệu OHLCV lịch sử
 */
export interface HistoryParams {
    /** Mã chứng khoán (VD: "VCB", "HPG", "VNM") */
    symbol: string;
    /** Ngày bắt đầu (YYYY-MM-DD) */
    start: string;
    /** Ngày kết thúc (YYYY-MM-DD) */
    end: string;
    /** Khung thời gian. Mặc định: Interval.D1 */
    interval?: Interval;
    /** Nguồn dữ liệu. Mặc định: DataSource.TCBS */
    source?: DataSource;
}

/**
 * Dữ liệu khớp lệnh trong phiên (intraday) - từng lệnh
 */
export interface IntradayTick {
    /** Thời gian khớp lệnh (HH:mm:ss) */
    time: string;
    /** Giá khớp (VND) */
    price: number;
    /** Khối lượng khớp (cổ phiếu) */
    volume: number;
    /** Giá trị khớp (VND) */
    value: number;
    /**
     * Loại lệnh chủ động:
     * "BU" = Active Buy (Chủ động mua - bên mua chủ động đẩy giá)
     * "SD" = Active Sell (Chủ động bán - bên bán chủ động kéo giá)
     * "" = Không xác định
     */
    orderType: "BU" | "SD" | "";
    /** Biến động giá so với lệnh trước (VND) */
    priceChange: number;
    /** Biến động giá % */
    priceChangePercent: number;
}

/**
 * Tham số lấy dữ liệu intraday
 */
export interface IntradayParams {
    /** Mã chứng khoán */
    symbol: string;
    /** Số lượng lệnh tối đa. Mặc định: 1000 */
    pageSize?: number;
    /** Trang (bắt đầu từ 0). Mặc định: 0 */
    page?: number;
    /** Chỉ lấy lệnh chủ động mua/bán. Mặc định: false */
    activeOnly?: boolean;
}

/**
 * Thống kê khối lượng chủ động mua/bán trong phiên
 */
export interface ActiveBuySellSummary {
    /** Mã chứng khoán */
    symbol: string;
    /** Ngày giao dịch (YYYY-MM-DD) */
    date: string;
    /** Tổng khối lượng chủ động mua (BU) */
    totalBuyVolume: number;
    /** Tổng giá trị chủ động mua (VND) */
    totalBuyValue: number;
    /** Số lệnh chủ động mua */
    buyOrderCount: number;
    /** Tổng khối lượng chủ động bán (SD) */
    totalSellVolume: number;
    /** Tổng giá trị chủ động bán (VND) */
    totalSellValue: number;
    /** Số lệnh chủ động bán */
    sellOrderCount: number;
    /**
     * Khối lượng ròng (mua - bán).
     * Dương = áp lực mua, Âm = áp lực bán
     */
    netVolume: number;
    /** Giá trị ròng (VND) */
    netValue: number;
}

/**
 * Thống kê phân loại nhà đầu tư theo khối lượng lệnh
 * TCBS phân loại: Cá mập (Shark/CM), Sói xám (Grey Wolf/SG), Cừu (Sheep/CN)
 */
export interface InvestorTypeStats {
    /** Ngày giao dịch */
    date: string;
    /** Cá mập (CM): lệnh > 1 tỷ VND */
    shark: {
        buyVolume: number;
        sellVolume: number;
        buyValue: number;
        sellValue: number;
    };
    /** Sói xám (SG): lệnh 200 triệu - 1 tỷ VND */
    greyWolf: {
        buyVolume: number;
        sellVolume: number;
        buyValue: number;
        sellValue: number;
    };
    /** Cừu (CN): lệnh < 200 triệu VND */
    sheep: {
        buyVolume: number;
        sellVolume: number;
        buyValue: number;
        sellValue: number;
    };
}

// ────────────────────────────────────────────────────────────
// MODULE: BẢNG GIÁ
// ────────────────────────────────────────────────────────────

/**
 * Dữ liệu bảng giá (price board) cho một mã cổ phiếu
 */
export interface PriceBoardItem {
    /** Mã chứng khoán */
    symbol: string;
    /** Giá tham chiếu (VND) */
    referencePrice: number;
    /** Giá trần (VND) */
    ceilingPrice: number;
    /** Giá sàn (VND) */
    floorPrice: number;
    /** Giá khớp lệnh gần nhất (VND) */
    matchPrice: number;
    /** Biến động giá so với tham chiếu (VND) */
    priceChange: number;
    /** Biến động giá % */
    priceChangePercent: number;
    /** Tổng khối lượng khớp */
    totalVolume: number;
    /** Tổng giá trị khớp (VND) */
    totalValue: number;
    /** Khối lượng mua tốt nhất (bid) */
    bidVolume1: number;
    /** Giá mua tốt nhất (bid 1) */
    bidPrice1: number;
    bidVolume2: number;
    bidPrice2: number;
    bidVolume3: number;
    bidPrice3: number;
    /** Khối lượng bán tốt nhất (ask 1) */
    askVolume1: number;
    /** Giá bán tốt nhất (ask 1) */
    askPrice1: number;
    askVolume2: number;
    askPrice2: number;
    askVolume3: number;
    askPrice3: number;
    /** Giá cao nhất trong phiên */
    highPrice: number;
    /** Giá thấp nhất trong phiên */
    lowPrice: number;
    /** Giá trung bình trong phiên (avg = totalValue / totalVolume) */
    avgPrice: number;
    /** Khối lượng khớp nước ngoài mua */
    foreignBuyVolume: number;
    /** Khối lượng khớp nước ngoài bán */
    foreignSellVolume: number;
    /** Room nước ngoài còn lại */
    foreignRoom: number;
    /** Chỉ số P/E */
    pe: number;
    /** Chỉ số P/B */
    pb: number;
    /** Hiệu suất 1 tuần (%) */
    performance1W: number;
    /** Hiệu suất 1 tháng (%) */
    performance1M: number;
    /** Hiệu suất 3 tháng (%) */
    performance3M: number;
    /** Hiệu suất 1 năm (%) */
    performance1Y: number;
}

// ────────────────────────────────────────────────────────────
// MODULE: THÔNG TIN CÔNG TY
// ────────────────────────────────────────────────────────────

/**
 * Thông tin tổng quan công ty
 */
export interface CompanyOverview {
    /** Mã chứng khoán */
    symbol: string;
    /** Tên đầy đủ công ty (tiếng Việt) */
    name: string;
    /** Tên viết tắt */
    shortName: string;
    /** Sàn giao dịch */
    exchange: Exchange | string;
    /** Ngành (level 1) */
    industry: string;
    /** Ngành con (level 2) */
    subIndustry: string;
    /** Lĩnh vực (sector - ICB standard) */
    sector: string;
    /** Mã ngành ICB */
    icbCode: string;
    /** Mô tả công ty */
    description: string;
    /** Địa chỉ trụ sở */
    address: string;
    /** Website công ty */
    website: string;
    /** Số điện thoại */
    phone: string;
    /** Năm thành lập */
    foundedYear: number;
    /** Ngày niêm yết */
    listedDate: string;
    /** Vốn điều lệ (VND) */
    charteredCapital: number;
    /** Số cổ phiếu đang lưu hành */
    sharesOutstanding: number;
    /** Vốn hoá thị trường (VND) */
    marketCap: number;
    /** Mệnh giá cổ phiếu (VND). Thông thường 10.000 VND */
    parValue: number;
    /** Số cổ đông */
    shareholderCount?: number;
}

/**
 * Thông tin cổ đông lớn (major shareholders)
 */
export interface Shareholder {
    /** Tên cổ đông */
    name: string;
    /** Số lượng cổ phần nắm giữ */
    shares: number;
    /** Tỷ lệ sở hữu (%) */
    ownershipPercent: number;
    /** Loại cổ đông: "Individual" | "Institution" | "Foreign" */
    type: string;
}

/**
 * Thông tin ban lãnh đạo / HĐQT
 */
export interface Officer {
    /** Họ tên */
    name: string;
    /** Chức vụ */
    title: string;
    /** Số cổ phiếu nắm giữ */
    shares?: number;
    /** Tỷ lệ sở hữu (%) */
    ownershipPercent?: number;
}

/**
 * Thông tin sự kiện quan trọng (dividends, rights issues, AGM, ...)
 */
export interface CorporateEvent {
    /** Mã chứng khoán */
    symbol: string;
    /** Loại sự kiện */
    eventType: string;
    /** Ngày giao dịch không hưởng quyền (ex-date) */
    exDate: string;
    /** Ngày chốt danh sách cổ đông */
    recordDate: string;
    /** Ngày thực hiện */
    executionDate: string;
    /** Tỷ lệ/Giá trị (VD: cổ tức 500 VND/CP, phát hành 1:2) */
    ratio: string;
    /** Mô tả chi tiết */
    description: string;
}

/**
 * Thông tin giao dịch nội bộ (insider trading)
 */
export interface InsiderTrading {
    /** Tên người giao dịch */
    name: string;
    /** Chức vụ */
    position: string;
    /** Loại giao dịch: "BUY" | "SELL" */
    tradeType: "BUY" | "SELL";
    /** Khối lượng đăng ký giao dịch */
    registeredVolume: number;
    /** Khối lượng thực hiện */
    executedVolume: number;
    /** Ngày bắt đầu giao dịch */
    startDate: string;
    /** Ngày kết thúc giao dịch */
    endDate: string;
    /** Giá giao dịch trung bình (VND) */
    avgPrice?: number;
}

// ────────────────────────────────────────────────────────────
// MODULE: BÁO CÁO TÀI CHÍNH
// ────────────────────────────────────────────────────────────

/**
 * Tham số chung cho báo cáo tài chính
 */
export interface FinancialParams {
    /** Mã chứng khoán */
    symbol: string;
    /** Kỳ báo cáo */
    period?: ReportPeriod;
    /** Số kỳ trả về. Mặc định: 8 */
    limit?: number;
}

/**
 * Bảng cân đối kế toán (Balance Sheet)
 * Đơn vị: Triệu VND (trừ khi có ghi chú khác)
 */
export interface BalanceSheet {
    /** Mã chứng khoán */
    symbol: string;
    /** Năm */
    year: number;
    /** Quý (1-4, null nếu là báo cáo năm) */
    quarter: number | null;
    /** Kỳ dạng chuỗi (VD: "Q1/2024", "2023") */
    period: string;

    // TÀI SẢN (ASSETS)
    /** Tổng tài sản (Total Assets) */
    totalAssets: number;
    /** Tài sản ngắn hạn (Current Assets) */
    currentAssets: number;
    /** Tiền và tương đương tiền (Cash & Equivalents) */
    cash: number;
    /** Đầu tư tài chính ngắn hạn */
    shortTermInvestments: number;
    /** Phải thu ngắn hạn */
    shortTermReceivables: number;
    /** Hàng tồn kho (Inventory) */
    inventory: number;
    /** Tài sản ngắn hạn khác */
    otherCurrentAssets: number;
    /** Tài sản dài hạn (Non-current Assets) */
    nonCurrentAssets: number;
    /** Tài sản cố định (Fixed Assets) */
    fixedAssets: number;
    /** Đầu tư tài chính dài hạn */
    longTermInvestments: number;
    /** Tài sản dài hạn khác */
    otherNonCurrentAssets: number;

    // NỢ PHẢI TRẢ (LIABILITIES)
    /** Tổng nợ phải trả (Total Liabilities) */
    totalLiabilities: number;
    /** Nợ ngắn hạn (Current Liabilities) */
    currentLiabilities: number;
    /** Vay ngắn hạn */
    shortTermDebt: number;
    /** Phải trả người bán ngắn hạn */
    shortTermPayables: number;
    /** Nợ dài hạn (Non-current Liabilities) */
    nonCurrentLiabilities: number;
    /** Vay dài hạn */
    longTermDebt: number;
    /** Tổng nợ vay (ngắn + dài hạn) */
    totalDebt: number;

    // VỐN CHỦ SỞ HỮU (EQUITY)
    /** Vốn chủ sở hữu (Shareholders' Equity) */
    equity: number;
    /** Vốn điều lệ (Charter Capital) */
    charterCapital: number;
    /** Thặng dư vốn cổ phần */
    capitalSurplus: number;
    /** Lợi nhuận chưa phân phối */
    retainedEarnings: number;
    /** Lợi ích cổ đông thiểu số */
    minorityInterest: number;
}

/**
 * Kết quả hoạt động kinh doanh (Income Statement)
 * Đơn vị: Triệu VND
 */
export interface IncomeStatement {
    symbol: string;
    year: number;
    quarter: number | null;
    period: string;

    /** Doanh thu thuần (Net Revenue) */
    revenue: number;
    /** Giá vốn hàng bán (COGS) */
    costOfGoodsSold: number;
    /** Lợi nhuận gộp (Gross Profit) */
    grossProfit: number;
    /** Biên lợi nhuận gộp (%) */
    grossMargin: number;
    /** Chi phí bán hàng */
    sellingExpenses: number;
    /** Chi phí quản lý doanh nghiệp */
    adminExpenses: number;
    /** Lợi nhuận từ hoạt động kinh doanh (EBIT) */
    operatingProfit: number;
    /** Biên EBIT (%) */
    operatingMargin: number;
    /** Thu nhập tài chính */
    financialIncome: number;
    /** Chi phí tài chính (bao gồm lãi vay) */
    financialExpenses: number;
    /** Lãi vay (Interest Expense) */
    interestExpense: number;
    /** EBITDA */
    ebitda: number;
    /** Thu nhập từ công ty liên kết */
    associateIncome: number;
    /** Lợi nhuận trước thuế (EBT) */
    preTaxProfit: number;
    /** Thuế thu nhập doanh nghiệp */
    taxExpense: number;
    /** Thuế suất hiệu lực (%) */
    effectiveTaxRate: number;
    /** Lợi nhuận sau thuế (Net Profit) */
    netProfit: number;
    /** Biên lợi nhuận sau thuế (%) */
    netMargin: number;
    /** Lợi nhuận sau thuế của cổ đông công ty mẹ */
    netProfitParent: number;
    /** Lợi nhuận sau thuế cổ đông thiểu số */
    minorityInterestProfit: number;
    /** Lãi cơ bản trên cổ phiếu - EPS cơ bản (VND) */
    eps: number;
    /** EPS pha loãng (VND) */
    epsDiluted: number;
}

/**
 * Lưu chuyển tiền tệ (Cash Flow Statement)
 * Đơn vị: Triệu VND
 */
export interface CashFlow {
    symbol: string;
    year: number;
    quarter: number | null;
    period: string;

    /** Dòng tiền từ hoạt động kinh doanh (Operating Cash Flow) */
    operatingCashFlow: number;
    /** Lợi nhuận trước thay đổi vốn lưu động */
    profitBeforeWorkingCapital: number;
    /** Thay đổi hàng tồn kho */
    changeInInventory: number;
    /** Thay đổi phải thu */
    changeInReceivables: number;
    /** Thay đổi phải trả */
    changeInPayables: number;

    /** Dòng tiền từ hoạt động đầu tư (Investing Cash Flow) */
    investingCashFlow: number;
    /** Mua tài sản cố định (CAPEX) */
    capex: number;
    /** Thu từ thanh lý tài sản */
    proceedsFromAssetSales: number;
    /** Đầu tư tài chính */
    financialInvestments: number;

    /** Dòng tiền từ hoạt động tài chính (Financing Cash Flow) */
    financingCashFlow: number;
    /** Vay nợ thuần */
    netBorrowing: number;
    /** Cổ tức đã trả */
    dividendsPaid: number;
    /** Phát hành cổ phiếu */
    stockIssuance: number;
    /** Mua lại cổ phiếu */
    stockRepurchase: number;

    /** Thay đổi tiền thuần trong kỳ */
    netChangeInCash: number;
    /** Tiền đầu kỳ */
    openingCash: number;
    /** Tiền cuối kỳ */
    closingCash: number;
    /** Free Cash Flow (Operating CF - CAPEX) */
    freeCashFlow: number;
}

/**
 * Chỉ số tài chính (Financial Ratios)
 */
export interface FinancialRatio {
    symbol: string;
    year: number;
    quarter: number | null;
    period: string;

    // ĐỊNH GIÁ (VALUATION)
    /** Price to Earnings */
    pe: number;
    /** Price to Book */
    pb: number;
    /** Price to Sales */
    ps: number;
    /** Price to Cash Flow */
    pcf: number;
    /** EV/EBITDA */
    evEbitda: number;
    /** EV/EBIT */
    evEbit: number;
    /** EV/Revenue */
    evRevenue: number;

    // TĂNG TRƯỞNG (GROWTH)
    /** Tăng trưởng doanh thu (%) */
    revenueGrowth: number;
    /** Tăng trưởng lợi nhuận gộp (%) */
    grossProfitGrowth: number;
    /** Tăng trưởng EBIT (%) */
    ebitGrowth: number;
    /** Tăng trưởng lợi nhuận sau thuế (%) */
    netProfitGrowth: number;
    /** Tăng trưởng EPS (%) */
    epsGrowth: number;

    // THANH KHOẢN (LIQUIDITY)
    /** Hệ số thanh toán hiện hành (Current Ratio) */
    currentRatio: number;
    /** Hệ số thanh toán nhanh (Quick Ratio) */
    quickRatio: number;
    /** Hệ số thanh toán tiền mặt (Cash Ratio) */
    cashRatio: number;

    // ĐÒN BẨY (LEVERAGE)
    /** Hệ số nợ/vốn chủ (D/E Ratio) */
    deRatio: number;
    /** Hệ số nợ/tổng tài sản (Debt/Assets) */
    debtToAssets: number;
    /** Hệ số vay/EBITDA (Net Debt/EBITDA) */
    netDebtToEbitda: number;
    /** Interest Coverage Ratio */
    interestCoverage: number;

    // HIỆU QUẢ HOẠT ĐỘNG (EFFICIENCY)
    /** ROA - Return on Assets (%) */
    roa: number;
    /** ROE - Return on Equity (%) */
    roe: number;
    /** ROIC - Return on Invested Capital (%) */
    roic: number;
    /** Biên lợi nhuận gộp Gross Margin (%) */
    grossMargin: number;
    /** Biên EBIT Operating Margin (%) */
    operatingMargin: number;
    /** Biên lợi nhuận ròng Net Margin (%) */
    netMargin: number;
    /** Vòng quay tài sản (Asset Turnover) */
    assetTurnover: number;
    /** Vòng quay hàng tồn kho (Inventory Turnover) */
    inventoryTurnover: number;
    /** Số ngày tồn kho (DSI) */
    daysInventory: number;
    /** Số ngày phải thu (DSO) */
    daysSalesOutstanding: number;
    /** Số ngày phải trả (DPO) */
    daysPayableOutstanding: number;

    // CỔ TỨC (DIVIDEND)
    /** Cổ tức trên mỗi cổ phiếu (VND) */
    dividendPerShare: number;
    /** Tỷ suất cổ tức (%) */
    dividendYield: number;
    /** Tỷ lệ chi trả cổ tức (Payout Ratio, %) */
    payoutRatio: number;

    // GIÁ TRỊ SỔ SÁCH (BOOK VALUE)
    /** Giá trị sổ sách mỗi cổ phiếu (BVPS, VND) */
    bookValuePerShare: number;
}

// ────────────────────────────────────────────────────────────
// MODULE: DANH MỤC MÃ CHỨNG KHOÁN
// ────────────────────────────────────────────────────────────

/**
 * Thông tin niêm yết của một mã chứng khoán
 */
export interface StockListing {
    /** Mã chứng khoán */
    symbol: string;
    /** Tên công ty */
    name: string;
    /** Sàn niêm yết */
    exchange: Exchange | string;
    /** Ngành */
    industry: string;
    /** Ngành con */
    subIndustry: string;
    /** Mã ngành ICB */
    icbCode: string;
    /** Ngày niêm yết */
    listedDate: string;
    /** Số cổ phiếu niêm yết */
    listedShares: number;
    /** Loại chứng khoán: "stock" | "etf" | "bond" | "derivative" */
    type: string;
    /** Trạng thái: "listed" | "delisted" | "suspended" */
    status: string;
}

/**
 * Nhóm cổ phiếu (index group)
 */
export interface StockGroup {
    /** Tên nhóm (VD: "VN30", "VN100", "VNMidCap", "VNSmallCap") */
    groupName: string;
    /** Danh sách mã cổ phiếu trong nhóm */
    symbols: string[];
}

/**
 * Danh mục ngành (industry/sector classification)
 */
export interface IndustrySector {
    /** Mã ICB level 1 */
    icbCode: string;
    /** Tên ngành cấp 1 (Sector) */
    sectorName: string;
    /** Tên ngành cấp 2 (Industry Group) */
    industryGroupName: string;
    /** Danh sách công ty trong ngành */
    symbols?: string[];
}

// ────────────────────────────────────────────────────────────
// MODULE: GIAO DỊCH NƯỚC NGOÀI
// ────────────────────────────────────────────────────────────

/**
 * Dữ liệu giao dịch nước ngoài theo ngày
 */
export interface ForeignTrading {
    /** Mã chứng khoán */
    symbol: string;
    /** Ngày giao dịch (YYYY-MM-DD) */
    date: string;
    /** Khối lượng nước ngoài mua */
    foreignBuyVolume: number;
    /** Giá trị nước ngoài mua (VND) */
    foreignBuyValue: number;
    /** Khối lượng nước ngoài bán */
    foreignSellVolume: number;
    /** Giá trị nước ngoài bán (VND) */
    foreignSellValue: number;
    /** Khối lượng ròng (mua - bán) */
    foreignNetVolume: number;
    /** Giá trị ròng (VND) */
    foreignNetValue: number;
    /** Room nước ngoài còn lại */
    currentForeignRoom: number;
    /** Tổng room nước ngoài (max) */
    totalForeignRoom: number;
    /** Tỷ lệ room đã sử dụng (%) */
    foreignRoomUsedPercent: number;
}

/**
 * Dữ liệu giao dịch tự doanh (proprietary trading) theo ngày
 */
export interface ProprietaryTrading {
    symbol: string;
    date: string;
    /** Khối lượng tự doanh mua */
    propBuyVolume: number;
    /** Giá trị tự doanh mua (VND) */
    propBuyValue: number;
    /** Khối lượng tự doanh bán */
    propSellVolume: number;
    /** Giá trị tự doanh bán (VND) */
    propSellValue: number;
    /** Khối lượng ròng */
    propNetVolume: number;
    /** Giá trị ròng */
    propNetValue: number;
}

// ────────────────────────────────────────────────────────────
// MODULE: CHỈ SỐ THỊ TRƯỜNG
// ────────────────────────────────────────────────────────────

/**
 * Dữ liệu chỉ số thị trường (VNIndex, HNX30, UPCOM, ...)
 */
export interface MarketIndex {
    /** Tên chỉ số (VD: "VNINDEX", "HNX30", "VN30", "UPCOM") */
    indexName: string;
    /** Ngày (YYYY-MM-DD) */
    date: string;
    /** Giá trị mở cửa */
    open: number;
    /** Giá trị cao nhất */
    high: number;
    /** Giá trị thấp nhất */
    low: number;
    /** Giá trị đóng cửa */
    close: number;
    /** Thay đổi điểm so với phiên trước */
    change: number;
    /** Thay đổi % */
    changePercent: number;
    /** Tổng khối lượng giao dịch */
    totalVolume: number;
    /** Tổng giá trị giao dịch (VND) */
    totalValue: number;
    /** Số mã tăng */
    advances: number;
    /** Số mã giảm */
    declines: number;
    /** Số mã đứng giá */
    noChange: number;
    /** Vốn hoá toàn thị trường (VND) */
    marketCap?: number;
}

/**
 * Thống kê thị trường tổng quan trong ngày
 */
export interface MarketOverview {
    /** Ngày giao dịch (YYYY-MM-DD) */
    date: string;
    /** Dữ liệu sàn HOSE */
    hose: MarketIndex;
    /** Dữ liệu sàn HNX */
    hnx: MarketIndex;
    /** Dữ liệu UPCOM */
    upcom: MarketIndex;
    /** Dữ liệu VN30 */
    vn30: MarketIndex;
    /** Tổng giá trị giao dịch 3 sàn (VND) */
    totalMarketValue: number;
}

// ────────────────────────────────────────────────────────────
// MODULE: SÀNG LỌC CỔ PHIẾU (SCREENER)
// ────────────────────────────────────────────────────────────

/**
 * Tiêu chí sàng lọc cổ phiếu
 */
export interface ScreenerFilter {
    /** Sàn giao dịch */
    exchange?: Exchange | Exchange[];
    /** Ngành */
    industry?: string | string[];
    /** Vốn hoá tối thiểu (VND) */
    minMarketCap?: number;
    /** Vốn hoá tối đa (VND) */
    maxMarketCap?: number;
    /** P/E tối thiểu */
    minPE?: number;
    /** P/E tối đa */
    maxPE?: number;
    /** P/B tối thiểu */
    minPB?: number;
    /** P/B tối đa */
    maxPB?: number;
    /** ROE tối thiểu (%) */
    minROE?: number;
    /** ROE tối đa (%) */
    maxROE?: number;
    /** ROA tối thiểu (%) */
    minROA?: number;
    /** Tỷ suất cổ tức tối thiểu (%) */
    minDividendYield?: number;
    /** Tăng trưởng doanh thu tối thiểu (%) */
    minRevenueGrowth?: number;
    /** Tăng trưởng EPS tối thiểu (%) */
    minEPSGrowth?: number;
    /** Khối lượng trung bình 5 ngày tối thiểu */
    minVolume5D?: number;
    /** Tỷ lệ D/E tối đa */
    maxDERatio?: number;
}

/**
 * Kết quả sàng lọc một cổ phiếu
 */
export interface ScreenerResult {
    symbol: string;
    name: string;
    exchange: string;
    industry: string;
    price: number;
    priceChangePercent: number;
    marketCap: number;
    pe: number;
    pb: number;
    roe: number;
    roa: number;
    dividendYield: number;
    revenueGrowth: number;
    epsGrowth: number;
    volume5DAvg: number;
    deRatio: number;
    eps: number;
    bookValuePerShare: number;
}

// ────────────────────────────────────────────────────────────
// MODULE: TRÁI PHIẾU
// ────────────────────────────────────────────────────────────

/**
 * Thông tin trái phiếu
 */
export interface Bond {
    /** Mã trái phiếu */
    bondCode: string;
    /** Tên công ty phát hành */
    issuer: string;
    /** Mã cổ phiếu công ty phát hành */
    issuerSymbol: string;
    /** Ngày phát hành */
    issueDate: string;
    /** Ngày đáo hạn */
    maturityDate: string;
    /** Kỳ hạn (năm) */
    term: number;
    /** Mệnh giá (VND) */
    faceValue: number;
    /** Lãi suất coupon (%/năm) */
    couponRate: number;
    /** Loại lãi suất: "FIXED" | "FLOATING" */
    couponType: string;
    /** Kỳ trả lãi (tháng) */
    couponFrequency: number;
    /** Tổng giá trị phát hành (VND) */
    totalIssueValue: number;
    /** Khối lượng còn lại đang lưu hành */
    outstandingVolume: number;
    /** Trạng thái: "active" | "matured" | "redeemed" */
    status: string;
}

// ────────────────────────────────────────────────────────────
// MODULE: PHÁI SINH (DERIVATIVES)
// ────────────────────────────────────────────────────────────

/**
 * Thông tin hợp đồng tương lai (futures - VN30F)
 */
export interface FuturesContract {
    /** Mã hợp đồng (VD: "VN30F2503") */
    symbol: string;
    /** Giá khớp hiện tại */
    matchPrice: number;
    /** Thay đổi giá */
    priceChange: number;
    /** Thay đổi % */
    priceChangePercent: number;
    /** Giá cơ sở (VN30 index) */
    underlying: number;
    /** Cơ sở (basis) */
    basis: number;
    /** Khối lượng mở (Open Interest) */
    openInterest: number;
    /** Khối lượng khớp trong phiên */
    volume: number;
    /** Ngày đáo hạn */
    expirationDate: string;
}

/**
 * Dữ liệu chứng quyền (covered warrants)
 */
export interface CoveredWarrant {
    /** Mã chứng quyền (VD: "CVNM2402") */
    symbol: string;
    /** Tên tổ chức phát hành */
    issuer: string;
    /** Mã cổ phiếu cơ sở */
    underlyingSymbol: string;
    /** Giá thực hiện (exercise price, VND) */
    exercisePrice: number;
    /** Tỷ lệ chuyển đổi (vd: 1CQ = 0.1 CP cơ sở) */
    conversionRatio: number;
    /** Ngày đáo hạn */
    expirationDate: string;
    /** Số ngày còn đến đáo hạn */
    daysToExpiry: number;
    /** Giá thị trường hiện tại (VND) */
    marketPrice: number;
    /** Giá trị nội tại (Intrinsic Value, VND) */
    intrinsicValue: number;
    /** Giá trị thời gian (Time Value, VND) */
    timeValue: number;
    /** Trạng thái: "ITM" (in the money) | "ATM" | "OTM" */
    moneyness: "ITM" | "ATM" | "OTM";
    /** Loại: "CALL" | "PUT" */
    type: "CALL" | "PUT";
    /** Hệ số Delta */
    delta?: number;
}

// ────────────────────────────────────────────────────────────
// MODULE: TIN TỨC & SỰ KIỆN
// ────────────────────────────────────────────────────────────

/**
 * Tin tức thị trường / công ty
 */
export interface NewsItem {
    /** ID tin */
    id: string;
    /** Tiêu đề */
    title: string;
    /** Tóm tắt */
    summary: string;
    /** URL bài viết */
    url: string;
    /** Nguồn (VD: "CAFEF", "VIETSTOCK", "TCBS") */
    source: string;
    /** Ngày đăng (ISO string) */
    publishedAt: string;
    /** Mã chứng khoán liên quan */
    relatedSymbols: string[];
    /** Tags/từ khoá */
    tags: string[];
}

/**
 * Lịch sự kiện thị trường (dividends, AGM, earnings release, ...)
 */
export interface MarketEvent {
    /** Mã chứng khoán */
    symbol: string;
    /** Loại sự kiện */
    eventType: string;
    /** Ngày sự kiện */
    eventDate: string;
    /** Mô tả */
    description: string;
    /** Giá trị (VD: cổ tức 500 VND/CP) */
    value?: string;
}

// ────────────────────────────────────────────────────────────
// MODULE: NGOẠI HỐI & VÀNG
// ────────────────────────────────────────────────────────────

/**
 * Tỷ giá hối đoái
 */
export interface ExchangeRate {
    /** Mã cặp tiền tệ (VD: "USDVND", "EURVND") */
    pair: string;
    /** Ngày */
    date: string;
    /** Tỷ giá mua vào */
    buyRate: number;
    /** Tỷ giá bán ra */
    sellRate: number;
    /** Tỷ giá trung bình */
    midRate: number;
}

/**
 * Giá vàng
 */
export interface GoldPrice {
    /** Ngày (YYYY-MM-DD) */
    date: string;
    /** Loại vàng (VD: "SJC", "DOJI", "BTMC") */
    type: string;
    /** Giá mua vào (VND/lượng) */
    buyPrice: number;
    /** Giá bán ra (VND/lượng) */
    sellPrice: number;
}

// ────────────────────────────────────────────────────────────
// RESPONSE WRAPPERS
// ────────────────────────────────────────────────────────────

/**
 * Kết quả phân trang (paginated response)
 */
export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    pageSize: number;
    hasMore: boolean;
}

/**
 * Response chuẩn của SDK
 */
export interface ApiResponse<T> {
    success: boolean;
    data: T;
    source: DataSource | string;
    timestamp: string;
    error?: string;
}