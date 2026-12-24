import type { Label } from "@/client/tasks/types";

/** Remote label commands (Vikunja: `pkg/models/label.go`). Skeleton only — see `commands/remote/task.ts`. */

export const fetchLabel = async (
  dbKey: string,
  labelId: number,
  fetchOnly = false,
): Promise<{ label?: Label; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/label.fetchLabel");
};

export const fetchLabels = async (
  dbKey: string,
  fetchOnly = false,
): Promise<{ labels?: Label[]; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/label.fetchLabels");
};

export const createLabel = async (
  dbKey: string,
  fields: Partial<Label>,
): Promise<{ label?: Label; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/label.createLabel");
};

export const updateLabel = async (
  dbKey: string,
  labelId: number,
  fields: Partial<Label>,
): Promise<{ label?: Label; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/label.updateLabel");
};

export const deleteLabel = async (
  dbKey: string,
  labelId: number,
): Promise<{ error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/label.deleteLabel");
};
