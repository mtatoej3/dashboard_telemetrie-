// Colonna di 3 card statistiche (min/max/media) che riempie lo spazio della ex
// card "Storico connessioni". Il contenuto segue il tab attivo del grafico:
//  - tab "pc"  → CPU, RAM, Disco
//  - tab "jvm" → JVM Memoria, CPU Processo, (terza card senza dati)

const fallback = { min: 0, max: 0, avg: 0 }

function StatBlock({ color, label, a, empty = false }) {
    if (empty) {
        return (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex-1 min-h-0 flex flex-col justify-center items-center text-slate-300 dark:text-slate-600">
                <span className="text-2xl font-mono font-semibold select-none">--%</span>
                <span className="text-[11px] mt-1">Nessun dato</span>
            </div>
        )
    }
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex-1 min-h-0 flex flex-col justify-center gap-1.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <span style={{ background: color, width: 8, height: 8, borderRadius: '50%', display: 'inline-block' }} />
                {label}
            </div>
            <div className="grid grid-cols-3 gap-2">
                {[['Min', a.min], ['Max', a.max], ['Ø', a.avg]].map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-center gap-1.5">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wide">{k}</span>
                        <span className="text-[19.8px] font-mono font-semibold text-slate-700 dark:text-slate-200 leading-tight">{v}%</span>
                    </div>
                ))}
            </div>
        </div>
    )
}

export function StatColumn({ tab, telemetryStats, ignitionData }) {
    const cpuA = telemetryStats?.cpu ?? fallback
    const ramA = telemetryStats?.ram ?? fallback
    const diskA = telemetryStats?.disk ?? fallback

    const jvmA = ignitionData?.jvmCards
        ? { min: ignitionData.jvmCards.min_val, max: ignitionData.jvmCards.max_val, avg: ignitionData.jvmCards.avg_val }
        : fallback
    const jcpuA = ignitionData?.cpuCards
        ? { min: ignitionData.cpuCards.min_val, max: ignitionData.cpuCards.max_val, avg: ignitionData.cpuCards.avg_val }
        : fallback

    const blocks = tab === 'jvm'
        ? [
            { color: '#0F6E56', label: 'JVM Memoria', a: jvmA },
            { color: '#BA7517', label: 'CPU Processo', a: jcpuA },
            { empty: true },
        ]
        : [
            { color: '#7F77DD', label: 'CPU', a: cpuA },
            { color: '#185FA5', label: 'RAM', a: ramA },
            { color: '#D4537E', label: 'Disco', a: diskA },
        ]

    return (
        <div className="flex flex-col gap-3 h-full min-h-0">
            {blocks.map((b, i) => (
                <StatBlock key={i} {...b} />
            ))}
        </div>
    )
}
