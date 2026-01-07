function Bar({ w = "w-full" }: { w?: string }) {
  return <div className={`h-3 ${w} rounded-full bg-slate-200`} />;
}

export function TaskCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <Bar w="w-2/3" />
          <Bar w="w-full" />
          <Bar w="w-4/5" />
        </div>
        <div className="h-6 w-16 rounded-full bg-slate-200" />
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-slate-200" />
          <div className="space-y-1">
            <div className="h-2 w-16 rounded-full bg-slate-200" />
            <div className="h-3 w-24 rounded-full bg-slate-200" />
          </div>
        </div>
        <div className="h-9 w-28 rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}

export function TableRowSkeleton() {
  return (
    <div className="grid grid-cols-12 items-center gap-2 px-5 py-3">
      <div className="col-span-2 h-3 w-10 rounded-full bg-slate-200" />
      <div className="col-span-5 h-3 w-40 rounded-full bg-slate-200" />
      <div className="col-span-2 h-6 w-20 rounded-full bg-slate-200" />
      <div className="col-span-2 h-3 w-28 rounded-full bg-slate-200 justify-self-center" />
      <div className="col-span-1 flex justify-end gap-2">
        <div className="h-8 w-14 rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}
