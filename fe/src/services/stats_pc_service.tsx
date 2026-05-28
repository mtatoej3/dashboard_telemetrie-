// All'interno di src/services/heatmap_service.ts (o crea un file telemetry_service.ts)

export interface TelemetryStatsSeriesDTO {
    labels: string[];
    cpu_series: number[];
    memory_series: number[];
    disk_series: number[];
}

// Aggiungi questo metodo all'oggetto heatmapService esistente:
export const telemetryService = {
    // ... getHeatmapData di prima ...

    /**
     * Recupera le medie aggregate di CPU, RAM e Disco strutturate in serie separate.
     * @param idMachine ID della macchina
     * @param targetDate Data base (YYYY-MM-DD)
     * @param rangeType Tipo di periodo ('24h' | '7d' | '14d')
     */
    getStatsSummary: async (
        idMachine: number,
        targetDate: string,
        rangeType: '24h' | '7d' | '14d'
    ): Promise<TelemetryStatsSeriesDTO> => {
        try {
            const url = new URL('http://localhost:8000/api/v1/telemetry/stats-summary');
            url.searchParams.append('id_machine', idMachine.toString());
            url.searchParams.append('target_date', targetDate);
            url.searchParams.append('range_type', rangeType);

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