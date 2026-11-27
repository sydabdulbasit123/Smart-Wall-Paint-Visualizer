import { useState } from "react";
import { CreateProject, DeleteProject } from "../services/project.service";

const useProject = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createprojecthandler = async (projectdata) => {
    try {
      setLoading(true);
      setError(null);

      const data = await CreateProject(projectdata);

      return data;
    } catch (error) {
      setError(error.response?.data?.message || "Creation failed");
      throw error;
    } finally {
      setLoading(false);
    }
  };


  const DeleteProjecthandler = async (id) => {
    try {
      setLoading(true);
      setError(null);

      const data = await DeleteProject(id);

      return data;
    } catch (error) {
      setError(error.response?.data?.message || "Project Deleted");
      throw error;
    } finally {
      setLoading(false);
    }
  };
//   const loginhandler = async (userData) => {
//     try {
//       setLoading(true);
//       setError(null);

//       const data = await LoginUser(userData);

//       return data;
//     } catch (error) {
//       setError(error.response?.data?.message || "Login Failed");
//       throw error;
//     } finally {
//       setLoading(false);
//     }
//   };

  return {loading, error, createprojecthandler, DeleteProjecthandler };
};

export default useProject;
