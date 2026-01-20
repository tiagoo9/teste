"use client";

import { useState, useEffect } from "react";
import PrioritySlider from "@/components/PrioritySlider";
import CarCard from "@/components/CarCard";

type FilterValue = string | string[];
interface FilterState {
  [key: string]: FilterValue;
}
interface RigidState {
  [key: string]: boolean;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const NORMAL_CRITERIA = [
  { key: "price", label: "Preço" },
  { key: "age", label: "Novidade" },
  { key: "efficiency", label: "Eficiência" },
  { key: "hp", label: "Potência" },
];

const CORP_CRITERIA = [
  { key: "msrp", label: "Preço" },
  { key: "hwy", label: "Eficiência Auto" },
  { key: "city", label: "Eficiência Cidade" },
  { key: "age", label: "Novidade" },
  { key: "hp", label: "Potência" },
];

export default function Dashboard() {
  const [profile, setProfile] = useState("User Normal");
  const [priorities, setPriorities] = useState([5, 5, 5, 5]); // Matches NORMAL_CRITERIA length initially
  const [pricePref, setPricePref] = useState("Melhor negócio");
  const [filters, setFilters] = useState<FilterState>({
    make: "Todos",
    style: "Todos",
    size: "Todos",
    transmission: "Todos",
    doors: "Todos",
    electric: "Todos",
    luxury: "Todos",
    drive: "Todos"
  });
  const [rigidFilters, setRigidFilters] = useState<RigidState>({
    make: true,
    style: true,
    size: true,
    transmission: true,
    doors: true,
    electric: true,
    luxury: true,
    drive: true
  });
  const [results, setResults] = useState([]);
  const [options, setOptions] = useState({
    makes: [],
    styles: [],
    sizes: [],
    transmissions: [],
    doors: [],
    wheels: []
  });
  const [loading, setLoading] = useState(false);
  const [marketplaceInfo, setMarketplaceInfo] = useState({
    odometer: 100000,
    condition: "good",
    title_status: "clean",
    paint_color: "silver"
  });
  const [impacts, setImpacts] = useState<string[]>([]);

  useEffect(() => {
    if (profile === "User Normal") {
      setImpacts(["-", "-", "+", "-"]);
    } else {
      setImpacts(["-", "+", "+", "-", "-"]);
    }
  }, [profile]);

  useEffect(() => {
    fetch(`${API_BASE}/filter-options`)
      .then(res => res.json())
      .then(data => setOptions(data))
      .catch(err => console.error("Error fetching options:", err));
  }, []);

  const handleProfileChange = (p: string) => {
    setProfile(p);
    // Reset priorities to the correct length
    if (p === "User Normal") {
      setPriorities([5, 5, 5, 5]);
    } else {
      setPriorities([5, 5, 5, 5, 5]);
    }
  };

  const handleRecommend = async () => {
    setLoading(true);
    try {
      // Separate hard filters and soft preferences
      const hardFilters: any = {};
      const softPreferences: any = {};

      Object.keys(filters).forEach(key => {
        if (filters[key] !== "Todos") {
          if (rigidFilters[key]) {
            hardFilters[key] = filters[key];
          } else {
            softPreferences[key] = filters[key];
          }
        }
      });

      const resp = await fetch(`${API_BASE}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          priorities,
          price_pref: pricePref,
          filters: hardFilters,
          soft_preferences: softPreferences,
          marketplace_info: marketplaceInfo,
          custom_impacts: impacts
        })
      });
      const data = await resp.json();
      setResults(data.results || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updatePriority = (idx: number, val: number) => {
    const newP = [...priorities];
    newP[idx] = val;
    setPriorities(newP);
  };

  const toggleRigid = (key: string) => {
    setRigidFilters((prev: RigidState) => ({ ...prev, [key]: !prev[key] }));
    // If turning off rigid, we might want to keep the value or clear it
    // But for now, we leave it as is.
  };

  const handleFilterClick = (key: string, val: string) => {
    if (rigidFilters[key]) {
      // Rigid: Single select behavior
      setFilters((prev: FilterState) => ({ ...prev, [key]: val }));
    } else {
      // Soft: Multi-select behavior
      setFilters((prev: FilterState) => {
        const current = prev[key];
        if (val === "Todos") return { ...prev, [key]: "Todos" };
        if (current === "Todos") return { ...prev, [key]: [val] };

        const arr = Array.isArray(current) ? [...current] : [current];
        if (arr.includes(val)) {
          const filtered = arr.filter(v => v !== val);
          return { ...prev, [key]: filtered.length > 0 ? filtered : "Todos" };
        } else {
          return { ...prev, [key]: [...arr, val] };
        }
      });
    }
  };

  const toggleImpact = (idx: number) => {
    const newImp = [...impacts];
    newImp[idx] = newImp[idx] === "+" ? "-" : "+";
    setImpacts(newImp);
  };

  const getDynamicLabel = (key: string, impact: string) => {
    switch (key) {
      case "price":
      case "msrp":
        return impact === "-" ? "Preço Baixo" : "Preço Premium";
      case "age":
        return impact === "-" ? "Mais Novos" : "Mais Antigos";
      case "efficiency":
      case "hwy":
        return impact === "+" ? "Mais Económicos (Autoestrada)" : "Performance (Autoestrada)";
      case "city":
        return impact === "+" ? "Mais Económicos (Cidade)" : "Performance (Cidade)";
      case "hp":
        return impact === "+" ? "Mais Potentes" : "Citadinos (Poupados)";
      default:
        return "Critério";
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="text-center mb-16">
        <h1 className="text-5xl font-black mb-4 tracking-tight">
          NINEGEARS <span className="text-primary">AI</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto">
          Inteligência Artificial para recomendação personalizada de veículos e previsão inteligente de preços.
        </p>
      </div>

      <div className="space-y-10">
        {/* Filters Top Section */}
        {/* Step 1: Configuração Geral */}
        <div className="glass-panel p-6">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">Configuração Geral</h2>
          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="flex bg-slate-800/50 p-1 rounded-xl w-full md:w-auto min-w-[300px]">
              <button
                onClick={() => handleProfileChange("User Normal")}
                className={`flex-1 py-2 px-6 rounded-lg text-sm font-medium transition-all ${profile === "User Normal" ? "bg-primary text-white shadow-lg" : "text-slate-400 hover:text-white"}`}
              >
                Pessoal
              </button>
              <button
                onClick={() => handleProfileChange("Empresa/Frota")}
                className={`flex-1 py-2 px-6 rounded-lg text-sm font-medium transition-all ${profile === "Empresa/Frota" ? "bg-primary text-white shadow-lg" : "text-slate-400 hover:text-white"}`}
              >
                Frota
              </button>
            </div>

            {profile === "User Normal" && (
              <div className="space-y-3">
                <label className="text-xs text-slate-500 uppercase font-bold">Viés de Preço Inicial</label>
                <div className="flex gap-6">
                  {["Melhor negócio", "Topo de gama"].map(pref => (
                    <label key={pref} className="flex items-center gap-2 cursor-pointer group">
                      <input
                        type="radio"
                        className="accent-primary"
                        checked={pricePref === pref}
                        onChange={() => setPricePref(pref)}
                      />
                      <span className="text-sm group-hover:text-primary transition-colors">{pref}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>


        {/* Technical Filters - Expansive Area (Circled in Red) */}
        <div className="glass-panel p-8">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-6 border-b border-white/5 pb-4">Filtros Inteligentes</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="space-y-6">
              {/* Brand Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Marca</label>
                  <button
                    onClick={() => toggleRigid('make')}
                    className={`p-1.5 rounded transition-colors ${rigidFilters['make'] ? 'text-rose-500 bg-rose-500/10' : 'text-emerald-500 bg-emerald-500/10'}`}
                    title={rigidFilters['make'] ? "Filtro Rígido (Exclui outros)" : "Preferência Suave (Apenas pontua)"}
                  >
                    {rigidFilters['make'] ? (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17a2 2 0 0 0 2-2 2 2 0 0 0-2-2 2 2 0 0 0-2 2 2 2 0 0 0 2 2m6-9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1V6a5 5 0 0 1 5-5 5 5 0 0 1 5 5v2h1m-6-5a3 3 0 0 0-3 3v2h6V6a3 3 0 0 0-3-3z" /></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 13a2 2 0 0 0-2 2 2 2 0 0 0 2 2 2 2 0 0 0 2-2 2 2 0 0 0-2-2m6-5V6a6 6 0 0 0-6-6 6 6 0 0 0-6 6v2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-1m-6-6a4 4 0 0 1 4 4v2H8V6a4 4 0 0 1 4-4z" /></svg>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                  <button
                    onClick={() => handleFilterClick('make', 'Todos')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filters['make'] === 'Todos' ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white'}`}
                  >
                    TODAS
                  </button>
                  {options.makes.map((m: string) => {
                    const isSelected = Array.isArray(filters['make']) && filters['make'].includes(m);
                    const rank = isSelected ? (filters['make'] as string[]).indexOf(m) + 1 : null;

                    return (
                      <button
                        key={m}
                        onClick={() => handleFilterClick('make', m)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${Array.isArray(filters['make']) ? (isSelected ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/10' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white') :
                          (filters['make'] === m ? 'bg-rose-500 border-rose-500 text-white shadow-lg' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white')
                          }`}
                      >
                        {rank && <span className="bg-white/20 w-4 h-4 rounded-full flex items-center justify-center text-[10px]">{rank}</span>}
                        {m.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Style Selector */}
              <div className="space-y-3 pt-4 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Estilo</label>
                  <button
                    onClick={() => toggleRigid('style')}
                    className={`p-1.5 rounded transition-colors ${rigidFilters['style'] ? 'text-rose-500 bg-rose-500/10' : 'text-emerald-500 bg-emerald-500/10'}`}
                  >
                    {rigidFilters['style'] ? (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17a2 2 0 0 0 2-2 2 2 0 0 0-2-2 2 2 0 0 0-2 2 2 2 0 0 0 2 2m6-9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1V6a5 5 0 0 1 5-5 5 5 0 0 1 5 5v2h1m-6-5a3 3 0 0 0-3 3v2h6V6a3 3 0 0 0-3-3z" /></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 13a2 2 0 0 0-2 2 2 2 0 0 0 2 2 2 2 0 0 0 2-2 2 2 0 0 0-2-2m6-5V6a6 6 0 0 0-6-6 6 6 0 0 0-6 6v2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-1m-6-6a4 4 0 0 1 4 4v2H8V6a4 4 0 0 1 4-4z" /></svg>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                  <button
                    onClick={() => handleFilterClick('style', 'Todos')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filters['style'] === 'Todos' ? 'bg-primary border-primary text-white shadow-lg' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white'}`}
                  >
                    TODOS
                  </button>
                  {options.styles?.map((s: string) => {
                    const isSelected = Array.isArray(filters['style']) && filters['style'].includes(s);
                    const rank = isSelected ? (filters['style'] as string[]).indexOf(s) + 1 : null;

                    return (
                      <button
                        key={s}
                        onClick={() => handleFilterClick('style', s)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${Array.isArray(filters['style']) ? (isSelected ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/10' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white') :
                          (filters['style'] === s ? 'bg-rose-500 border-rose-500 text-white shadow-lg' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white')
                          }`}
                      >
                        {rank && <span className="bg-white/20 w-4 h-4 rounded-full flex items-center justify-center text-[10px]">{rank}</span>}
                        {s.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {/* Drive Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Tração (Wheels)</label>
                  <button
                    onClick={() => toggleRigid('drive')}
                    className={`p-1.5 rounded transition-colors ${rigidFilters['drive'] ? 'text-rose-500 bg-rose-500/10' : 'text-emerald-500 bg-emerald-500/10'}`}
                  >
                    {rigidFilters['drive'] ? (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17a2 2 0 0 0 2-2 2 2 0 0 0-2-2 2 2 0 0 0-2 2 2 2 0 0 0 2 2m6-9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1V6a5 5 0 0 1 5-5 5 5 0 0 1 5 5v2h1m-6-5a3 3 0 0 0-3 3v2h6V6a3 3 0 0 0-3-3z" /></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 13a2 2 0 0 0-2 2 2 2 0 0 0 2 2 2 2 0 0 0 2-2 2 2 0 0 0-2-2m6-5V6a6 6 0 0 0-6-6 6 6 0 0 0-6 6v2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-1m-6-6a4 4 0 0 1 4 4v2H8V6a4 4 0 0 1 4-4z" /></svg>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleFilterClick('drive', 'Todos')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filters['drive'] === 'Todos' ? 'bg-primary border-primary text-white shadow-lg' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white'}`}
                  >
                    TODOS
                  </button>
                  {options.wheels?.map((w: string) => {
                    const isSelected = Array.isArray(filters['drive']) && filters['drive'].includes(w);
                    const rank = isSelected ? (filters['drive'] as string[]).indexOf(w) + 1 : null;

                    return (
                      <button
                        key={w}
                        onClick={() => handleFilterClick('drive', w)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${Array.isArray(filters['drive']) ? (isSelected ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/10' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white') :
                          (filters['drive'] === w ? 'bg-rose-500 border-rose-500 text-white shadow-lg' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white')
                          }`}
                      >
                        {rank && <span className="bg-white/20 w-4 h-4 rounded-full flex items-center justify-center text-[10px]">{rank}</span>}
                        {w.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Transmission Selector */}
              <div className="space-y-3 pt-4 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Transmissão</label>
                  <button
                    onClick={() => toggleRigid('transmission')}
                    className={`p-1.5 rounded transition-colors ${rigidFilters['transmission'] ? 'text-rose-500 bg-rose-500/10' : 'text-emerald-500 bg-emerald-500/10'}`}
                  >
                    {rigidFilters['transmission'] ? (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17a2 2 0 0 0 2-2 2 2 0 0 0-2-2 2 2 0 0 0-2 2 2 2 0 0 0 2 2m6-9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h1V6a5 5 0 0 1 5-5 5 5 0 0 1 5 5v2h1m-6-5a3 3 0 0 0-3 3v2h6V6a3 3 0 0 0-3-3z" /></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 13a2 2 0 0 0-2 2 2 2 0 0 0 2 2 2 2 0 0 0 2-2 2 2 0 0 0-2-2m6-5V6a6 6 0 0 0-6-6 6 6 0 0 0-6 6v2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-1m-6-6a4 4 0 0 1 4 4v2H8V6a4 4 0 0 1 4-4z" /></svg>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 overflow-y-auto pr-2 custom-scrollbar">
                  <button
                    onClick={() => handleFilterClick('transmission', 'Todos')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filters['transmission'] === 'Todos' ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white'}`}
                  >
                    TODAS
                  </button>
                  {options.transmissions?.map((t: string) => {
                    const isSelected = Array.isArray(filters['transmission']) && filters['transmission'].includes(t);
                    const rank = isSelected ? (filters['transmission'] as string[]).indexOf(t) + 1 : null;

                    return (
                      <button
                        key={t}
                        onClick={() => handleFilterClick('transmission', t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${Array.isArray(filters['transmission']) ? (isSelected ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/10' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white') :
                          (filters['transmission'] === t ? 'bg-rose-500 border-rose-500 text-white shadow-lg' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:text-white')
                          }`}
                      >
                        {rank && <span className="bg-white/20 w-4 h-4 rounded-full flex items-center justify-center text-[10px]">{rank}</span>}
                        {t.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Compact select controls row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10 pt-8 border-t border-white/5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Portas</label>
                <button onClick={() => toggleRigid('doors')} className={`${rigidFilters['doors'] ? 'text-rose-500 bg-rose-500/10' : 'text-emerald-500 bg-emerald-500/10'} p-1 rounded`}>
                  {rigidFilters['doors'] ? <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6z" /></svg> : <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM8.9 6c0-1.71 1.39-3.1 3.1-3.1s3.1 1.39 3.1 3.1v2H8.9V6z" /></svg>}
                </button>
              </div>
              <select
                className="input-field w-full py-2.5 px-4"
                value={filters.doors || 'Todos'}
                onChange={(e) => setFilters({ ...filters, doors: e.target.value })}
              >
                <option value="Todos">Todos</option>
                {options.doors?.map((d: string) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Elétrico</label>
                <button onClick={() => toggleRigid('electric')} className={`${rigidFilters['electric'] ? 'text-rose-500 bg-rose-500/10' : 'text-emerald-500 bg-emerald-500/10'} p-1 rounded`}>
                  {rigidFilters['electric'] ? <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6z" /></svg> : <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM8.9 6c0-1.71 1.39-3.1 3.1-3.1s3.1 1.39 3.1 3.1v2H8.9V6z" /></svg>}
                </button>
              </div>
              <select
                className="input-field w-full py-2.5 px-4"
                value={filters.electric || 'Todos'}
                onChange={(e) => setFilters({ ...filters, electric: e.target.value })}
              >
                <option value="Todos">Indiferente</option>
                <option value="Sim">Sim</option>
                <option value="Não">Não</option>
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Tamanho</label>
                <button onClick={() => toggleRigid('size')} className={`${rigidFilters['size'] ? 'text-rose-500 bg-rose-500/10' : 'text-emerald-500 bg-emerald-500/10'} p-1 rounded`}>
                  {rigidFilters['size'] ? <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6z" /></svg> : <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM8.9 6c0-1.71 1.39-3.1 3.1-3.1s3.1 1.39 3.1 3.1v2H8.9V6z" /></svg>}
                </button>
              </div>
              <select
                className="input-field w-full py-2.5 px-4"
                value={filters.size || 'Todos'}
                onChange={(e) => setFilters({ ...filters, size: e.target.value })}
              >
                <option value="Todos">Todos</option>
                {options.sizes?.map((s: string) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Step 3: Prioridades e Direção */}
        <div className="glass-panel p-8">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-6">Prioridades e Direção</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
            {(profile === "User Normal" ? NORMAL_CRITERIA : CORP_CRITERIA).map((c, idx) => (
              <div key={c.key} className="relative group">
                <PrioritySlider
                  label={getDynamicLabel(c.key, impacts[idx])}
                  value={priorities[idx]}
                  onChange={(v) => updatePriority(idx, v)}
                />
                <div className="flex items-center justify-between mt-[-8px] mb-2 px-1">
                  <span className="text-[10px] text-slate-500 uppercase font-black tracking-tighter">Objetivo:</span>
                  <button
                    onClick={() => toggleImpact(idx)}
                    className={`text-[10px] px-3 py-1 rounded-full font-bold transition-all border ${impacts[idx] === "+"
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20 shadow-lg shadow-emerald-500/5"
                      : "bg-rose-500/10 text-rose-500 border-rose-500/20 hover:bg-rose-500/20 shadow-lg shadow-rose-500/5"
                      }`}
                  >
                    {impacts[idx] === "+" ? "MAXIMIZAR" : "MINIMIZAR"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Step 4: Informação de Mercado */}
        <div className="glass-panel p-8">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-6">Informação de Mercado</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-400">Kilometragem</label>
              <input
                type="number"
                className="input-field w-full py-2.5 px-4"
                value={marketplaceInfo.odometer || ""}
                onChange={(e) => setMarketplaceInfo({ ...marketplaceInfo, odometer: parseInt(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-400">Estado</label>
              <select
                className="input-field w-full py-2.5 px-4"
                value={marketplaceInfo.condition || 'excellent'}
                onChange={(e) => setMarketplaceInfo({ ...marketplaceInfo, condition: e.target.value })}
              >
                <option value="new">Novo</option>
                <option value="excellent">Excelente</option>
                <option value="good">Bom</option>
                <option value="salvage">Recuperado</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-400">Título</label>
              <select
                className="input-field w-full py-2.5 px-4"
                value={marketplaceInfo.title_status || 'clean'}
                onChange={(e) => setMarketplaceInfo({ ...marketplaceInfo, title_status: e.target.value })}
              >
                <option value="clean">Limpo</option>
                <option value="rebuilt">Reconstruido</option>
                <option value="salvage">Recuperado</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-400">Cor</label>
              <select
                className="input-field w-full py-2.5 px-4"
                value={marketplaceInfo.paint_color || 'silver'}
                onChange={(e) => setMarketplaceInfo({ ...marketplaceInfo, paint_color: e.target.value })}
              >
                {['white', 'blue', 'red', 'black', 'silver', 'grey', 'brown', 'yellow', 'green'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* CTA Analyze Button - Prominent & Centered */}
        <div className="flex items-center justify-center pt-4">
          <button
            onClick={handleRecommend}
            disabled={loading}
            className="w-full max-w-2xl py-6 glow-button rounded-2xl font-black text-2xl disabled:opacity-50 shadow-2xl shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300"
          >
            {loading ? (
              <div className="flex items-center justify-center gap-3">
                <div className="w-6 h-6 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                <span>Processando...</span>
              </div>
            ) : "Analisar Melhores Opções"}
          </button>
        </div>

        {/* Results Area - Bottom Full Width */}
        <div className="mt-20">
          {results.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {results.map((car, i) => (
                <CarCard key={i} car={car} />
              ))}
            </div>
          ) : (
            <div className="glass-panel py-20 flex flex-col items-center justify-center text-center border-dashed border-2 border-white/5 rounded-3xl">
              <div className="w-20 h-20 bg-slate-800/50 rounded-full flex items-center justify-center mb-6">
                <svg className="w-10 h-10 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-slate-400 mb-2">Pronto para começar?</h3>
              <p className="text-slate-500 max-w-sm mx-auto">Configure os campos acima para que a nossa IA encontre as melhores ofertas de mercado para si.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
