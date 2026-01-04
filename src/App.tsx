import './App.css'
import { Activity, Zap, AlertCircle, Menu, X, CheckCircle2, Timer, Download, Search, RefreshCw } from 'lucide-react';
import Papa from 'papaparse';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';

// Data MOCK_DB tetap kita simpan sebagai fallback/cadangan sebelum CSV terhubung sepenuhnya
const MOCK_DB = {
  range6h: {
    chart: [
      { time: '1:15 AM', accuracy: 99.1, latency: 154, error_rate: 1.0 },
      { time: '8:00 AM', accuracy: 95.4, latency: 117.4, error_rate: 0.7 },
      { time: '3:53 AM', accuracy: 74.2, latency: 169.8, error_rate: 0.9 },
      { time: '2:26 PM', accuracy: 78.5, latency: 120.1, error_rate: 0.8 },
      { time: '9:12 AM', accuracy: 86.2, latency: 187.7, error_rate: 0.6 },
      { time: '7:36 PM', accuracy: 89.1, latency: 144.1, error_rate: 0.9 },
    ],
    stats: [
      { label: "Overall Accuracy", value: "87.0%", desc: "Sampel 6 jam", color: "text-blue-400", icon: Activity },
      { label: "Avg Response Time", value: "148ms", desc: "Sesuai standar", color: "text-emerald-400", icon: Zap },
      { label: "Model Error Rate", value: "0.8%", desc: "Stabil", color: "text-rose-400", icon: AlertCircle },
    ]
  }
};

function App() {
  const [timeRange, setTimeRange] = useState('6h');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // State untuk Mobile Menu
  const [allData, setAllData] = useState<any[]>([]); // Menyimpan seluruh isi CSV
  const [currentData, setCurrentData] = useState<any[]>(MOCK_DB.range6h.chart);
  const [currentStats, setCurrentStats] = useState<any[]>(MOCK_DB.range6h.stats);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [notification, setNotification] = useState<{message: string, type: string} | null>(null);
  const [searchMode, setSearchMode] = useState<'substring' | 'starts' | 'exact'>('substring');
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  // --- LOGIKA PEMBACAAN CSV ---
  useEffect(() => {
    const loadCSV = async () => {
      setIsLoading(true);
      try {
        // Ambil isi file CSV dari folder public
        const response = await fetch('/Data_Test.csv');
        const csv = await response.text();

        Papa.parse(csv, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          complete: (results: any) => {
            const rows = results.data as any[];
            setAllData(rows);
            processDisplayData(rows, '6h'); // Default awal 6h
            setIsLoading(false);
          },
        });
      } catch (error) {
        console.error("Gagal membaca CSV:", error);
        setIsLoading(false);
      }
    };

    loadCSV();
  }, []);

  // --- LOGIKA FILTER & PERHITUNGAN STATISTIK ---
  const processDisplayData = (data: any[], range: string) => {
    let filtered: any[] = [];
    
    // Ambil data dari urutan paling baru (bawah)
    if (range === '6h') filtered = data.slice(-6);
    else if (range === '24h') filtered = data.slice(-24);
    else filtered = data; // 'All' menampilkan semua 100 data

    setCurrentData(filtered);

    const count = filtered.length;
    if (count === 0) {
      setCurrentStats([
        { label: "Overall Accuracy", value: "--", desc: `Rata-rata ${range}`, color: "text-blue-400", icon: Activity },
        { label: "Avg Response Time", value: "--", desc: "Performa real-time", color: "text-emerald-400", icon: Zap },
        { label: "Model Error Rate", value: "--", desc: "Status sistem", color: "text-rose-400", icon: AlertCircle },
      ]);
      return;
    }

    const sum = (key: string) => filtered.reduce((acc, curr) => acc + (Number(curr[key]) || 0), 0);
    const avgAcc = (sum('accuracy') / count).toFixed(1);
    const avgLat = Math.round(sum('latency') / count).toString();
    const avgErr = (sum('error_rate') / count).toFixed(1);

    setCurrentStats([
      { label: "Overall Accuracy", value: `${avgAcc}%`, desc: `Rata-rata ${range}`, color: "text-blue-400", icon: Activity },
      { label: "Avg Response Time", value: `${avgLat}ms`, desc: "Performa real-time", color: "text-emerald-400", icon: Zap },
      { label: "Model Error Rate", value: `${avgErr}%`, desc: "Status sistem", color: "text-rose-400", icon: AlertCircle },
    ]);
  };

  // Trigger saat user ganti tombol waktu
  useEffect(() => {
    if (allData.length > 0) {
      processDisplayData(allData, timeRange);
    }
  }, [timeRange, allData]);

  useEffect(() => {
    // Set waktu update terakhir
    const now = new Date();
    setLastUpdated(now.toLocaleTimeString());
  }, [allData]);

  // 3. Jalankan Interval (Looping setiap 10 detik)
  useEffect(() => {
    const interval = setInterval(() => {
      simulateIncomingData();
    }, 10000); // 10000ms = 10 detik

    return () => clearInterval(interval);
  }, []); // Dependency kosong lebih stabil untuk setInterval

  // Fungsi untuk download data yang sedang tampil
  const downloadCSV = () => {
    const csv = Papa.unparse(currentData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `AI_Pulse_Report_${timeRange}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Fungsi refresh manual
  const handleRefresh = () => {
    window.location.reload();
  };

  // Fungsi toggle sidebar untuk mobile
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  // Fungsi untuk menentukan badge status
  const getStatusBadge = (accuracy: number) => {
    if (accuracy >= 90) return { label: 'SUCCESS', class: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', icon: <CheckCircle2 size={12}/> };
    if (accuracy >= 80) return { label: 'WARNING', class: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: <AlertCircle size={12}/> };
    return { label: 'CRITICAL', class: 'bg-rose-500/10 text-rose-400 border-rose-500/20', icon: <AlertCircle size={12}/> };
  };

  // 2. Fungsi Simulasi Data Baru (bungkus dengan useCallback agar stabil)
  const simulateIncomingData = useCallback(() => {
    setAllData(prev => {
      if (prev.length === 0) return prev;

      const lastEntry = prev[prev.length - 1];
      const now = new Date();
      const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const newEntry = {
        time: timeString,
        // Gunakan Number() dan toFixed() untuk memastikan angka bersih sebelum masuk state
        accuracy: Number(Math.min(100, Math.max(65, lastEntry.accuracy + (Math.random() * 6 - 3))).toFixed(1)),
        latency: Math.round(lastEntry.latency + (Math.random() * 10 - 5)),
        error_rate: Number(Math.max(0, lastEntry.error_rate + (Math.random() * 0.4 - 0.2)).toFixed(1))
      };

      // Trigger notifikasi jika drop
      if (newEntry.accuracy < 75) {
        setNotification({ 
          message: `Alert: Accuracy dropped to ${newEntry.accuracy.toFixed(1)}%!`, 
          type: 'critical' 
        });
        setTimeout(() => setNotification(null), 5000);
      }

      return [...prev, newEntry];
    });
  }, []);

  // Helper untuk pencocokan berdasarkan mode pencarian
  const fieldMatches = (value: any, term: string) => {
    if (!term) return false;
    const mode = searchMode;
    const valStr = String(value).toLowerCase();
    const termStr = term.toLowerCase();

    if (mode === 'substring') return valStr.includes(termStr);
    if (mode === 'starts') return valStr.startsWith(termStr);

    // exact match: prefer numeric compare when possible
    const numVal = Number(value);
    const numTerm = Number(term);
    if (!isNaN(numVal) && !isNaN(numTerm)) {
      return numVal.toFixed(1) === numTerm.toFixed(1);
    }
    return valStr === termStr;
  };

  // Menggunakan useMemo untuk menghindari komputasi ulang yang tidak perlu
  const filteredLogs = useMemo(() => {
    const base = [...currentData].reverse();
    if (!searchTerm) return base;
    return base.filter(log => fieldMatches(log.time, searchTerm) || fieldMatches(log.accuracy, searchTerm));
  }, [currentData, searchTerm, searchMode]);

  const matchCount = searchTerm ? filteredLogs.length : 0;

  const displayedLogs = useMemo(() => filteredLogs.slice(0, 10), [filteredLogs]);

  const calculateHealth = () => {
    if (currentData.length === 0) return { score: '-', color: 'text-slate-500' };
    const last = currentData[currentData.length - 1];
    
    if (last.accuracy >= 95 && last.latency < 150) return { score: 'EXCELLENT', color: 'text-emerald-400' };
    if (last.accuracy >= 85) return { score: 'GOOD', color: 'text-blue-400' };
    return { score: 'NEEDS ATTENTION', color: 'text-rose-400' };
  };

  const getPredictedData = () => {
    if (currentData.length < 5) return currentData;

    // Mengambil 5 data terakhir untuk menghitung tren
    const lastFive = currentData.slice(-5);
    const lastEntry = lastFive[lastFive.length - 1];
    
    // Menghitung selisih rata-rata (slope)
    const slope = (lastEntry.accuracy - lastFive[0].accuracy) / 5;
    
    // Membuat 2 titik prediksi ke depan
    const prediction = [
      { ...lastEntry, isPrediction: true },
      { 
        time: "Next", 
        accuracy: Math.min(100, Math.max(0, lastEntry.accuracy + slope)),
        isPrediction: true 
      }
    ];

    return [...currentData, ...prediction.slice(1)];
  };

  // Custom dot renderer to highlight selected point on the actual line
  const renderDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (!cx || !cy) return null;
    // Skip rendering for prediction points on the solid (actual) line
    if (payload?.isPrediction) return null;

    const isSelected = selectedTime === payload.time;
    const r = isSelected ? 6 : (timeRange === '6h' ? 4 : 0);
    if (r === 0) return null; // don't render small dots when not 6h

    const fill = isSelected ? '#60a5fa' : '#3b82f6';
    const stroke = isSelected ? '#ffffff' : '#3b82f6';

    return (
      <circle cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={isSelected ? 2 : 0} style={{ cursor: 'pointer' }} onClick={() => setSelectedTime(payload.time)} />
    );
  };

  return (
    // Memastikan background menutupi seluruh layar (menghilangkan white space)
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans flex w-full overflow-x-hidden">
      
      {/* 1. SIDEBAR (RESPONSIVE) */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-slate-800 border-r border-slate-700 p-6 transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} 
        lg:translate-x-0 lg:static lg:block
      `}>
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-500 rounded-lg shadow-lg shadow-blue-500/20"></div>
            <h2 className="text-xl font-bold tracking-tight">AI Pulse 🧠</h2>
          </div>
          <button onClick={toggleSidebar} className="lg:hidden text-slate-400">
            <X size={24} />
          </button>
        </div>
        
        <nav className="space-y-2">
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg cursor-pointer border border-blue-500/20">
            <p className="text-sm font-semibold">Dashboard</p>
          </div>
          <div className="p-3 hover:bg-slate-700/50 text-slate-400 rounded-lg cursor-pointer transition-all">
            <p className="text-sm font-medium">Model Logs</p>
          </div>
        </nav>
      </aside>

      {/* OVERLAY untuk mobile saat sidebar terbuka */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
          onClick={toggleSidebar}
        />
      )}

      {/* 2. MAIN CONTENT AREA */}
      <main className="flex-1 min-w-0 bg-slate-900">
        {/* TOP NAVBAR MOBILE */}
        <header className="lg:hidden bg-slate-800 border-b border-slate-700 p-4 flex items-center justify-between sticky top-0 z-30">
          <h2 className="font-bold">AI Pulse</h2>
          <button onClick={toggleSidebar} className="p-2 bg-slate-700 rounded-lg">
            <Menu size={20} />
          </button>
        </header>

        <div className="p-4 md:p-8 max-w-[1600px] mx-auto">
          <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Accuracy Monitor</h1>
              <div className="flex items-center gap-2 mt-2">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <p className="text-slate-400 text-xs md:text-sm font-medium">
                  System Live • Last updated at {lastUpdated}
                </p>
              </div>
            </div>
            <button 
              onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-sm transition-all"
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh Data
            </button>
          </header>

          {notification && (
            <div className={`mt-4 p-3 rounded-md border ${notification.type === 'critical' ? 'bg-rose-500/10 text-rose-300 border-rose-500/20' : 'bg-blue-500/10 text-blue-300 border-blue-500/20'}`}>
              <p className="text-sm font-medium">{notification.message}</p>
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-500/5 border border-blue-500/20 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                <Zap size={18} />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium uppercase">System Health Status</p>
                <p className={`text-sm font-bold ${calculateHealth().color}`}>{calculateHealth().score}</p>
              </div>
            </div>
            <div className="hidden md:block text-right">
              <p className="text-[10px] text-slate-500 uppercase">Pro-Tip</p>
              <p className="text-xs text-slate-300 italic">"Accuracy is stable. Consider optimizing latency for faster response."</p>
            </div>
          </div>

          {/* STATS GRID - Responsive 1 col to 3 col */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {currentStats.map((data, index) => (
              <div key={index} className="bg-slate-800 border border-slate-700 p-5 rounded-xl">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">{data.label}</p>
                    <h3 className={`text-2xl md:text-3xl font-bold mt-1 ${data.color}`}>{data.value}</h3>
                  </div>
                  <div className={`p-2 rounded-lg bg-slate-900/50 ${data.color}`}>
                    <data.icon size={20} />
                  </div>
                </div>
                <p className="text-slate-500 text-[10px] mt-4">{data.desc}</p>
              </div>
            ))}
          </div>

          {/* CHART SECTION */}
          <div className="mt-8 bg-slate-800 border border-slate-700 p-4 md:p-6 rounded-xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <h2 className="text-lg md:text-xl font-bold">Accuracy Trend ({timeRange})</h2>
              <div className="flex bg-slate-900 p-1 rounded-lg self-end sm:self-auto">
                {['6h', '24h', 'All'].map((range) => (
                  <button 
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${timeRange === range ? 'bg-blue-500 text-white' : 'text-slate-500 hover:text-white'}`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="h-[300px] md:h-[400px] w-full relative">
              {isLoading ? (
                <>
                  {/* Tampilan saat loading (Menghilangkan Unused Warning) */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-800/50 rounded-xl z-10 backdrop-blur-sm">
                    <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4"></div>
                    <p className="text-slate-400 text-sm animate-pulse">Processing Telemetry...</p>
                  </div>
                </>
              ) : null}

              {/* 1. Ganti data utama dengan fungsi prediksi */}
              <ResponsiveContainer width="100%" height="100%">
  <LineChart data={getPredictedData()}> 
    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
    <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
    <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
    <Tooltip content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-slate-800 p-3 border border-slate-700 rounded-lg shadow-2xl">
                          <p className="text-blue-400 font-bold">{d.accuracy}% Accuracy</p>
                          <p className="text-[10px] text-slate-500">{d.time} | {d.latency}ms</p>
                        </div>
                      );
                    }
                    return null;
                  }} />

    {/* 2. GARIS DATA ASLI (Solid Blue) */}
    <Line 
      type="monotone" 
      dataKey="accuracy" 
      stroke="#3b82f6" 
      strokeWidth={3} 
      dot={renderDot}
      activeDot={{ r: 6 }}
      // Hanya tampilkan data yang BUKAN prediksi di garis ini
      data={getPredictedData().filter(d => !d.isPrediction || d.time === currentData[currentData.length-1]?.time)} 
    />

    {/* 3. GARIS PREDIKSI (Dashed Gray) */}
    <Line 
      type="monotone" 
      dataKey="accuracy" 
      stroke="#64748b" 
      strokeWidth={2} 
      strokeDasharray="5 5" // Membuat garis putus-putus
      dot={{ r: 3, fill: '#64748b' }}
      // Hanya tampilkan data yang ditandai sebagai prediksi
      data={getPredictedData().filter(d => d.isPrediction)}
    />
  </LineChart>
</ResponsiveContainer>
            </div>
          </div>

          {/* DYNAMIC MODEL LOGS TABLE */}
          <div className="mt-8 bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
            <div className="p-6 border-b border-slate-700 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <h2 className="text-lg font-bold">Recent Model Logs</h2>
              
              <div className="flex flex-col sm:flex-row w-full md:w-auto gap-3">
                {/* Search Bar */}
                <div className="flex items-center gap-3">
                  <div className="relative group flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={16} />
                    <input 
                      type="text"
                      placeholder="Search logs..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-10 py-2 text-sm focus:outline-none focus:border-blue-500 w-full md:w-64 transition-all"
                    />

                    {searchTerm && (
                      <button
                        onClick={() => { setSearchTerm(''); setSelectedTime(null); }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                        aria-label="Clear search"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  {searchTerm && (
                    <div className="hidden sm:inline-flex items-center px-2 py-1 rounded-md bg-slate-900/30 text-xs text-slate-400">
                      {matchCount} result{matchCount !== 1 ? 's' : ''}
                    </div>
                  )}

                  <div className="hidden sm:flex items-center gap-1">
                    <button onClick={() => setSearchMode('substring')} className={`text-xs px-2 py-1 rounded ${searchMode === 'substring' ? 'bg-blue-500 text-white' : 'text-slate-400 bg-slate-900/20'}`}>Substring</button>
                    <button onClick={() => setSearchMode('starts')} className={`text-xs px-2 py-1 rounded ${searchMode === 'starts' ? 'bg-blue-500 text-white' : 'text-slate-400 bg-slate-900/20'}`}>Starts</button>
                    <button onClick={() => setSearchMode('exact')} className={`text-xs px-2 py-1 rounded ${searchMode === 'exact' ? 'bg-blue-500 text-white' : 'text-slate-400 bg-slate-900/20'}`}>Exact</button>
                  </div>
                </div> 
                
                {/* Export Button */}
                <button 
                  onClick={downloadCSV}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-blue-600/20"
                >
                  <Download size={16} />
                  Export .CSV
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse table-fixed">
                <thead className="bg-slate-900/50 text-slate-500 text-xs uppercase tracking-wider">
                  <tr className="text-slate-500 text-xs uppercase">
                    <th className="px-6 py-4 w-1/4 font-medium">Timestamp</th>
                    <th className="px-6 py-4 w-1/4 font-medium">Accuracy</th>
                    <th className="px-6 py-4 w-1/4 font-medium">Latency</th>
                    <th className="px-6 py-4 w-1/4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {displayedLogs.map((log, i) => {
                    const status = getStatusBadge(log.accuracy);
                    // Highlight columns when they match current search
                    const isTimeMatch = !!(searchTerm && fieldMatches(log.time, searchTerm));
                    const isAccMatch = !!(searchTerm && fieldMatches(log.accuracy, searchTerm));
                    const isRowMatch = isTimeMatch || isAccMatch;

                    return (
                      <tr
                        key={i}
                        onClick={() => setSelectedTime(log.time)}
                        className={`hover:bg-slate-700/30 transition-colors ${selectedTime === log.time ? 'bg-slate-700/40' : ''} ${isRowMatch ? 'bg-blue-500/5' : ''}`}
                      >
                        <td className={`px-6 py-4 text-sm font-medium ${isTimeMatch ? 'text-blue-400 bg-blue-500/5 animate-pulse' : 'text-slate-300'}`}>
                          {log.time}
                        </td>
                        <td className={`px-6 py-4 text-sm font-semibold ${isAccMatch ? 'text-blue-400 bg-blue-500/5 animate-pulse' : ''}`}>
                          {Number(log.accuracy).toFixed(1)}%
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-400">
                          <div className="flex items-center gap-1">
                            <Timer size={14} className="text-slate-500" />
                            {log.latency}ms
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold border ${status.class}`}>
                            {status.icon}
                            {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredLogs.length === 0 && (
                <div className="p-10 text-center text-slate-500 italic text-sm">
                  No logs found matching "{searchTerm}"
                </div>
              )}
            </div>
            {currentData.length > 10 && (
              <div className="p-4 text-center bg-slate-900/20">
                <button className="text-xs text-blue-400 hover:text-blue-300 font-medium">View All Transactions</button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;