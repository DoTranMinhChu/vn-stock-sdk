// ============================================================
// src/modules/dnse.ts
// ============================================================

import { AxiosInstance } from "axios";
import { OHLCVCandle, Interval, StockListing, FuturesContract } from "../types";
import { getWithRetry, dateToTimestamp, timestampToDate, validateSymbol } from "../utils/http";

const DNSE_CHART_API = "https://services.entrade.com.vn/chart-api/v2";
const DNSE_PRODUCT_API = "https://services.entrade.com.vn/dnse-product-service";

export async function fetchDnseOHLCV(
    client: AxiosInstance,
    symbol: string,
    start: string,
    end: string,
    interval: Interval = Interval.D1,
    debug = false
): Promise<OHLCVCandle[]> {
    const ticker = validateSymbol(symbol);
    const resolutionMap: any = { "1": "1", "5": "5", "15": "15", "30": "30", "60": "60", "D": "D" };
    const resolution = resolutionMap[interval] || "D";
    const url = `${DNSE_CHART_API}/ohlcs/stock`;

    try {
        const raw = await getWithRetry<any>(client, url, {
            from: dateToTimestamp(start),
            to: dateToTimestamp(end),
            symbol: ticker,
            resolution
        }, 3, 1000, debug);

        if (!raw?.t) return [];
        return raw.t.map((ts: number, i: number) => ({
            time: ts * 1000,
            date: timestampToDate(ts),
            open: raw.o[i],
            high: raw.h[i],
            low: raw.l[i],
            close: raw.c[i],
            volume: raw.v[i]
        }));
    } catch (e) { return []; }
}

/**
 * Lấy danh sách toàn bộ chứng khoán niêm yết
 * API này rất ổn định và đầy đủ
 */
export async function fetchDnseListing(client: AxiosInstance, debug = false): Promise<StockListing[]> {
    const url = `${DNSE_PRODUCT_API}/securities`;
    try {
        const raw = await getWithRetry<any[]>(client, url, {}, 3, 1000, debug);
        if (!Array.isArray(raw)) return [];
        return raw.map(item => ({
            symbol: item.code || item.symbol,
            name: item.name || item.companyName,
            exchange: item.exchange,
            industry: item.industry,
            subIndustry: item.subIndustry,
            icbCode: item.icbCode,
            listedDate: item.listedDate,
            listedShares: item.outstandingShares,
            type: "stock",
            status: "listed"
        }));
    } catch (e) { 
        
        return []; }
}

export async function fetchDnseDerivativeOHLCV(client: AxiosInstance, symbol: string, start: string, end: string, interval: Interval = Interval.D1, debug = false): Promise<OHLCVCandle[]> {
    const url = `${DNSE_CHART_API}/ohlcs/derivative`;
    try {
        const raw = await getWithRetry<any>(client, url, {
            from: dateToTimestamp(start),
            to: dateToTimestamp(end),
            symbol: symbol.toUpperCase(),
            resolution: "D"
        }, 3, 1000, debug);
        if (!raw?.t) return [];
        return raw.t.map((ts: number, i: number) => ({
            time: ts * 1000,
            date: timestampToDate(ts),
            open: raw.o[i],
            high: raw.h[i],
            low: raw.l[i],
            close: raw.c[i],
            volume: raw.v[i]
        }));
    } catch (e) { return []; }
}

export async function fetchDnseFuturesContracts(client: AxiosInstance, debug = false): Promise<FuturesContract[]> {
    // URL này có thể thay đổi, check lại sau
    return [];
}

export async function fetchDnseIndexOHLCV(client: AxiosInstance, indexName: string, start: string, end: string, interval: Interval, debug = false): Promise<OHLCVCandle[]> {
    const url = `${DNSE_CHART_API}/ohlcs/index`;
    try {
        const raw = await getWithRetry<any>(client, url, {
            from: dateToTimestamp(start),
            to: dateToTimestamp(end),
            symbol: indexName.toUpperCase(),
            resolution: "D"
        }, 3, 1000, debug);
        if (!raw?.t) return [];
        return raw.t.map((ts: number, i: number) => ({
            time: ts * 1000,
            date: timestampToDate(ts),
            open: raw.o[i],
            high: raw.h[i],
            low: raw.l[i],
            close: raw.c[i],
            volume: raw.v[i]
        }));
    } catch (e) { return []; }
}

export function getDnseIntervalLimits(interval: Interval) {
    return { maxDays: 365, description: "DNSE limit" };
}