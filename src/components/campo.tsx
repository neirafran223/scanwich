type CampoProps = {
  etiqueta: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  defaultValue?: string | number;
  min?: number;
};

export function Campo({
  etiqueta,
  name,
  type = "text",
  placeholder,
  required = true,
  autoComplete,
  defaultValue,
  min,
}: CampoProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-700">
        {etiqueta}
      </span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        min={min}
        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
      />
    </label>
  );
}
