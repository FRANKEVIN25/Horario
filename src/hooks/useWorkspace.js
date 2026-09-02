import { useCallback, useEffect, useRef, useState } from "react";
import * as coursesApi from "../api/courses.js";
import * as tasksApi from "../api/tasks.js";
import { sortCourses } from "../lib/schedule.js";
import { sortTasks } from "../lib/tasks.js";
import { humanError } from "../lib/supabase.js";

/**
 * Datos del espacio de un usuario: sus cursos y sus tareas.
 *
 * Todas las escrituras van contra Supabase con el user_id de la sesión actual,
 * así que el espacio de cada cuenta queda aislado por Row Level Security. El
 * estado local se reinicia al cambiar de usuario para que nunca se vean datos
 * del anterior mientras carga el nuevo.
 */
export function useWorkspace(userId, onError) {
  const [courses, setCourses] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const reqId = useRef(0);

  const fail = useCallback(
    (err, fallback) => {
      onError?.(humanError(err, fallback));
    },
    [onError],
  );

  const reload = useCallback(async () => {
    if (!userId) return;
    const ticket = ++reqId.current;
    setLoading(true);
    try {
      const [c, t] = await Promise.all([coursesApi.listCourses(), tasksApi.listTasks()]);
      if (ticket !== reqId.current) return; // llegó tarde: hay una carga más nueva
      setCourses(c);
      setTasks(t);
    } catch (err) {
      if (ticket === reqId.current) fail(err, "No pudimos cargar tu información.");
    } finally {
      if (ticket === reqId.current) setLoading(false);
    }
  }, [userId, fail]);

  useEffect(() => {
    setCourses([]);
    setTasks([]);
    reload();
  }, [reload]);

  // --- cursos ---

  const saveCourse = useCallback(
    async (course) => {
      try {
        if (course.id) {
          const saved = await coursesApi.updateCourse(course.id, course, userId);
          setCourses((prev) => sortCourses(prev.map((c) => (c.id === saved.id ? saved : c))));
        } else {
          const saved = await coursesApi.createCourse(course, userId);
          setCourses((prev) => sortCourses([...prev, saved]));
        }
        return true;
      } catch (err) {
        fail(err, "No pudimos guardar el curso.");
        return false;
      }
    },
    [userId, fail],
  );

  const removeCourse = useCallback(
    async (id) => {
      const snapshot = courses;
      setCourses((prev) => prev.filter((c) => c.id !== id));
      try {
        await coursesApi.deleteCourse(id);
        return true;
      } catch (err) {
        setCourses(snapshot);
        fail(err, "No pudimos eliminar el curso.");
        return false;
      }
    },
    [courses, fail],
  );

  const importCourses = useCallback(
    async (list) => {
      try {
        const saved = await coursesApi.createCourses(list, userId);
        setCourses((prev) => sortCourses([...prev, ...saved]));
        return true;
      } catch (err) {
        fail(err, "No pudimos importar los cursos.");
        return false;
      }
    },
    [userId, fail],
  );

  // --- tareas ---

  const addTask = useCallback(
    async (task) => {
      try {
        const saved = await tasksApi.createTask(task, userId);
        setTasks((prev) => sortTasks([...prev, saved]));
        return true;
      } catch (err) {
        fail(err, "No pudimos guardar la tarea.");
        return false;
      }
    },
    [userId, fail],
  );

  const patchTask = useCallback(
    async (id, patch) => {
      const snapshot = tasks;
      setTasks((prev) => sortTasks(prev.map((t) => (t.id === id ? { ...t, ...patch } : t))));
      try {
        const saved = await tasksApi.updateTask(id, patch);
        setTasks((prev) => sortTasks(prev.map((t) => (t.id === id ? saved : t))));
        return true;
      } catch (err) {
        setTasks(snapshot);
        fail(err, "No pudimos actualizar la tarea.");
        return false;
      }
    },
    [tasks, fail],
  );

  const toggleTask = useCallback(
    (id) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return Promise.resolve(false);
      return patchTask(id, { done: !target.done });
    },
    [tasks, patchTask],
  );

  const removeTask = useCallback(
    async (id) => {
      const snapshot = tasks;
      setTasks((prev) => prev.filter((t) => t.id !== id));
      try {
        await tasksApi.deleteTask(id);
        return true;
      } catch (err) {
        setTasks(snapshot);
        fail(err, "No pudimos eliminar la tarea.");
        return false;
      }
    },
    [tasks, fail],
  );

  return {
    courses,
    tasks,
    loading,
    reload,
    saveCourse,
    removeCourse,
    importCourses,
    addTask,
    patchTask,
    toggleTask,
    removeTask,
  };
}
