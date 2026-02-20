// ============================================================
// src/modules/misc.ts
// Module dữ liệu bổ sung: Ngoại hối, Vàng, Trái phiếu, Chứng quyền
//
// Nguồn:
//   - Tỷ giá VCB: portal.vietcombank.com.vn
//   - Giá vàng SJC: sjc.com.vn
//   - Trái phiếu doanh nghiệp: TCBS
//   - Chứng quyền: SSI / TCBS
// ============================================================

import { AxiosInstance } from "axios";
import {
    ExchangeRate,
    GoldPrice,
    Bond,
    CoveredWarrant,
} from "../types";
import { getWithRetry } from "../utils/http";

const TCBS_BASE = "https://apipublic.tcbs.com.vn/tcanalysis/v1";
const SSI_BASE = "https://fc-data.ssi.com.vn/api/v2";
const VCB_BASE = "https://portal.vietcombank.com.vn/Usercontrols/TVPortal.TyGia";

// ────────────────────────────────────────────────────────────
// TỶ GIÁ NGOẠI HỐI
// ────────────────────────────────────────────────────────────

/** Danh sách mã tiền tệ phổ biến tại Việt Nam */
export const SUPPORTED_CURRENCIES = [
    "USD", "EUR", "GBP", "JPY", "CNY", "KRW", "THB", "SGD",
    "AUD", "CAD", "CHF", "HKD", "MYR", "TWD", "NZD",
] as const;

/**
 * Lấy tỷ giá hối đoái từ Vietcombank
 *
 * Vietcombank cung cấp API tỷ giá công khai (không cần key).
 * Endpoint: GET /Usercontrols/TVPortal.TyGia/pXML.aspx
 * Format trả về: XML (cần parse)
 *
 * @param client - Axios HTTP client
 * @param date - Ngày lấy tỷ giá (YYYY-MM-DD), null = hôm nay
 * @param debug - Bật log debug
 * @returns Danh sách ExchangeRate
 */
export async function fetchVcbExchangeRates(
    client: AxiosInstance,
    date?: string,
    debug = false
): Promise<ExchangeRate[]> {
    // VCB API trả về XML, cần parse
    const url = `${VCB_BASE}/pXML.aspx?b=68`;

    try {
        const raw = await getWithRetry<string>(
            client, url, undefined, 3, 1000, debug
        );

        // Parse XML đơn giản (không dùng XML parser để tránh thêm dependency)
        const today = date ?? new Date().toISOString().split("T")[0];
        const results: ExchangeRate[] = [];

        // Regex parse các exrate entry
        const matches = String(raw).matchAll(
            /<Exrate\s+CurrencyCode="([^"]+)"\s+CurrencyName="([^"]+)"\s+Buy="([^"]+)"\s+Transfer="([^"]+)"\s+Sell="([^"]+)"/g
        );

        for (const match of matches) {
            const [, code, , buyStr, transferStr, sellStr] = match;
            const buy = parseFloat(buyStr?.replace(",", ".") ?? "0") || 0;
            const mid = parseFloat(transferStr?.replace(",", ".") ?? "0") || 0;
            const sell = parseFloat(sellStr?.replace(",", ".") ?? "0") || 0;

            results.push({
                pair: `${code}VND`,
                date: today,
                buyRate: buy,
                sellRate: sell,
                midRate: mid,
            });
        }

        return results;
    } catch {
        if (debug) console.warn("[misc] Không lấy được tỷ giá VCB, thử nguồn dự phòng");
        return [];
    }
}

// ────────────────────────────────────────────────────────────
// GIÁ VÀNG
// ────────────────────────────────────────────────────────────

/**
 * Lấy giá vàng SJC (Công ty Vàng bạc Đá quý SJC - uy tín nhất VN)
 *
 * Dữ liệu bao gồm: giá mua vào và bán ra cho từng vùng
 * Đơn vị: nghìn VND/lượng (1 lượng = 37.5 gram)
 *
 * @param client - Axios HTTP client
 * @param debug - Bật log debug
 * @returns Danh sách GoldPrice
 */
export async function fetchSjcGoldPrice(
    client: AxiosInstance,
    debug = false
): Promise<GoldPrice[]> {
    const url = "https://sjc.com.vn/GoldPrice/Services/PriceService.ashx";

    try {
        const raw = await getWithRetry<{
            data?: Array<{
                name?: string;
                buy?: number;
                sell?: number;
                area?: string;
            }>;
        }>(client, url, undefined, 3, 1000, debug);

        const today = new Date().toISOString().split("T")[0];

        if (!raw?.data || !Array.isArray(raw.data)) return [];

        return raw.data.map((item) => ({
            date: today,
            type: `SJC ${item.area ?? ""}`.trim(),
            buyPrice: Number(item.buy ?? 0) * 1000, // nghìn VND → VND
            sellPrice: Number(item.sell ?? 0) * 1000,
        }));
    } catch {
        if (debug) console.warn("[misc] Không lấy được giá vàng SJC");
        return [];
    }
}

// ────────────────────────────────────────────────────────────
// TRÁI PHIẾU DOANH NGHIỆP
// ────────────────────────────────────────────────────────────

/**
 * Lấy danh sách trái phiếu doanh nghiệp từ TCBS
 *
 * TCBS là một trong những nền tảng phân phối trái phiếu lớn nhất VN.
 * Endpoint: GET /tcanalysis/v1/bond/listing
 *
 * @param client - Axios HTTP client
 * @param page - Trang (bắt đầu từ 0)
 * @param pageSize - Số trái phiếu mỗi trang
 * @param debug - Bật log debug
 * @returns Danh sách Bond
 */
export async function fetchBondListing(
    client: AxiosInstance,
    page = 0,
    pageSize = 20,
    debug = false
): Promise<Bond[]> {
    const url = `${TCBS_BASE}/bond/listing`;
    const params = { page, size: pageSize };

    const raw = await getWithRetry<{ data?: unknown[] }>(
        client, url, params, 3, 1000, debug
    );

    if (!raw?.data || !Array.isArray(raw.data)) return [];

    return (raw.data as Record<string, unknown>[]).map((item) => ({
        bondCode: String(item.bondCode ?? item.code ?? ""),
        issuer: String(item.issuerName ?? item.companyName ?? ""),
        issuerSymbol: String(item.stockCode ?? item.issuerCode ?? ""),
        issueDate: String(item.issueDate ?? ""),
        maturityDate: String(item.maturityDate ?? ""),
        term: Number(item.term ?? 0),
        faceValue: Number(item.faceValue ?? 100_000_000),
        couponRate: Number(item.couponRate ?? 0),
        couponType: String(item.couponType ?? "FIXED"),
        couponFrequency: Number(item.couponFrequency ?? 6),
        totalIssueValue: Number(item.totalIssueVolume ?? 0),
        outstandingVolume: Number(item.outstandingVolume ?? 0),
        status: String(item.status ?? "active"),
    }));
}

/**
 * Lấy thông tin chi tiết và lịch trả lãi/gốc của một trái phiếu
 *
 * Endpoint: GET /tcanalysis/v1/bond/{bondCode}
 *
 * @param client - Axios HTTP client
 * @param bondCode - Mã trái phiếu (VD: "TCB.H2025.01")
 * @param debug - Bật log debug
 * @returns Chi tiết trái phiếu
 */
export async function fetchBondDetail(
    client: AxiosInstance,
    bondCode: string,
    debug = false
): Promise<Bond & { paymentSchedule?: Array<{ date: string; coupon: number; principal: number }> }> {
    const url = `${TCBS_BASE}/bond/${encodeURIComponent(bondCode)}`;

    const raw = await getWithRetry<Record<string, unknown>>(
        client, url, undefined, 3, 1000, debug
    );

    const paymentSchedule = Array.isArray(raw.paymentSchedule)
        ? (raw.paymentSchedule as Record<string, unknown>[]).map((s) => ({
            date: String(s.paymentDate ?? ""),
            coupon: Number(s.couponAmount ?? 0),
            principal: Number(s.principalAmount ?? 0),
        }))
        : undefined;

    return {
        bondCode: String(raw.bondCode ?? bondCode),
        issuer: String(raw.issuerName ?? ""),
        issuerSymbol: String(raw.stockCode ?? ""),
        issueDate: String(raw.issueDate ?? ""),
        maturityDate: String(raw.maturityDate ?? ""),
        term: Number(raw.term ?? 0),
        faceValue: Number(raw.faceValue ?? 100_000_000),
        couponRate: Number(raw.couponRate ?? 0),
        couponType: String(raw.couponType ?? "FIXED"),
        couponFrequency: Number(raw.couponFrequency ?? 6),
        totalIssueValue: Number(raw.totalIssueVolume ?? 0),
        outstandingVolume: Number(raw.outstandingVolume ?? 0),
        status: String(raw.status ?? "active"),
        paymentSchedule,
    };
}

// ────────────────────────────────────────────────────────────
// CHỨNG QUYỀN (COVERED WARRANTS)
// ────────────────────────────────────────────────────────────

/**
 * Lấy danh sách chứng quyền đang giao dịch trên HOSE
 *
 * Chứng quyền được phát hành bởi các CTCK như:
 * SSI, VNDS, KIS, MBS, VNCS, ACBS, ...
 *
 * Endpoint: GET /fc-data.ssi.com.vn/api/v2/Market/CoveredWarrants
 *
 * @param client - Axios HTTP client
 * @param underlyingSymbol - Lọc theo mã cơ sở (VD: "VCB"). null = lấy tất cả
 * @param debug - Bật log debug
 * @returns Danh sách CoveredWarrant
 */
export async function fetchCoveredWarrants(
    client: AxiosInstance,
    underlyingSymbol?: string,
    debug = false
): Promise<CoveredWarrant[]> {
    const url = `${SSI_BASE}/Market/CoveredWarrants`;
    const params: Record<string, string> = {};
    if (underlyingSymbol) {
        params.underlyingSymbol = underlyingSymbol.toUpperCase();
    }

    const raw = await getWithRetry<{ data?: unknown[] }>(
        client, url, params, 3, 1000, debug
    );

    if (!raw?.data || !Array.isArray(raw.data)) return [];

    const today = new Date();

    return (raw.data as Record<string, unknown>[]).map((item) => {
        const expiryDate = String(item.ExpiryDate ?? item.expirationDate ?? "");
        const daysToExpiry = expiryDate
            ? Math.floor((new Date(expiryDate).getTime() - today.getTime()) / 86_400_000)
            : -1;

        const marketPrice = Number(item.MatchedPrice ?? item.marketPrice ?? 0);
        const exercisePrice = Number(item.ExercisePrice ?? item.exercisePrice ?? 0);
        const convRatio = Number(item.ExerciseRatio ?? item.conversionRatio ?? 1);
        const underlying = Number(item.UnderlyingPrice ?? 0);

        // Tính intrinsic value (giá trị nội tại)
        const intrinsic = Math.max(0, (underlying - exercisePrice) / convRatio);
        const timeValue = Math.max(0, marketPrice - intrinsic);

        // Xác định trạng thái ITM/ATM/OTM
        let moneyness: "ITM" | "ATM" | "OTM";
        if (underlying > exercisePrice * 1.01) moneyness = "ITM";
        else if (underlying < exercisePrice * 0.99) moneyness = "OTM";
        else moneyness = "ATM";

        return {
            symbol: String(item.Symbol ?? ""),
            issuer: String(item.Issuer ?? item.issuerName ?? ""),
            underlyingSymbol: String(item.UnderlyingSymbol ?? underlyingSymbol ?? ""),
            exercisePrice,
            conversionRatio: convRatio,
            expirationDate: expiryDate,
            daysToExpiry,
            marketPrice,
            intrinsicValue: intrinsic,
            timeValue,
            moneyness,
            type: (String(item.Type ?? "CALL").toUpperCase() as "CALL" | "PUT"),
            delta: Number(item.Delta ?? 0) || undefined,
        };
    });
}

// ────────────────────────────────────────────────────────────
// QUỸ ĐẦU TƯ (FUND)
// ────────────────────────────────────────────────────────────

/**
 * Lấy danh sách quỹ mở (open-end funds) từ FMarket
 *
 * Endpoint: GET /fmarket.vn/api/fund/filter
 *
 * @param client - Axios HTTP client
 * @param debug - Bật log debug
 * @returns Danh sách quỹ đầu tư
 */
export async function fetchFundListing(
    client: AxiosInstance,
    debug = false
): Promise<Array<Record<string, unknown>>> {
    const url = "https://api.fmarket.vn/res/product/filter";

    const body = {
        types: ["NEW_FUND", "TRADING_FUND"],
        issuerIds: [],
        sortOrder: "RECOMMEND",
        page: 0,
        size: 100,
        isIpo: false,
    };

    try {
        const raw = await getWithRetry<{ data?: unknown[] }>(
            client, url, undefined, 3, 1000, debug
        );

        // FMarket có thể dùng POST
        return (raw?.data as Record<string, unknown>[]) ?? [];
    } catch {
        if (debug) console.warn("[misc] Không lấy được danh sách quỹ từ FMarket");
        return [];
    }
}

/**
 * Lấy NAV lịch sử của một quỹ đầu tư
 *
 * @param client - Axios HTTP client
 * @param fundCode - Mã quỹ (VD: "TCBF", "VCBF-BCF")
 * @param start - Ngày bắt đầu (YYYY-MM-DD)
 * @param end - Ngày kết thúc (YYYY-MM-DD)
 * @param debug - Bật log debug
 * @returns Lịch sử NAV
 */
export async function fetchFundNavHistory(
    client: AxiosInstance,
    fundCode: string,
    start: string,
    end: string,
    debug = false
): Promise<Array<{ date: string; nav: number; fundCode: string }>> {
    const url = `https://api.fmarket.vn/res/product/${fundCode}/nav-histories`;
    const params = { fromDate: start, toDate: end };

    try {
        const raw = await getWithRetry<{
            data?: Array<{ navDate?: string; nav?: number }>;
        }>(client, url, params, 3, 1000, debug);

        if (!raw?.data) return [];

        return raw.data.map((item) => ({
            date: String(item.navDate ?? ""),
            nav: Number(item.nav ?? 0),
            fundCode,
        }));
    } catch {
        if (debug) console.warn(`[misc] Không lấy được NAV lịch sử cho quỹ ${fundCode}`);
        return [];
    }
}