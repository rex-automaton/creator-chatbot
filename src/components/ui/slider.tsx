"use client";

interface SliderProps {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  formatLabel?: (value: number) => string;
}

export function Slider({
  min,
  max,
  step,
  value,
  onChange,
  formatLabel,
}: SliderProps) {
  return (
    <div className="space-y-2">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-indigo-600"
      />
      <div className="flex justify-between text-sm text-gray-400">
        <span>{formatLabel ? formatLabel(min) : min}</span>
        <span className="text-xl font-bold text-white">
          {formatLabel ? formatLabel(value) : value}
        </span>
        <span>{formatLabel ? formatLabel(max) : max}</span>
      </div>
    </div>
  );
}
