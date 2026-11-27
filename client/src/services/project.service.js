import api from "../api/axios.js";

export const CreateProject = async (projectdata) => {
  const response = await api.post("/project/create", projectdata);
  return response.data;
};
export const getOneProject = async (id) => {
  const response = await api.get(`/project/${id}`);
  return response.data;
};
export const getAllProjects = async () => {
  const response = await api.get("/project/all");
  return response.data;
};
export const updateProject = async (id, projectData) => {
  const response = await api.patch(`/project/${id}`, projectData);
  return response.data;
};
export const DeleteProject = async (id) => {
  const response = await api.delete(`/project/${id}`);
  return response.data;
};
export const saveVisualizer = async (id, visualizerData) => {
  const response = await api.patch(`/project/${id}/visualize`, visualizerData);
  return response.data;
};
export const getVisualizer = async (id) => {
  const response = await api.get(`/project/${id}/visualize`);
  return response.data;
};
export const resetVisualizer = async (id) => {
  const response = await api.patch(`/project/${id}/visualize/reset`);
  return response.data;
};
