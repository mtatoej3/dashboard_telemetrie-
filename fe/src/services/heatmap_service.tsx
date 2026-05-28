const BASE_URL = 'http://localhost:8000/api/v1';

// Definiamo il tipo dei dati in base al DTO che sputa fuori FastAPI
export interface ChunkTelemetryDTO {
    filename: string;
    rows: number;
    time_bucket: string | null; // Arriva come stringa ISO dal JSON
    condition: 'OK' | 'VUOTO' | 'CHUNKED_LOCALE';
}

export const heatmapService = {
    /**
     * Recupera i dati della telemetria a passi di 2 minuti per una specifica macchina e data.
     * * @param idMachine - L'ID della macchina (es. 34)
     * @param targetDate - La data di fine nel formato 'YYYY-MM-DD HH:MM:SS'
     * @returns L'array di chunk Parquet tipizzato con lo stato per la heatmap
     */
    getHeatmapData: async (idMachine: number, targetDate: string): Promise<ChunkTelemetryDTO[]> => {
        try {
            const url = new URL(`${BASE_URL}/telemetry/heatmap`);
            url.searchParams.append('id_machine', idMachine.toString());
            url.searchParams.append('target_date', targetDate);

            const response = await fetch(url.toString(), {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                // Gestione degli errori standard di FastAPI (struttura { detail: "..." })
                const errorData = await response.json();
                throw new Error(errorData.detail || `Errore del server: ${response.status}`);
            }

            // Castiamo la risposta JSON nell'array tipizzato
            return (await response.json()) as ChunkTelemetryDTO[];

        } catch (error) {
            console.error('Errore durante la fetch in heatmapService:', error);
            throw error;
        }
    }
};