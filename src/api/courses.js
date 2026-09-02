// Acceso a la tabla `courses`. Traduce entre la fila de Postgres (snake_case) y
// el objeto que usa la UI (camelCase), y fija user_id explícitamente en cada
// escritura para que RLS nunca dependa del default de la columna.

import { supabase } from "../lib/supabase.js";
import { sortCourses } from "../lib/schedule.js";

function toCourse(row) {
  return {
    id: row.id,
    name: row.name,
    day: row.day,
    start: row.start_time,
    end: row.end_time,
    location: row.location || "",
  };
}

function toRow(course, userId) {
  return {
    user_id: userId,
    name: course.name.trim(),
    day: course.day,
    start_time: course.start,
    end_time: course.end,
    location: (course.location || "").trim(),
  };
}

export async function listCourses() {
  const { data, error } = await supabase.from("courses").select("*");
  if (error) throw error;
  return sortCourses(data.map(toCourse));
}

export async function createCourse(course, userId) {
  const { data, error } = await supabase.from("courses").insert(toRow(course, userId)).select().single();
  if (error) throw error;
  return toCourse(data);
}

export async function updateCourse(id, course, userId) {
  const { data, error } = await supabase
    .from("courses")
    .update(toRow(course, userId))
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return toCourse(data);
}

export async function deleteCourse(id) {
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) throw error;
}

export async function createCourses(courses, userId) {
  const { data, error } = await supabase
    .from("courses")
    .insert(courses.map((c) => toRow(c, userId)))
    .select();
  if (error) throw error;
  return sortCourses(data.map(toCourse));
}

export async function deleteAllCourses(userId) {
  const { error } = await supabase.from("courses").delete().eq("user_id", userId);
  if (error) throw error;
}
