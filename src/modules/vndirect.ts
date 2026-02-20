// ============================================================
// src/modules/vndirect.ts
// Module lấy dữ liệu từ VNDIRECT API (Finfo & DChart)
// ============================================================

import axios, { AxiosInstance } from "axios";
import {
    OHLCVCandle,
    StockListing,
    CompanyOverview,
    CorporateEvent,
    ForeignTrading,
    Interval,
} from "../types";
import { getWithRetry, dateToTimestamp, timestampToDate, validateSymbol } from "../utils/http";

const FINFO_API = "https://finfo-api.vndirect.com.vn/v4";
const DCHART_API = "https://dchart-api.vndirect.com.vn/dchart";
const COMMON_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Accept-Encoding": "gzip, deflate, br",
    "Connection": "keep-alive"
};

const DCHART_HEADERS = {
    ...COMMON_HEADERS,
    "Referer": "https://dchart.vndirect.com.vn/",
    "Origin": "https://dchart.vndirect.com.vn",
    "Host": "dchart-api.vndirect.com.vn"
};

const FINFO_HEADERS = {
    ...COMMON_HEADERS,
    "Referer": "https://dstock.vndirect.com.vn/",
    "Origin": "https://dstock.vndirect.com.vn",
    "Host": "finfo-api.vndirect.com.vn"
};

/**
 * Lấy dữ liệu OHLCV từ VNDirect DChart API
 * API này hỗ trợ tốt các khung thời gian và trả về dữ liệu nhẹ (tương tự TradingView)
 */
export async function fetchVndirectOHLCV(
    _client: AxiosInstance,
    symbol: string,
    start: string,
    end: string,
    interval: Interval = Interval.D1,
    debug = false
): Promise<OHLCVCandle[]> {
    const ticker = validateSymbol(symbol);
    const url = `${DCHART_API}/history`;

    // Map interval của SDK sang resolution của VNDirect
    // VNDirect: 1, 5, 15, 30, 60, D, W, M
    let resolution = "D";
    switch (interval) {
        case Interval.M1: resolution = "1"; break;
        case Interval.M5: resolution = "5"; break;
        case Interval.M15: resolution = "15"; break;
        case Interval.M30: resolution = "30"; break;
        case Interval.H1: resolution = "60"; break;
        case Interval.D1: resolution = "1D"; break; // DChart dùng 1D
        case Interval.W1: resolution = "1W"; break;
        case Interval.MN: resolution = "1M"; break;
        default: resolution = "1D";
    }

    const params = {
        resolution,
        symbol: ticker,
        from: dateToTimestamp(start),
        to: dateToTimestamp(end),
    };

    try {
        // DChart trả về dạng: { t: [], o: [], h: [], ... }
        const response = await axios.get(url, {
            params,
            headers: DCHART_HEADERS,
            timeout: 20000
        });

        const raw = response.data;
        if (!raw || !raw.t || raw.s === "no_data") return [];

        const candles: OHLCVCandle[] = [];
        for (let i = 0; i < raw.t.length; i++) {
            candles.push({
                time: raw.t[i] * 1000, // Unix seconds -> ms
                date: timestampToDate(raw.t[i]),
                open: raw.o[i],
                high: raw.h[i],
                low: raw.l[i],
                close: raw.c[i],
                volume: raw.v[i],
            });
        }
        return candles;
    } catch (e) {
        if (debug) console.error("VNDIRECT OHLCV Error:", e);
        return [];
    }
}

/**
 * Lấy danh sách chứng khoán niêm yết từ Finfo
 */
export async function fetchVndirectListing(
    _client: AxiosInstance,
    debug = false
): Promise<StockListing[]> {
    const url = `${FINFO_API}/stocks`;
    // Query lấy tất cả cổ phiếu (STOCK), ETF đang niêm yết (LISTED)
    const params = {
        q: "type:IFC,ETF,STOCK~status:LISTED",
        fields: "code,companyName,companyNameEng,shortName,floor,industryName,listedDate",
        size: 3000 // Lấy tối đa 3000 mã
    };

    try {

        const response = await axios.get(url, {
            params,
            headers: FINFO_HEADERS,
            timeout: 15000
        });

        const raw = response.data;
        if (!raw?.data) return [];

        return raw.data.map((item: any) => ({
            symbol: item.code,
            name: item.companyName,
            exchange: item.floor,
            industry: item.industryName,
            subIndustry: "",
            icbCode: "",
            listedDate: item.listedDate,
            listedShares: 0, // API list không trả về field này, cần gọi detail nếu muốn
            type: item.type === 'ETF' ? 'etf' : 'stock',
            status: 'listed'
        }));
    } catch (e) {
        return [];
    }
}

/**
 * Lấy thông tin tổng quan công ty (Company Profile)
 */
export async function fetchVndirectCompanyOverview(
    client: AxiosInstance,
    symbol: string,
    debug = false
): Promise<CompanyOverview> {
    const ticker = validateSymbol(symbol);
    const url = `${FINFO_API}/company_profiles`;
    const params = { q: `code:${ticker}` };

    try {
        const response = await axios.get(url, {
            params,
            headers: FINFO_HEADERS,
            timeout: 15000
        });

        const raw = response.data;
        const profile = raw?.data?.[0];

        if (!profile) throw new Error("No data found");

        return {
            symbol: profile.code,
            name: profile.companyName,
            shortName: profile.companyName, // VNDirect ít dùng shortName
            exchange: "", // Cần lấy từ listing hoặc nguồn khác nếu null
            industry: profile.industryName,
            subIndustry: "",
            sector: "",
            icbCode: "",
            description: profile.overview || "",
            address: profile.address,
            website: profile.website,
            phone: profile.phone,
            foundedYear: new Date(profile.establishmentDate).getFullYear(),
            listedDate: profile.listingDate,
            charteredCapital: profile.charterCapital,
            sharesOutstanding: 0, // Cần gọi API khác
            marketCap: 0, // Cần gọi API realtime
            parValue: 10000,
            shareholderCount: profile.shareholders
        };
    } catch (e) {
        throw e;
    }
}

/**
 * Lấy lịch sự kiện quyền (Cổ tức, họp ĐHCĐ, v.v.)
 */
export async function fetchVndirectEvents(
    client: AxiosInstance,
    symbol: string,
    debug = false
): Promise<CorporateEvent[]> {
    const ticker = validateSymbol(symbol);
    const url = `${FINFO_API}/events`;
    const params = {
        q: `locale:VN~code:${ticker}`,
        sort: "effectiveDate:desc",
        size: 50
    };

    try {
        const response = await axios.get(url, {
            params,
            headers: FINFO_HEADERS,
            timeout: 15000
        });

        const raw = response.data;
        if (!raw?.data) return [];

        return raw.data.map((item: any) => ({
            symbol: item.code,
            eventType: item.type,
            exDate: item.effectiveDate, // Ngày giao dịch không hưởng quyền
            recordDate: item.registrationDate, // Ngày ĐKCC
            executionDate: item.exerciseDate,
            ratio: item.content, // VNDirect gộp tỷ lệ vào content
            description: item.content
        }));
    } catch (e) {
        return [];
    }
}

/**
 * Lấy dữ liệu giao dịch khối ngoại (Foreign Trading)
 */
export async function fetchVndirectForeignTrading(
    client: AxiosInstance,
    symbol: string,
    start: string,
    end: string,
    debug = false
): Promise<ForeignTrading[]> {
    const ticker = validateSymbol(symbol);
    const url = `${FINFO_API}/foreigns`;

    // API VNDirect filter theo date string YYYY-MM-DD
    const params = {
        q: `code:${ticker}~tradingDate:gte:${start}~tradingDate:lte:${end}`,
        sort: "tradingDate:desc",
        size: 1000
    };

    try {
        const response = await axios.get(url, {
            params,
            headers: FINFO_HEADERS,
            timeout: 15000
        });

        const raw = response.data;
        if (!raw?.data) return [];

        return raw.data.map((item: any) => ({
            symbol: item.code,
            date: item.tradingDate,
            foreignBuyVolume: item.buyVolume,
            foreignBuyValue: item.buyValue,
            foreignSellVolume: item.sellVolume,
            foreignSellValue: item.sellValue,
            foreignNetVolume: item.netVolume,
            foreignNetValue: item.netValue,
            currentForeignRoom: item.currentRoom,
            totalForeignRoom: item.totalRoom,
            foreignRoomUsedPercent: (item.totalRoom > 0) ? ((item.totalRoom - item.currentRoom) / item.totalRoom) * 100 : 0
        }));
    } catch (e) {
        return [];
    }
}