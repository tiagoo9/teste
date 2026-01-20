"use client";

interface PrioritySliderProps {
    label: string;
    value: number;
    onChange: (val: number) => void;
    min?: number;
    max?: number;
}

export default function PrioritySlider({ label, value, onChange, min = 1, max = 9 }: PrioritySliderProps) {
    return (
        <div className="flex flex-col space-y-2 mb-4">
            <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-slate-300">{label}</span>
                <span className="text-primary font-bold">{value}</span>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                value={value}
                onChange={(e) => onChange(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-primary"
            />
        </div>
    );
}
