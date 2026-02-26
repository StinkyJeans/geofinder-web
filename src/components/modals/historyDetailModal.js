'use client';


export default function HistoryDetailModal({ item, onClose }) {
    if (!item) return null;
    return (
        <div className="fixed inset-0 bg-black/30 bg-opacity-50 flex items-center justify-center z-50"
            onClick={onClose}>
            <div className="bg-white rounded-xl p-6 w-full max-w-md"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-slate-800">History Details</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 text-2xl transition rounded-full p-1 w-8 h-8 flex items-center justify-center bg-white shadow-lg hover:bg-gray-200 cursor-pointer"
                    >
                        x
                    </button>
                </div>
                <div className="space-y-2 text-sm">
                    <p className="text-slate-500">IP Address: {item.ip_address}</p>
                    <p className="text-slate-500">City: {item.city}</p>
                    <p className="text-slate-500">Region: {item.region}</p>
                    <p className="text-slate-500">Country: {item.country}</p>
                    <p className="text-slate-500">Latitude: {item.latitude}</p>
                    <p className="text-slate-500">Longitude: {item.longitude}</p>
                    <p className="text-slate-500">Organization: {item.org}</p>
                </div>
            </div>
        </div>
    )
}