import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import {
  useAdminTarmoqProfiles,
  useAdminTarmoqProjects,
  useUpdateTarmoqProfileStatus,
  useUpdateTarmoqProjectStatus,
  useDeleteTarmoqProfile,
  useDeleteTarmoqProject,
  type TarmoqStatus,
} from "@/hooks/useTarmoq";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Check, X, Trash2, Users, Rocket } from "lucide-react";

export default function AdminTarmoqPage() {
  const [tab, setTab] = useState<"people" | "projects">("people");
  const [status, setStatus] = useState<TarmoqStatus | "all">("pending");

  return (
    <AdminLayout title="Tarmoq — moderatsiya">
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="inline-flex h-10 items-center rounded-full border border-border bg-card p-1">
          <TabBtn active={tab === "people"} onClick={() => setTab("people")} icon={Users}>Odamlar</TabBtn>
          <TabBtn active={tab === "projects"} onClick={() => setTab("projects")} icon={Rocket}>Loyihalar</TabBtn>
        </div>
        <div className="inline-flex h-10 items-center rounded-full border border-border bg-card p-1">
          {(["pending", "approved", "rejected", "all"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={cn(
                "h-8 px-3 rounded-full text-xs font-semibold capitalize transition-colors",
                status === s ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {s === "all" ? "Hammasi" : s === "pending" ? "Kutilmoqda" : s === "approved" ? "Tasdiqlangan" : "Rad"}
            </button>
          ))}
        </div>
      </div>

      {tab === "people" ? (
        <PeopleAdmin status={status === "all" ? undefined : status} />
      ) : (
        <ProjectsAdmin status={status === "all" ? undefined : status} />
      )}
    </AdminLayout>
  );
}

function TabBtn({ active, onClick, icon: Icon, children }: any) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 h-8 px-4 rounded-full text-[13px] font-semibold transition-colors",
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {children}
    </button>
  );
}

function PeopleAdmin({ status }: { status?: TarmoqStatus }) {
  const { data, isLoading } = useAdminTarmoqProfiles(status);
  const update = useUpdateTarmoqProfileStatus();
  const del = useDeleteTarmoqProfile();
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  if (isLoading) return <div className="text-muted-foreground">Yuklanmoqda...</div>;
  if (!data?.length) return <div className="text-muted-foreground">Hech narsa yo'q</div>;

  return (
    <div className="space-y-4">
      {data.map((p) => (
        <div key={p.id} className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <div className="font-semibold">{p.display_name}</div>
              <div className="text-xs text-muted-foreground">
                @{p.telegram_username} · {p.grade || "—"} · {new Date(p.created_at).toLocaleDateString()}
              </div>
            </div>
            <StatusPill status={p.status} />
          </div>
          {p.interests.length > 0 && (
            <div className="text-xs mb-1"><b>Qiziqishlar:</b> {p.interests.join(", ")}</div>
          )}
          {p.skills.length > 0 && (
            <div className="text-xs mb-1"><b>Ko'nikmalar:</b> {p.skills.join(", ")}</div>
          )}
          {p.experience && <div className="text-xs mb-1"><b>Tajriba:</b> {p.experience}</div>}
          {p.goals && <div className="text-xs mb-3"><b>Maqsad:</b> {p.goals}</div>}

          <Textarea
            placeholder="Admin izohi (ixtiyoriy, rad etishda foydali)"
            value={notesById[p.id] ?? p.admin_notes ?? ""}
            onChange={(e) => setNotesById({ ...notesById, [p.id]: e.target.value })}
            rows={2}
            className="mb-3 text-xs"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => update.mutate({ id: p.id, status: "approved", admin_notes: notesById[p.id] })}
            >
              <Check className="h-3.5 w-3.5 mr-1" /> Tasdiqlash
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => update.mutate({ id: p.id, status: "rejected", admin_notes: notesById[p.id] })}
            >
              <X className="h-3.5 w-3.5 mr-1" /> Rad etish
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                if (confirm("O'chirishni tasdiqlaysizmi?")) del.mutate(p.id);
              }}
              className="ml-auto text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function ProjectsAdmin({ status }: { status?: TarmoqStatus }) {
  const { data, isLoading } = useAdminTarmoqProjects(status);
  const update = useUpdateTarmoqProjectStatus();
  const del = useDeleteTarmoqProject();
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  if (isLoading) return <div className="text-muted-foreground">Yuklanmoqda...</div>;
  if (!data?.length) return <div className="text-muted-foreground">Hech narsa yo'q</div>;

  return (
    <div className="space-y-4">
      {data.map((p) => (
        <div key={p.id} className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <div className="font-semibold flex items-center gap-2">
                <span>{p.cover_emoji}</span> {p.title}
              </div>
              <div className="text-xs text-muted-foreground">
                @{p.contact_telegram} · {p.category || "—"} · {new Date(p.created_at).toLocaleDateString()}
              </div>
            </div>
            <StatusPill status={p.status} />
          </div>
          <div className="text-xs mb-2 whitespace-pre-wrap">{p.description}</div>
          {p.needed_roles.length > 0 && (
            <div className="text-xs mb-3"><b>Rollar:</b> {p.needed_roles.join(", ")}</div>
          )}
          <Textarea
            placeholder="Admin izohi"
            value={notesById[p.id] ?? p.admin_notes ?? ""}
            onChange={(e) => setNotesById({ ...notesById, [p.id]: e.target.value })}
            rows={2}
            className="mb-3 text-xs"
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={() => update.mutate({ id: p.id, status: "approved", admin_notes: notesById[p.id] })}>
              <Check className="h-3.5 w-3.5 mr-1" /> Tasdiqlash
            </Button>
            <Button size="sm" variant="outline" onClick={() => update.mutate({ id: p.id, status: "rejected", admin_notes: notesById[p.id] })}>
              <X className="h-3.5 w-3.5 mr-1" /> Rad etish
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => { if (confirm("O'chirishni tasdiqlaysizmi?")) del.mutate(p.id); }}
              className="ml-auto text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function StatusPill({ status }: { status: TarmoqStatus }) {
  const tone = {
    pending: "bg-amber-500/10 text-amber-700",
    approved: "bg-emerald-500/10 text-emerald-700",
    rejected: "bg-destructive/10 text-destructive",
  }[status];
  return <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase", tone)}>{status}</span>;
}
