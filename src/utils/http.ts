// ============================================================
// src/utils/http.ts
// HTTP Client dùng chung cho toàn bộ SDK
// Đã loại bỏ Hardcoded Headers của TCBS để dùng chung cho VNDirect/DNSE
// ============================================================

import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";
import axiosRetry from "axios-retry";
import { VnStockConfig } from "../types";

/**
 * Tạo Axios instance trung lập (Neutral Client)
 * Không gắn cứng Referer/Origin của bất kỳ sàn nào tại đây.
 */
export function createHttpClient(config: VnStockConfig): AxiosInstance {
    const client = axios.create({
        timeout: config.timeout || 30000,
        headers: {
            "Content-Type": "application/json",
            // User-Agent chung giả lập trình duyệt
            "User-Agent": config.userAgent || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            // Các headers tùy chỉnh từ config người dùng (nếu có)
            ...config.extraHeaders,
        },
    });

    // Cấu hình tự động retry khi mạng lỗi hoặc timeout
    axiosRetry(client, {
        retries: config.retries || 3,
        retryDelay: axiosRetry.exponentialDelay,
        retryCondition: (error) => {
            return axiosRetry.isNetworkOrIdempotentRequestError(error) || error.code === 'ECONNABORTED';
        },
    });

    return client;
}

/**
 * Thực hiện HTTP GET với retry logic tích hợp sẵn
 * 
 * @param client - Axios instance
 * @param url - URL endpoint
 * @param params - Query parameters
 * @param retries - Số lần thử lại (mặc định 3)
 * @param retryDelay - Thời gian chờ giữa các lần thử (ms)
 * @param debug - Bật log debug
 * @param customHeaders - Headers riêng cho request này (QUAN TRỌNG: Dùng để override Referer/Origin cho từng sàn)
 */
export async function getWithRetry<T>(
    client: AxiosInstance,
    url: string,
    params?: Record<string, unknown>,
    retries = 3,
    retryDelay = 1000,
    debug = false,
    customHeaders?: Record<string, string>
): Promise<T> {
    let lastError: Error | null = null;

    // Merge headers: Instance Headers < Custom Headers
    const config: AxiosRequestConfig = {
        params,
        headers: customHeaders
    };

    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            if (debug) {
                console.log(`[http] GET ${url}`, params ? `params: ${JSON.stringify(params)}` : "");
            }

            const response: AxiosResponse<T> = await client.get<T>(url, config);

            if (debug) {
                console.log(`[http] Response ${response.status}`);
            }

            return response.data;
        } catch (error: unknown) {
            lastError = error instanceof Error ? error : new Error(String(error));

            if (debug) {
                console.warn(
                    `[http] Attempt ${attempt}/${retries} failed for ${url}: ${lastError.message}`
                );
            }

            // Không retry nếu là lỗi 4xx (client error) - Trừ khi là 429 (Too Many Requests)
            if (axios.isAxiosError(error) && error.response) {
                const status = error.response.status;
                if (status >= 400 && status < 500 && status !== 429) {
                    throw new VnStockError(
                        `HTTP ${status}: ${error.response.statusText} - ${url}`,
                        status,
                        url
                    );
                }
            }

            if (attempt < retries) {
                await sleep(retryDelay * attempt); // exponential backoff đơn giản
            }
        }
    }

    throw new VnStockError(
        `Request thất bại sau ${retries} lần thử: ${lastError?.message}`,
        0,
        url
    );
}

/**
 * Thực hiện HTTP POST với retry logic
 */
export async function postWithRetry<T>(
    client: AxiosInstance,
    url: string,
    data?: unknown,
    config: AxiosRequestConfig = {},
    retries = 3,
    retryDelay = 1000,
    debug = false
): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            if (debug) {
                console.log(`[http] POST ${url}`);
            }

            const response: AxiosResponse<T> = await client.post<T>(url, data, config);
            return response.data;
        } catch (error: unknown) {
            lastError = error instanceof Error ? error : new Error(String(error));

            if (attempt < retries) {
                await sleep(retryDelay * attempt);
            }
        }
    }

    throw new VnStockError(
        `POST thất bại sau ${retries} lần thử: ${lastError?.message}`,
        0,
        url
    );
}

/** Hàm delay (ms) */
export const sleep = (ms: number): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Custom Error class cho SDK
 */
export class VnStockError extends Error {
    /** HTTP status code (0 nếu không phải HTTP error) */
    public readonly statusCode: number;
    /** URL gây ra lỗi */
    public readonly url: string;

    constructor(message: string, statusCode: number, url: string) {
        super(message);
        this.name = "VnStockError";
        this.statusCode = statusCode;
        this.url = url;
    }
}

/**
 * Chuyển đổi ngày YYYY-MM-DD sang Unix timestamp (seconds)
 */
export function dateToTimestamp(dateStr: string): number {
    return Math.floor(new Date(dateStr).getTime() / 1000);
}

/**
 * Chuyển đổi Unix timestamp (seconds) sang YYYY-MM-DD
 */
export function timestampToDate(timestamp: number): string {
    const ts = timestamp > 1e10 ? timestamp : timestamp * 1000; // handle ms vs s
    return new Date(ts).toISOString().split("T")[0];
}

/**
 * Lấy ngày hôm nay dạng YYYY-MM-DD
 */
export function today(): string {
    return new Date().toISOString().split("T")[0];
}

/**
 * Validate mã cổ phiếu (1-10 ký tự, chữ hoa)
 */
export function validateSymbol(symbol: string): string {
    const cleaned = symbol.trim().toUpperCase();
    if (!/^[A-Z0-9]{1,10}$/.test(cleaned)) {
        throw new VnStockError(
            `Mã chứng khoán không hợp lệ: "${symbol}". Chỉ chấp nhận chữ hoa và số, tối đa 10 ký tự.`,
            400,
            ""
        );
    }
    return cleaned;
}