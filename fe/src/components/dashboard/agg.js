export function agg(arr) {
    if (!arr || arr.length === 0) return { min: 0, max: 0, avg: 0 }
    return {
        min: Math.min(...arr),
        max: Math.max(...arr),
        avg: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
    }
}
