import api from "../api/axios.js";

export const getPublicSettings = async () => (await api.get("/meta/settings")).data;
export const pingServer = async () => (await api.post("/meta/ping")).data;
export const sendFeedback = async (rating, comment) =>
  (await api.post("/meta/feedback", { rating, comment })).data;
