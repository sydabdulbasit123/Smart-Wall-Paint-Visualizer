import { Routes, Route, Navigate, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import CreateProject from "./pages/CreateProject";
import MyProjects from "./pages/MyProjects";
import EditProject from "./pages/EditProject";
import Visualizer from "./pages/Visualizer";
import SavedDesign from "./pages/SavedDesign";
import SavedDesigns from "./pages/SavedDesigns";
import ExploreColors from "./pages/ExploreColors";
import Settings from "./pages/Settings";
import HowToUse from "./pages/HowToUse";
import AdminPanel from "./pages/AdminPanel";
import usePing from "./hooks/usePing";
import LoadingPage from "./components/LoadingPage";
import useGetCurrentUser from "./hooks/useGetCurrentUser";

function NotFound() {
  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] flex flex-col items-center justify-center p-5">
      <h1 className="text-2xl font-semibold text-gray-800 dark:text-gray-100">Page not found</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
        The page you are looking for does not exist.
      </p>
      <Link
        to="/"
        className="mt-6 bg-[#526B50] text-white px-5 py-3 rounded-lg text-sm hover:bg-[#405640] transition"
      >
        Go home
      </Link>
    </div>
  );
}

const App = () => {
  const authChecked = useGetCurrentUser();
  const userdata = useSelector((state) => state.user.userData);
  usePing(Boolean(userdata));

  // Wait for the session check so a refresh does not flash the login page
  if (!authChecked) {
    return <LoadingPage message="Loading..." />;
  }

  const protect = (element) =>
    userdata ? element : <Navigate to="/login" replace />;

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/explore-colors" element={<ExploreColors />} />
      <Route
        path="/login"
        element={userdata ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route
        path="/register"
        element={userdata ? <Navigate to="/dashboard" replace /> : <Register />}
      />
      <Route path="/dashboard" element={protect(<Dashboard />)} />
      <Route path="/create" element={protect(<CreateProject />)} />
      <Route path="/allprojects" element={protect(<MyProjects />)} />
      <Route path="/edit/:id" element={protect(<EditProject />)} />
      <Route path="/visualizer/:id" element={protect(<Visualizer />)} />
      <Route path="/saved-design/:id" element={protect(<SavedDesign />)} />
      <Route path="/saved-designs" element={protect(<SavedDesigns />)} />
      <Route path="/settings" element={protect(<Settings />)} />
      <Route path="/how-to-use" element={<HowToUse />} />
      <Route
        path="/admin"
        element={
          userdata?.role === "admin" ? (
            <AdminPanel />
          ) : (
            <Navigate to={userdata ? "/dashboard" : "/login"} replace />
          )
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default App;
