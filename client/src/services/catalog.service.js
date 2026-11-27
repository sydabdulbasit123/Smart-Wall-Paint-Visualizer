import api from "../api/axios.js";

export const getColours = async () => (await api.get("/colors")).data;
export const getPatterns = async () => (await api.get("/patterns")).data;
