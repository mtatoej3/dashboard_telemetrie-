// Integrazione in src/services/heatmap_service.ts

export interface IgnitionCardStats {
    min_val: number;
    max_val: number;
    avg_val: number;
}

export interface TelemetryIgnitionResponseDTO {
    timestamps: string[];
    cpu_series: (number | null)[];
    jvm_memory_series: (number | null)[];
    cpu_cards: IgnitionCardStats;
    jvm_memory_cards: IgnitionCardStats;
}

// Aggiungi questo metodo all'oggetto dei servizi:
export const ignitionService = {
    getIgnitionStats: async (
        idMachine: number,
        targetDate: string,
        rangeType: '24h' | '7d' | '14d'
    ): Promise<TelemetryIgnitionResponseDTO> => {
        try {
            const url = new URL('http://localhost:8000/api/v1/telemetry/ignition-stats');
            url.searchParams.append('id_machine', idMachine.toString());
            url.searchParams.append('target_date', targetDate);
            url.searchParams.append('range_type', rangeType);

            const response = await fetch(url.toString(), { method: 'GET' });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Errore durante il recupero dei dati Ignition');
            }

            return (await response.json()) as TelemetryIgnitionResponseDTO;
        } catch (error) {
            console.error('Errore in getIgnitionStats:', error);
            throw error;
        }
    }
};