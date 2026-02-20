// ============================================================
// src/modules/vci.ts
// ============================================================

import { AxiosInstance } from "axios";
import { StockListing, StockGroup, IndustrySector, PriceBoardItem, Exchange } from "../types";
import { fetchDnseListing } from "./dnse";
import { getWithRetry } from "../utils/http";

// TCBS API cho index components và bảng giá snapshot
const TCBS_TICKER_INSIGHT = "https://ticker-insight.tcbs.com.vn/stock-insight/v1";

/**
 * Lấy danh sách mã chứng khoán (Dùng DNSE vì tốt nhất hiện tại)
 */
export async function fetchAllListing(
    client: AxiosInstance,
    debug = false
): Promise<StockListing[]> {
    return fetchDnseListing(client, debug);
}

/**
 * Lấy thành phần chỉ số (Dùng TCBS)
 */
export async function fetchIndexComponents(
    client: AxiosInstance,
    indexName: string,
    debug = false
): Promise<StockGroup> {
    const mapIndex: any = { "VNINDEX": "VNINDEX", "VN30": "VN30", "HNX30": "HNX30", "UPCOM": "UpcomIndex" };
    const idx = mapIndex[indexName.toUpperCase()] || indexName.toUpperCase();
    const url = `${TCBS_TICKER_INSIGHT}/index/${idx}/component`;

    try {
        const raw = await getWithRetry<{ data?: any[] }>(client, url, {}, 3, 1000, debug);
        return {
            groupName: indexName,
            symbols: raw.data?.map((i) => i.ticker) || []
        };
    } catch (e) {
        return { groupName: indexName, symbols: [] };
    }
}

export async function fetchAllIndexGroups(client: AxiosInstance, debug = false): Promise<StockGroup[]> {
    const indices = ["VN30", "HNX30", "VNMidCap", "VNSmallCap"];
    const res = [];
    for (const idx of indices) {
        res.push(await fetchIndexComponents(client, idx, debug));
    }
    return res;
}

export async function fetchIndustrySectors(client: AxiosInstance, debug = false): Promise<IndustrySector[]> {
    // Logic: Lấy listing từ DNSE rồi group by industry
    const all = await fetchDnseListing(client, debug);
    const map: Record<string, string[]> = {};
    all.forEach(s => {
        if (!s.industry) return;
        if (!map[s.industry]) map[s.industry] = [];
        map[s.industry].push(s.symbol);
    });
    return Object.keys(map).map(k => ({
        icbCode: "", sectorName: k, industryGroupName: k, symbols: map[k]
    }));
}

/**
 * Lấy bảng giá (Dùng TCBS Snapshot)
 */
export async function fetchPriceBoard(
    client: AxiosInstance,
    symbols: string[],
    debug = false
): Promise<PriceBoardItem[]> {
    if (symbols.length === 0) return [];
    const url = `${TCBS_TICKER_INSIGHT}/stock/second-snapshot`;
    const params = { tickers: symbols.join(",") };

    try {
        const raw = await getWithRetry<{ data?: any[] }>(client, url, params, 3, 1000, debug);
        return (raw.data || []).map(item => ({
            symbol: item.ticker,
            referencePrice: item.refPrice || item.r,
            ceilingPrice: item.ceilPrice || item.c,
            floorPrice: item.floorPrice || item.f,
            matchPrice: item.price || item.p,
            priceChange: item.change,
            priceChangePercent: item.changePercent,
            totalVolume: item.volume || item.v,
            totalValue: item.val,
            bidVolume1: 0, bidPrice1: 0, bidVolume2: 0, bidPrice2: 0, bidVolume3: 0, bidPrice3: 0,
            askVolume1: 0, askPrice1: 0, askVolume2: 0, askPrice2: 0, askVolume3: 0, askPrice3: 0,
            highPrice: item.high,
            lowPrice: item.low,
            avgPrice: item.avgPrice,
            foreignBuyVolume: item.foreignBuy,
            foreignSellVolume: item.foreignSell,
            foreignRoom: item.foreignRoom,
            pe: 0, pb: 0,
            performance1W: 0, performance1M: 0, performance3M: 0, performance1Y: 0
        }));
    } catch (e) { return []; }
}

export async function fetchForeignRoomByExchange(client: AxiosInstance, exchange: Exchange, date?: string, debug = false) {
    // Deprecated
    return [];
}