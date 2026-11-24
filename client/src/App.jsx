import { Routes, Route } from "react-router-dom";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import useGetCurrentUser from "./hooks/useGetCurrentUser";
import { useSelector } from "react-redux";
import CreateProject from "./pages/CreateProject";
import MyProjects from "./pages/MyProjects";
import EditProject from "./pages/EditProject";
import Visualizer from "./pages/Visualizer";
import SavedDesign from "./pages/SavedDesign";

const App = () => {
  useGetCurrentUser();
  const userdata = useSelector((state) => state.user.userData);
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<Home />} />
      <Route path="/dashboard" element={userdata ? <Dashboard /> : <Login />} />
      <Route
        path="/create"
        element={userdata ? <CreateProject /> : <Login />}
      />
      <Route
        path="/allprojects"
        element={userdata ? <MyProjects /> : <Login />}
      />
      <Route
        path="/edit/:id"
        element={userdata ? <EditProject /> : <Login />}
      />
      <Route
        path="/visualizer/:id"
        element={userdata ? <Visualizer /> : <Login />}
      />
      <Route
        path="/saved-design/:id"
        element={userdata ? <SavedDesign /> : <Login />}
      />
    </Routes>
  );
};

export default App;
