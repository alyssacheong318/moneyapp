export default function FormInput({ className = "", ...props }) {
  return (
    <input
      {...props}
      className={`
        w-full rounded-xl px-4 py-2 outline-none
        bg-white text-slate-900 border border-slate-300
        focus:ring-2 focus:ring-cyan-500
        dark:bg-black/20 dark:text-slate-100 dark:border-white/10
        ${className}
      `}
    />
  );
}
