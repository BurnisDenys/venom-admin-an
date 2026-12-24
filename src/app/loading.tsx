export default function Loading() {
  return (
    <div
      className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-transparent"
      role="status"
      aria-label="Завантаження сторінки"
    >
      <div className="h-full w-1/3 animate-[nav-progress_0.9s_ease-in-out_infinite] rounded-full bg-brand" />
    </div>
  );
}
