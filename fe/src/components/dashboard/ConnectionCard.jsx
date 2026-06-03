import { useState } from 'react'

export function ConnectionCard({ mid, range, selectedDate, connectionHistory, timezone = 'UTC' }) {
    const { segs, disconn } = connectionHistory || { segs: [], disconn: [] }
    const [activeOffline, setActiveOffline] = useState(null)

    // Formatta un ISO UTC string ("2026-06-03T08:11:00Z") in HH:MM nella timezone scelta.
    // withDate=true aggiunge il prefisso DD/MM.
    const fmt = (isoStr, withDate = false) => {
        if (!isoStr) return '—'
        const d = new Date(isoStr)
        if (timezone === 'UTC') {
            const hh = String(d.getUTCHours()).padStart(2, '0')
            const mm = String(d.getUTCMinutes()).padStart(2, '0')
            if (!withDate) return `${hh}:${mm}`
            const dd = String(d.getUTCDate()).padStart(2, '0')
            const mo = String(d.getUTCMonth() + 1).padStart(2, '0')
            return `${dd}/${mo} ${hh}:${mm}`
        } else {
            if (!withDate) return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
            return d.toLocaleString('it-IT', {
                day: '2-digit', month: '2-digit',
                hour: '2-digit', minute: '2-digit'
            }).replace(',', '')
        }
    }

    // Calcola le 5 label dell'asse X per il range 24h.
    // In modalità locale sposta le label di midnight UTC in poi del offset di fuso.
    const xLabels = (() => {
        if (range !== '24h') return ['Inizio', '', '', '', 'Fine']
        if (timezone === 'UTC') return ['00:00', '06:00', '12:00', '18:00', '24:00']
        const offsetMin = -new Date().getTimezoneOffset()
        return [0, 360, 720, 1080, 1440].map(min => {
            const total = (min + offsetMin + 1440) % 1440
            const h = Math.floor(total / 60)
            const m = total % 60
            return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
        })
    })()

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2 flex-1">
            <div>
                <div className="text-sm font-medium">Storico connessioni</div>
                <div className="text-xs text-slate-400">
                    Timeline {range} · <span className="font-mono">{timezone === 'UTC' ? 'UTC' : 'ora locale'}</span>
                </div>
            </div>

            <div className="flex h-6 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                {segs.map((seg, i) => (
                    <div
                        key={i}
                        onClick={() => seg.status === 'offline' && setActiveOffline(seg)}
                        style={{ flex: seg.pct, background: seg.status === 'online' ? '#0F6E56' : '#A32D2D' }}
                        className={`transition-all ${seg.status === 'offline' ? 'cursor-pointer hover:brightness-75' : ''}`}
                        title={`${seg.status.toUpperCase()} ${fmt(seg.start)} — ${fmt(seg.end)}${seg.dur ? ' (' + seg.dur + ')' : ''}`}
                    />
                ))}
            </div>

            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                {xLabels.map((l, i) => <span key={i}>{l}</span>)}
            </div>

            {activeOffline && (
                <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-3 text-xs relative">
                    <button
                        onClick={() => setActiveOffline(null)}
                        className="absolute top-2 right-2 text-slate-400 hover:text-slate-600"
                    >✕</button>
                    <div className="font-medium text-red-600 dark:text-red-400 mb-2">
                        Disconnessione {fmt(activeOffline.start)} — {fmt(activeOffline.end)}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <div><span className="text-slate-400 block">Durata</span><strong className="font-mono">{activeOffline.dur}</strong></div>
                        <div><span className="text-slate-400 block">CPU pre-offline</span><strong className="font-mono text-red-600">{activeOffline.cpuPre}%</strong></div>
                        <div><span className="text-slate-400 block">RAM pre-offline</span><strong className="font-mono text-red-600">{activeOffline.ramPre}%</strong></div>
                    </div>
                </div>
            )}

            <div className="overflow-y-auto flex-1" style={{ minHeight: 80 }}>
                <table className="w-full text-xs border-collapse">
                    <thead>
                        <tr className="text-slate-400 text-left">
                            <th className="pb-1.5 font-medium">Inizio</th>
                            <th className="pb-1.5 font-medium">Durata</th>
                            <th className="pb-1.5 font-medium">CPU pre</th>
                            <th className="pb-1.5 font-medium">RAM pre</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                        {[...disconn].reverse().map((d, i) => (
                            <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                <td className="py-1.5">{fmt(d.start, true)}</td>
                                <td className="py-1.5 text-red-500 font-medium">{d.dur}</td>
                                <td className="py-1.5">{d.cpu}%</td>
                                <td className="py-1.5">{d.ram}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
