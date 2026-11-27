import api from "../api/axios.js";

export const getStats = async () => (await api.get("/admin/stats")).data;
export const getUsers = async () => (await api.get("/admin/users")).data;
export const getRecentDesigns = async () => (await api.get("/admin/designs")).data;
export const getAdminSettings = async () => (await api.get("/admin/settings")).data;
export const updateAdminSettings = async (data) =>
  (await api.patch("/admin/settings", data)).data;

export const getAdminColours = async () => (await api.get("/admin/colors")).data;
export const createColour = async (data) => (await api.post("/admin/colors", data)).data;
export const updateColour = async (id, data) =>
  (await api.patch(`/admin/colors/${id}`, data)).data;
export const deleteColour = async (id) => (await api.delete(`/admin/colors/${id}`)).data;

export const getAdminPatterns = async () => (await api.get("/admin/patterns")).data;
export const createPattern = async (formData) =>
  (await api.post("/admin/patterns", formData)).data;
export const updatePattern = async (id, data) =>
  (await api.patch(`/admin/patterns/${id}`, data)).data;
export const deletePattern = async (id) => (await api.delete(`/admin/patterns/${id}`)).data;
