"use client";

import * as React from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal, Loader2, Pencil, Trash2, Eye } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Menu "⋯" pour les actions d'une ligne de tableau.
 *
 * actions: [{
 *   label: string,
 *   icon?: LucideIcon,
 *   onClick: () => void | Promise<void>,
 *   danger?: boolean,
 *   disabled?: boolean,
 *   hidden?: boolean,
 *   confirm?: { title: string, description: string }  // ouvre une confirmation avant onClick
 *   type?: "edit" | "delete" | "view"  // préréglages (icône, libellé, couleur)
 * }]
 */
const PRESETS = {
  edit: { label: "Modifier", icon: Pencil },
  delete: { label: "Supprimer", icon: Trash2, danger: true },
  view: { label: "Voir les détails", icon: Eye },
};

export function RowActionsMenu({ actions = [], className, align = "end" }) {
  const [pending, setPending] = React.useState(null); // action en attente de confirmation
  const [loading, setLoading] = React.useState(false);

  const visible = actions
    .filter((a) => a && !a.hidden)
    .map((a) => ({ ...(PRESETS[a.type] || {}), ...a }));
  if (visible.length === 0) return null;

  const handleSelect = (action) => {
    if (action.confirm) {
      // Laisser le menu se fermer avant d'ouvrir la confirmation
      setTimeout(() => setPending(action), 0);
    } else {
      action.onClick?.();
    }
  };

  const handleConfirm = async () => {
    if (!pending) return;
    setLoading(true);
    try {
      await pending.onClick?.();
      setPending(null);
    } catch (err) {
      console.error("Erreur action:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={cn("inline-flex", className)}
      onClick={(e) => e.stopPropagation()}
    >
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label="Actions"
            title="Actions"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-all hover:bg-[var(--color-50)] hover:text-[var(--color-700)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-400)] data-[state=open]:bg-[var(--color-100)] data-[state=open]:text-[var(--color-700)]"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align={align}
            sideOffset={6}
            className="z-[10000] min-w-[11rem] overflow-hidden rounded-xl border border-slate-200/80 bg-white/95 p-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2"
          >
            {visible.map((action, i) => {
              const Icon = action.icon;
              const prevIsNormal = i > 0 && !visible[i - 1].danger;
              return (
                <React.Fragment key={action.label + i}>
                  {action.danger && prevIsNormal && (
                    <DropdownMenu.Separator className="my-1 h-px bg-slate-100" />
                  )}
                  <DropdownMenu.Item
                    disabled={action.disabled}
                    onSelect={() => handleSelect(action)}
                    className={cn(
                      "group flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
                      action.danger
                        ? "text-rose-600 data-[highlighted]:bg-rose-50 data-[highlighted]:text-rose-700"
                        : "text-slate-700 data-[highlighted]:bg-[var(--color-50)] data-[highlighted]:text-[var(--color-800)]"
                    )}
                  >
                    {Icon && (
                      <span
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-md transition-colors",
                          action.danger
                            ? "bg-rose-50 text-rose-600 group-data-[highlighted]:bg-rose-100"
                            : "bg-slate-100 text-slate-600 group-data-[highlighted]:bg-[var(--color-100)] group-data-[highlighted]:text-[var(--color-700)]"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {action.label}
                  </DropdownMenu.Item>
                </React.Fragment>
              );
            })}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <AlertDialog
        open={!!pending}
        onOpenChange={(o) => {
          if (!o && !loading) setPending(null);
        }}
      >
        <AlertDialogContent className="z-[200]" onClick={(e) => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending?.confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.confirm?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Annuler</AlertDialogCancel>
            <Button
              disabled={loading}
              onClick={handleConfirm}
              className="flex items-center gap-2 bg-red-600 text-white hover:bg-red-700"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Suppression..." : "Confirmer"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default RowActionsMenu;
