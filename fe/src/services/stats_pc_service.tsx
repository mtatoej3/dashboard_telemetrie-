// All'interno di src/services/heatmap_service.ts (o crea un file telemetry_service.ts)

export interface RawStats {
    min: number;
    max: number;
    avg: number;
}

export interface TelemetryStatsSeriesDTO {
    labels: string[];
    timestamps: string[];
    cpu_series: number[];
    memory_series: number[];
    disk_series: number[];
    cpu_stats: RawStats;
    memory_stats: RawStats;
    disk_stats: RawStats;
    bucket_minutes?: number;
}

export interface ZoomWindow {
    start: string;
    end: string;
}

// Aggiungi questo metodo all'oggetto heatmapService esistente:
export const telemetryService = {
    // ... getHeatmapData di prima ...

    /**
     * Recupera le medie aggregate di CPU, RAM e Disco strutturate in serie separate (24h).
     * @param idMachine ID della macchina
     * @param targetDate Data base (YYYY-MM-DD)
     */
    getStatsSummary: async (
        idMachine: number,
        targetDate: string,
        opts?: ZoomWindow
    ): Promise<TelemetryStatsSeriesDTO> => {
        try {
            const url = new URL('http://localhost:8000/api/v1/telemetry/stats-summary');
            url.searchParams.append('id_machine', idMachine.toString());
            url.searchParams.append('target_date', targetDate);
            if (opts?.start && opts?.end) {
                url.searchParams.append('start', opts.start);
                url.searchParams.append('end', opts.end);
            }

            const response = await fetch(url.toString(), { method: 'GET' });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Errore durante il recupero delle statistiche');
            }

            return (await response.json()) as TelemetryStatsSeriesDTO;
        } catch (error) {
            console.error('Errore in getStatsSummary:', error);
            throw error;
        }
    }
};