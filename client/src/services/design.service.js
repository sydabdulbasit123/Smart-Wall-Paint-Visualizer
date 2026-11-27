import api from "../api/axios.js";

export const createDesign = async (projectId, formData) =>
  (await api.post(`/project/${projectId}/designs`, formData)).data;

export const getDesigns = async (projectId) =>
  (await api.get(`/project/${projectId}/designs`)).data;

export const deleteDesign = async (projectId, designId) =>
  (await api.delete(`/project/${projectId}/designs/${designId}`)).data;
