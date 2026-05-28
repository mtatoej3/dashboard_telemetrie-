export interface VersionConfigDTO {
    file_version: number;
    file_date: string;
    name?: string;
    original_filename?: string;
    uploaded_at?: string;
    uploaded_by?: string;
    customer_name?: string;
}

export const versionConfigService = {
    getConfigVersion: async (
        idMachine: number,
        targetDate: string
    ): Promise<VersionConfigDTO> => {
        try {
            const url = new URL('http://localhost:8000/api/v1/files/config-version');
            url.searchParams.append('id_machine', idMachine.toString());
            url.searchParams.append('target_date', targetDate);

            const response = await fetch(url.toString(), { method: 'GET' });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Errore durante il recupero della versione config');
            }

            return (await response.json()) as VersionConfigDTO;
        } catch (error) {
            console.error('Errore in getConfigVersion:', error);
            throw error;
        }
    }
};
