// services/assetService.ts


const API_BASE_URL = 'http://localhost:8000/api/v1';

// Definizione delle interfacce basate sui DTO del Backend
export interface CustomerDropdown {
    id: number;
    name: string;
}

export interface MachineDropdown {
    id: number;
    machine_id: string;
}

export const assetService = {
    /**
     * Recupera la lista minima dei clienti (id e nome) per il primo dropdown.
     */
    getCustomersDropdown: async (): Promise<CustomerDropdown[]> => {
        try {
            const response = await fetch(`${API_BASE_URL}/assets/customers-dropdown`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`Errore nel recupero clienti: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error("Errore in assetService.getCustomersDropdown:", error);
            throw error;
        }
    },

    /**
     * Recupera le macchine associate a un determinato cliente per il secondo dropdown.
     */
    getMachinesByCustomerDropdown: async (customerId: number): Promise<MachineDropdown[]> => {
        if (!customerId) return [];

        try {
            const response = await fetch(`${API_BASE_URL}/assets/customers/${customerId}/machines-dropdown`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`Errore nel recupero macchine: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error(`Errore in assetService.getMachinesByCustomerDropdown per cliente ${customerId}:`, error);
            throw error;
        }
    },

    /**
     * Recupera la lista di tutte le macchine con il nome del cliente per un dropdown unificato.
     */
    getAllMachinesDropdown: async (): Promise<any[]> => {
        try {
            const response = await fetch(`${API_BASE_URL}/assets/all-machines-dropdown`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`Errore nel recupero macchine globali: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error("Errore in assetService.getAllMachinesDropdown:", error);
            throw error;
        }
    }
};