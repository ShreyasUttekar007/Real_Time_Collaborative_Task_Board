export default function InlineAlert(props: {
  kind?: "error" | "info";
  title?: string;
  message: string;
}) {
  const kind = props.kind ?? "error";

  const styles =
    kind === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : "border-slate-200 bg-slate-50 text-slate-800";

  return (
    <div className={`rounded-2xl border px-4 py-3 text-sm ${styles}`}>
      {props.title && <div className="font-semibold">{props.title}</div>}
      <div className={props.title ? "mt-0.5" : ""}>{props.message}</div>
    </div>
  );
}
