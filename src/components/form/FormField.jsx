export default function FormField({ label, children }) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="text-sm text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      {children}
    </div>
  );
}
