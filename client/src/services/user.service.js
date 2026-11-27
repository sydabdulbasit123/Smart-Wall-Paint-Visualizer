import api from "../api/axios.js";

export const getFavourites = async () => {
  const response = await api.get("/user/favourites");
  return response.data;
};

export const addFavouriteColour = async (colour) => {
  const response = await api.post("/user/favourites", { colour });
  return response.data;
};

export const removeFavouriteColour = async (colour) => {
  const response = await api.delete("/user/favourites", { data: { colour } });
  return response.data;
};
