export interface ConnectionSegmentDTO {
    status: 'online' | 'offline';
    pct: number;
    start: string;
    end: string;
    dur?: string | null;
    cpuPre?: number | null;
    ramPre?: number | null;
}

export interface ConnectionDisconnectionDTO {
    start: string;
    dur: string;
    cpu?: number | null;
    ram?: number | null;
}

export interface ConnectionHistoryResponseDTO {
    segs: ConnectionSegmentDTO[];
    disconn: ConnectionDisconnectionDTO[];
}

export type RangeType = '24h' | '7d' | '14d';

export const historyConnService = {
    getConnectionHistory: async (
        idMachine: number,
        targetDate: string,
        rangeType: RangeType
    ): Promise<ConnectionHistoryResponseDTO> => {
        try {
            const url = new URL('http://localhost:8000/api/v1/telemetry/connection-history');
            url.searchParams.append('id_machine', idMachine.toString());
            url.searchParams.append('target_date', targetDate);
            url.searchParams.append('range_type', rangeType);

            const response = await fetch(url.toString(), { method: 'GET' });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Errore durante il recupero dello storico connessioni');
            }

            return (await response.json()) as ConnectionHistoryResponseDTO;
        } catch (error) {
            console.error('Errore in getConnectionHistory:', error);
            throw error;
        }
    }
};
