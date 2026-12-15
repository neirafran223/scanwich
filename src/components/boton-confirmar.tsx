"use client";

type Props = {
  mensaje: string;
  className?: string;
  children: React.ReactNode;
};

export function BotonConfirmar({ mensaje, className, children }: Props) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(mensaje)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
