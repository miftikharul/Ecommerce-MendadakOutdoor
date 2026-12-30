'use client';

interface QuantityStepperProps {
  value: number;
  max?: number;
  label: string;
  onChange: (value: number) => void;
}

const buttonClass =
  'h-full w-11 cursor-pointer text-xl disabled:cursor-not-allowed disabled:text-[#a9b2ab]';

export default function QuantityStepper({ value, max = Infinity, label, onChange }: QuantityStepperProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex h-11 w-fit items-center rounded-[5px] border-[1.5px] border-line bg-white"
    >
      <button type="button" aria-label="Kurangi" disabled={value <= 1} onClick={() => onChange(value - 1)} className={buttonClass}>
        −
      </button>
      <output className="min-w-7 pt-0.5 text-center font-bold tabular-nums">{value}</output>
      <button type="button" aria-label="Tambah" disabled={value >= max} onClick={() => onChange(value + 1)} className={buttonClass}>
        +
      </button>
    </div>
  );
}
