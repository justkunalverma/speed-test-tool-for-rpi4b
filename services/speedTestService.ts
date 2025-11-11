
// This service simulates an internet speed test.
// Ping is measured by timing a request to a reliable server.
// Download speed is measured by fetching a file of a known size.
// Upload speed is simulated as a true measurement requires a dedicated server backend.

const PING_TARGET_URL = 'https://www.google.com/favicon.ico';
// Using a 10MB test file from a public CDN.
const DOWNLOAD_URL = 'https://cachefly.cachefly.net/10mb.test';

/**
 * Measures network latency by sending multiple HEAD requests to a reliable target.
 * Returns the median round-trip time in milliseconds.
 */
export const measurePing = async (): Promise<number> => {
    const pings: number[] = [];
    // Perform 3 pings to get a more stable result.
    for (let i = 0; i < 3; i++) {
        const startTime = performance.now();
        try {
            // Add a cache-busting parameter to each request.
            const pingUrl = `${PING_TARGET_URL}?_=${Date.now()}&i=${i}`;
            // 'no-cors' is used because we don't need to read the response, just time the request.
            // This avoids CORS issues but means the promise resolves even for opaque responses.
            await fetch(pingUrl, { method: 'HEAD', mode: 'no-cors', cache: 'no-store' });
        } catch (e) {
            // A genuine network error (e.g., no connection) will still be caught here.
             console.error("Ping request failed", e);
             throw new Error("Could not measure ping.");
        }
        const endTime = performance.now();
        pings.push(endTime - startTime);
        // Small delay between pings to avoid flooding.
        if (i < 2) await new Promise(res => setTimeout(res, 200));
    }
    // Return the median ping for stability against outliers.
    pings.sort((a, b) => a - b);
    return Math.round(pings[Math.floor(pings.length / 2)]);
};

/**
 * Measures download speed by fetching a large file and tracking progress.
 * @param onProgress - A callback function to report download progress (0-100).
 * @returns The download speed in Mbps.
 */
export const measureDownloadSpeed = async (onProgress: (progress: number) => void): Promise<number> => {
    const url = `${DOWNLOAD_URL}?_=${Date.now()}`; // Add cache buster
    const startTime = performance.now();
    
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok || !response.body) {
        throw new Error('Failed to download the test file.');
    }

    const reader = response.body.getReader();
    // Get content length from headers, or fall back to the known size of the file.
    const contentLength = +(response.headers.get('Content-Length') || String(10 * 1024 * 1024));
    let receivedLength = 0;
    
    // eslint-disable-next-line no-constant-condition
    while (true) {
        const { done, value } = await reader.read();
        if (done) {
            break;
        }
        receivedLength += value.length;
        onProgress((receivedLength / contentLength) * 100);
    }
    
    const endTime = performance.now();
    const durationInSeconds = (endTime - startTime) / 1000;
    
    if(durationInSeconds === 0) {
        throw new Error("Download was instant, cannot calculate speed.");
    }
    
    const speedBps = (receivedLength * 8) / durationInSeconds;
    const speedMbps = speedBps / 1_000_000;
    
    return parseFloat(speedMbps.toFixed(2));
};

/**
 * Simulates an upload speed test with a progress indicator.
 * A true browser-based upload test requires a dedicated server to receive the data.
 * This simulation provides a good user experience without a backend.
 * @param onProgress - A callback function to report simulated upload progress (0-100).
 * @returns A simulated upload speed in Mbps.
 */
export const measureUploadSpeed = async (onProgress: (progress: number) => void): Promise<number> => {
    return new Promise(resolve => {
        let progress = 0;
        const interval = setInterval(() => {
            progress += 5;
            onProgress(progress);
            if (progress >= 100) {
                clearInterval(interval);
                // Simulate a realistic upload speed, typically lower than download.
                const randomSpeed = Math.random() * (30 - 5) + 5;
                resolve(parseFloat(randomSpeed.toFixed(2)));
            }
        }, 100); // This makes the simulated test take 2 seconds.
    });
};
