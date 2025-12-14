export default function FormCard({ children }) {
  return (
    <div
      className="
        rounded-2xl border border-slate-200 bg-white p-6
        dark:border-white/10 dark:bg-white/5 dark:backdrop-blur
      "
    >
      {children}
    </div>
  );
}
