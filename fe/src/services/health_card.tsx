export interface HealthScoreDTO {
    health_score: number;
    availability_score: number;
}

export const healthCardService = {
    /**
     * Recupera l'health score della macchina.
     * @param idMachine ID della macchina
     * @param targetDate Data base (YYYY-MM-DD)
     * @param rangeType Tipo di periodo ('24h' | '7d' | '14d')
     */
    getHealthScore: async (
        idMachine: number,
        targetDate: string,
        rangeType: '24h' | '7d' | '14d'
    ): Promise<HealthScoreDTO> => {
        try {
            const url = new URL('http://localhost:8000/api/v1/telemetry/health-score');
            url.searchParams.append('id_machine', idMachine.toString());
            url.searchParams.append('target_date', targetDate);
            url.searchParams.append('range_type', rangeType);

            const response = await fetch(url.toString(), { method: 'GET' });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Errore durante il recupero dello health score');
            }

            return (await response.json()) as HealthScoreDTO;
        } catch (error) {
            console.error('Errore in getHealthScore:', error);
            throw error;
        }
    }
};
