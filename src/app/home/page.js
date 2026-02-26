'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, getToken, removeToken } from '@/lib/auth';
import supabase from '@/lib/supabase';
import { Globe, Search } from 'griddy-icons';
import HistoryDetailModal from '@/components/modals/historyDetailModal';



export default function HomePage() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [myGeoData, setMyGeoData] = useState(null);
    const [displayedGeo, setDisplayedGeo] = useState(null);
    const [ipInput, setIpInput] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        const currentUser = getUser();
        if (!currentUser) {
            router.replace('/login');
            return;
        }
        setUser(currentUser);
        fetchMyGeo();
        fetchHistory(currentUser.id);
    }, []);

    const fetchMyGeo = async () => {
        try {
            const res = await fetch(`https://ipinfo.io/json?token=${process.env.NEXT_PUBLIC_IPINFO_TOKEN}`);
            const data = await res.json();
            const [lat, lng] = (data.loc || '0.0').split(',');
            const geo = { ...data, latitude: parseFloat(lat), longitude: parseFloat(lng) };
            setMyGeoData(geo);
            setDisplayedGeo(geo);
        } catch (err) {
            setError('Failed to fetch your geo information.');
        }
    };

    const fetchHistory = async (userId) => {
        const { data } = await supabase
            .from('search_history')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        if (data) setHistory(data);
    };
    const isValidIp = (ip) => {
        const ipv4 = /^(\d{1,3}\.){3}\d{1,3}$/;
        const ipv6 = /^([0-9a-fA-F:]+)$/;
        return ipv4.test(ip) || ipv6.test(ip);
    }

    const handleSearch = async () => {
        const searchIp = ipInput.trim();
        setError('');

        if (!searchIp) return;

        if (!isValidIp(searchIp)) {
            setError('Please enter a valid IP address.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`https://ipinfo.io/${searchIp}/json?token=${process.env.NEXT_PUBLIC_IPINFO_TOKEN}`);
            const data = await res.json();

            if (data.error) {
                setError('IP address not found.');
                return;
            }
            const [lat, lng] = (data.loc || '0.0').split(',');
            const geo = { ...data, latitude: parseFloat(lat), longitude: parseFloat(lng) };
            setDisplayedGeo(geo);

            const historyError = await saveHistory(searchIp, geo);
            if (historyError) {
                setError('Failed to save search history.');
            } else {
                setError('');
            }
            fetchHistory(user.id);
        } catch {
            setError('Failed to fetch geo information.');
        } finally {
            setLoading(false);
        }
    };

    const saveHistory = async (ip, geo) => {
        const { error } = await supabase.from('search_history').insert({
            user_id: user.id,
            ip_address: ip,
            city: geo.city || '',
            region: geo.region || '',
            country: geo.country || '',
            latitude: geo.latitude,
            longitude: geo.longitude,
            org: geo.org || '',
        });
        return error || null;
    };

    const handleClear = () => {
        setIpInput('');
        setError('');
        setDisplayedGeo(myGeoData);
    };

    const toggleSelect = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
        );
    };

    const handleDeleteSelected = async () => {
        if (selectedIds.length === 0)
            return;
        const { error } = await supabase.from('search_history').delete().in('id', selectedIds);
        if (error) {
            setError('Failed to delete selected history.');
        }
        setSuccessMessage('History deleted successfully.');
        setTimeout(() => {
            setSuccessMessage('');
        }, 2000);
        setSelectedIds([]);
        fetchHistory(user.id);
    };


    const handleLogout = () => {
        removeToken();
        router.push('/login');
    };

    if (user === null) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
                <p className="text-gray-500">Loading...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
            <HistoryDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
            <nav className="bg-indigo-600 text-white">
                <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-9 h-9 rounded-full bg-white/10">
                            <Globe size={20} />
                        </div>
                        <div className="leading-tight">
                            <p className="text-[11px] text-indigo-100 tracking-wide uppercase">IP Geolocation</p>
                            <h1 className="text-lg font-semibold">GeoFinder</h1>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="hidden sm:inline text-sm opacity-80">
                            {user?.email ?? ''}
                        </span>
                        <button
                            onClick={handleLogout}
                            className="bg-white text-indigo-600 text-sm font-semibold px-4 py-1.5 rounded-lg hover:bg-indigo-50 transition"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </nav>

            <main className="max-w-5xl mx-auto px-6 py-8 flex flex-col gap-6">
                <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <h2 className="text-xl font-semibold text-slate-900">Search IP address</h2>
                        </div>
                        {myGeoData && (
                            <span className="hidden md:inline text-xs text-slate-500">
                                Current IP: {myGeoData.ip}
                            </span>
                        )}
                    </div>

                    <div className="flex flex-col md:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search
                                size={16}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                                type="text"
                                value={ipInput}
                                onChange={(e) => setIpInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                placeholder="Enter IP address"
                                className="w-full pl-9 pr-3 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                            />
                        </div>
                        <button
                            onClick={handleSearch}
                            disabled={loading}
                            className="inline-flex justify-center items-center px-6 py-3 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Searching...' : 'Search'}
                        </button>
                        <button
                            onClick={handleClear}
                            disabled={loading}
                            className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Clear
                        </button>
                    </div>

                    {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
                </section>

                {displayedGeo && (
                    <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-4">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <h2 className="text-lg font-semibold text-slate-800">Geo information</h2>
                            <span className="text-xs text-slate-500">{displayedGeo.ip}</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            {[
                                { label: 'IP', value: displayedGeo.ip },
                                { label: 'City', value: displayedGeo.city },
                                { label: 'Region', value: displayedGeo.region },
                                { label: 'Country', value: displayedGeo.country },
                                { label: 'Latitude', value: displayedGeo.latitude },
                                { label: 'Longitude', value: displayedGeo.longitude },
                                { label: 'Organization', value: displayedGeo.org },
                                { label: 'Timezone', value: displayedGeo.timezone },
                            ].map(({ label, value }) => (
                                <div key={label} className="bg-slate-50 rounded-xl p-4">
                                    <p className="text-xs text-slate-500 font-medium uppercase mb-1 tracking-wide">{label}</p>
                                    <p className="text-sm font-semibold text-slate-800 break-all">{value || '-'}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold text-slate-800">Search history</h2>
                        {selectedIds.length > 0 && (
                            <button
                                onClick={handleDeleteSelected}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-lg"
                            >
                                Delete selected ({selectedIds.length})
                            </button>
                        )}
                    </div>
                    {history.length === 0 ? (
                        <p className="text-slate-400 text-sm text-center py-6">No search history yet.</p>
                    ) : (
                        <div className="flex flex-col gap-2 cursor-pointer">
                            {history.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center gap-3 p-4 rounded-xl border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/40 transition"
                                    onClick={() => setSelectedItem(item)}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.includes(item.id)}
                                        onChange={() => toggleSelect(item.id)}
                                        onClick={(e) => e.stopPropagation()}
                                        className="w-4 h-4 accent-indigo-600"
                                    />
                                    <div className="flex-1">
                                        <p className="text-sm font-semibold text-slate-800">{item.ip_address}</p>
                                        <p className="text-xs text-slate-500">
                                            {item.city}, {item.region}, {item.country}
                                        </p>
                                    </div>
                                    <p className="text-xs text-slate-400">
                                        {new Date(item.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}