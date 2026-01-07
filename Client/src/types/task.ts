export type TaskStatus = "todo" | "in_progress" | "done";

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  assigned_to: number | null;
  created_by: number;
  created_at: string;
  updated_at: string;
  assigned_username?: string | null;
}
