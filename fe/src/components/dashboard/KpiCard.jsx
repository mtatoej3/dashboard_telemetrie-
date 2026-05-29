export function KpiCard({ label, icon, children }) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-0.5">
                <span>{label}</span>
                {icon}
            </div>
            {children}
        </div>
    )
}
