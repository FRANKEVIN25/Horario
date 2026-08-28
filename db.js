import { supabase } from "./supabaseClient.js";

// --- mapeo fila de Supabase <-> objeto que usa la UI ---

function rowToCourse(row) {
  return { id: row.id, name: row.name, day: row.day, start: row.start_time, end: row.end_time, location: row.location || "" };
}
function courseToRow(course) {
  return { name: course.name, day: course.day, start_time: course.start, end_time: course.end, location: course.location || "" };
}

function rowToTask(row) {
  return { id: row.id, title: row.title, dueDate: row.due_date, dueTime: row.due_time, course: row.course || "", priority: row.priority, done: row.done };
}
function taskToRow(task) {
  return { title: task.title, due_date: task.dueDate, due_time: task.dueTime || "23:59", course: task.course || "", priority: task.priority, done: !!task.done };
}

// --- cursos ---

export async function fetchCourses() {
  const { data, error } = await supabase.from("courses").select("*").order("day").order("start_time");
  if (error) throw error;
  return data.map(rowToCourse);
}

export async function insertCourse(course) {
  const { data, error } = await supabase.from("courses").insert(courseToRow(course)).select().single();
  if (error) throw error;
  return rowToCourse(data);
}

export async function updateCourse(id, course) {
  const { data, error } = await supabase.from("courses").update(courseToRow(course)).eq("id", id).select().single();
  if (error) throw error;
  return rowToCourse(data);
}

export async function deleteCourseRow(id) {
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) throw error;
}

export async function insertCoursesBulk(courses) {
  const { data, error } = await supabase.from("courses").insert(courses.map(courseToRow)).select();
  if (error) throw error;
  return data.map(rowToCourse);
}

// --- tareas ---

export async function fetchTasks() {
  const { data, error } = await supabase.from("tasks").select("*").order("due_date").order("due_time");
  if (error) throw error;
  return data.map(rowToTask);
}

export async function insertTask(task) {
  const { data, error } = await supabase.from("tasks").insert(taskToRow(task)).select().single();
  if (error) throw error;
  return rowToTask(data);
}

export async function updateTaskDone(id, done) {
  const { error } = await supabase.from("tasks").update({ done }).eq("id", id);
  if (error) throw error;
}

export async function deleteTaskRow(id) {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}
