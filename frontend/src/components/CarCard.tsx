"use client";

interface Car {
    manufacturer: string;
    model: string;
    Year: number;
    MSRP: number;
    score: number;
    "Engine HP": number;
    "Highway_MPG_Rating": number;
    Is_Electric?: number;
    predicted_price?: number;
    transmission: string;
    fuel: string;
    drive: string;
    type: string;
    "Number of Doors"?: number;
    "Vehicle Size"?: string;
    Is_Luxury?: number;
}

export default function CarCard({ car }: { car: Car }) {
    const currentPrice = car.predicted_price || car.MSRP;

    return (
        <div className="glass-panel p-6 hover:border-primary/50 transition-all duration-300 group">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-xl font-bold group-hover:text-primary transition-colors capitalize">
                        {car.manufacturer} {car.model}
                    </h3>
                    <p className="text-sm text-slate-400">{car.Year} • {car["Engine HP"]} HP</p>
                </div>
                <div className="bg-primary/20 text-primary px-3 py-1 rounded-full text-xs font-bold ring-1 ring-primary/30">
                    Score: {(car.score * 100).toFixed(1)}%
                </div>
            </div>

            <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                    <span className="text-slate-500">MSRP Original</span>
                    <span className="font-medium">${car.MSRP.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Efiência Autoestrada</span>
                    <span className="font-medium">{car["Highway_MPG_Rating"]} MPG</span>
                </div>

                {/* Additional Details Grid */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="bg-slate-800/50 rounded-lg p-2 flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Transmissão</span>
                        <span className="text-xs font-semibold text-slate-300 truncate capitalize">{car.transmission}</span>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-2 flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Combustível</span>
                        <span className="text-xs font-semibold text-slate-300 truncate capitalize">{car.fuel}</span>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-2 flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Tração</span>
                        <span className="text-xs font-semibold text-slate-300 truncate uppercase">{car.drive}</span>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-2 flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Estilo</span>
                        <span className="text-xs font-semibold text-slate-300 truncate capitalize">{car.type}</span>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-2 flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Portas</span>
                        <span className="text-xs font-semibold text-slate-300 truncate">{car["Number of Doors"]} Portas</span>
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-2 flex flex-col">
                        <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Tamanho</span>
                        <span className="text-xs font-semibold text-slate-300 truncate capitalize">{car["Vehicle Size"]}</span>
                    </div>
                    {car.Is_Luxury === 1 && (
                        <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-2 flex flex-col">
                            <span className="text-[10px] text-amber-500 uppercase font-bold tracking-tighter">Segmento</span>
                            <span className="text-xs font-semibold text-amber-200 truncate uppercase">Luxo</span>
                        </div>
                    )}
                </div>

                {car.Is_Electric === 1 && (
                    <div className="flex items-center gap-2 text-xs text-secondary font-medium uppercase tracking-wider pt-1">
                        <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
                        100% Elétrico
                    </div>
                )}
            </div>

            <div className="pt-4 border-t border-white/5">
                <div className="flex justify-between items-end">
                    <div>
                        <p className="text-xs text-slate-500 mb-1 uppercase tracking-widest font-semibold">
                            {car.predicted_price ? "Preço de Mercado (IA)" : "Preço Estimado (MSRP)"}
                        </p>
                        <p className="text-3xl font-black text-accent">
                            ${currentPrice.toLocaleString()}
                        </p>
                    </div>
                    {car.predicted_price && car.predicted_price !== car.MSRP && (
                        <div className={`text-xs font-bold px-2 py-1 rounded ${car.predicted_price < car.MSRP ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                            {car.predicted_price < car.MSRP ?
                                `-${(((car.MSRP - car.predicted_price) / car.MSRP) * 100).toFixed(0)}%` :
                                `+${(((car.predicted_price - car.MSRP) / car.MSRP) * 100).toFixed(0)}%`
                            } vs MSRP
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
