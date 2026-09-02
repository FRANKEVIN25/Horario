// Acceso a la tabla `tasks`.

import { supabase } from "../lib/supabase.js";
import { sortTasks } from "../lib/tasks.js";

function toTask(row) {
  return {
    id: row.id,
    title: row.title,
    dueDate: row.due_date,
    dueTime: row.due_time || "23:59",
    course: row.course || "",
    priority: row.priority || "Media",
    estimateMin: row.estimate_min ?? 60,
    notes: row.notes || "",
    done: !!row.done,
  };
}

function toRow(task, userId) {
  return {
    user_id: userId,
    title: task.title.trim(),
    due_date: task.dueDate,
    due_time: task.dueTime || "23:59",
    course: (task.course || "").trim(),
    priority: task.priority || "Media",
    estimate_min: Number(task.estimateMin) || 60,
    notes: (task.notes || "").trim(),
    done: !!task.done,
  };
}

export async function listTasks() {
  const { data, error } = await supabase.from("tasks").select("*");
  if (error) throw error;
  return sortTasks(data.map(toTask));
}

export async function createTask(task, userId) {
  const { data, error } = await supabase.from("tasks").insert(toRow(task, userId)).select().single();
  if (error) throw error;
  return toTask(data);
}

export async function updateTask(id, patch) {
  const row = {};
  if ("title" in patch) row.title = patch.title.trim();
  if ("dueDate" in patch) row.due_date = patch.dueDate;
  if ("dueTime" in patch) row.due_time = patch.dueTime || "23:59";
  if ("course" in patch) row.course = patch.course || "";
  if ("priority" in patch) row.priority = patch.priority;
  if ("estimateMin" in patch) row.estimate_min = Number(patch.estimateMin) || 60;
  if ("notes" in patch) row.notes = patch.notes || "";
  if ("done" in patch) row.done = !!patch.done;

  const { data, error } = await supabase.from("tasks").update(row).eq("id", id).select().single();
  if (error) throw error;
  return toTask(data);
}

export async function deleteTask(id) {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}
