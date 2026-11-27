import { LogOut, Menu, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useauth";
import { setUserData } from "../Redux/UserSclice";
import { useEffect, useState } from "react";
import { getAllProjects } from "../services/project.service";
import { getFavourites } from "../services/user.service";
import ThemeToggle from "../components/ThemeToggle";

const colors = [
  "#526B50",
  "#A3B18A",
  "#DDAF91",
  "#D6C6B5",
  "#899B8A",
  "#E6DCCF",
];

function getGreeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { logouthandler } = useAuth();

  const [projects, setProjects] = useState([]);
  const [favouriteCount, setFavouriteCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [greeting] = useState(getGreeting);

  const userdata = useSelector((state) => state.user.userData);
  const username = userdata?.name || "there";

  useEffect(() => {
    const fetchdata = async () => {
      try {
        try {
          const fav = await getFavourites();
          setFavouriteCount(fav.favourites?.colours?.length ?? 0);
        } catch (e) {
          console.log(e);
        }

        const response = await getAllProjects();
        setProjects(response.projects);
      } catch (error) {
        console.log(error);
      }
    };
    fetchdata();
  }, []);

  const handleLogout = async () => {
    try {
      await logouthandler();
      dispatch(setUserData(null));
      navigate("/login");
    } catch (err) {
      console.log(err);
    }
  };

  const navItems = [
    ...(userdata?.role === "admin"
      ? [{ label: "Admin Panel", path: "/admin" }]
      : []),
    { label: "Dashboard", path: "/dashboard" },
    { label: "My Projects", path: "/allprojects" },
    { label: "Explore Colors", path: "/explore-colors" },
    { label: "Saved Designs", path: "/saved-designs" },
    { label: "How to Use", path: "/how-to-use" },
    { label: "Settings", path: "/settings" },
  ];

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <h1 className="text-xl font-bold text-[#526B50] dark:text-[#8FB38C]">WallStudio.</h1>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close menu"
          className="md:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-[#252B25]"
        >
          <X size={20} />
        </button>
      </div>

      <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 mb-8">
        YOUR SPACE, YOUR STYLE
      </p>

      <nav className="space-y-1.5 flex-1">
        {navItems.map((item) => (
          <Link
            key={item.label}
            to={item.path}
            onClick={() => setSidebarOpen(false)}
            className={`block px-4 py-2.5 rounded-lg text-sm transition ${
              location.pathname === item.path
                ? "bg-[#EAF0E7] text-[#526B50] font-semibold dark:bg-[#243124] dark:text-[#9FC29C]"
                : "text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-[#222722]"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6 border-t border-gray-200 dark:border-gray-800 pt-5 space-y-3">
        <ThemeToggle showLabel className="w-full justify-start" />

        <div className="pt-1">
          <p className="font-medium text-sm capitalize text-gray-800 dark:text-gray-100">{username}</p>
          <p className="text-xs text-gray-400">Personal Account</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-30 flex items-center justify-between bg-white dark:bg-[#181C18] border-b border-gray-200 dark:border-gray-800 px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200"
          >
            <Menu size={20} />
          </button>
          <Link to="/" className="text-lg font-bold text-[#526B50] dark:text-[#8FB38C]">
            WallStudio.
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => navigate("/create")}
            className="bg-[#526B50] text-white px-3 py-2 rounded-lg text-xs font-medium"
          >
            + New
          </button>
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-white dark:bg-[#181C18] border-r border-gray-200 dark:border-gray-800 p-6 flex flex-col h-full overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 bg-white dark:bg-[#181C18] border-r border-gray-200 dark:border-gray-800 p-6 flex-col">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 md:p-10 max-w-7xl mx-auto w-full">
        {/* Header */}
        <header className="flex flex-wrap justify-between items-center gap-4 mb-8 md:mb-10">
          <div>
            <h2 className="text-2xl font-semibold">
              {greeting}, {username}!
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Let's make your space beautiful.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/create")}
            className="hidden md:inline-flex bg-[#526B50] text-white px-5 py-3 rounded-lg text-sm hover:bg-[#405640] transition"
          >
            + New Project
          </button>
        </header>

        {/* Welcome Banner */}
        <section className="bg-[#E8EDE3] dark:bg-[#1D251D] border border-transparent dark:border-[#2C382C] rounded-2xl p-6 sm:p-8 md:p-10 mb-8">
          <div className="max-w-lg">
            <p className="text-sm text-[#526B50] dark:text-[#8FB38C] font-medium mb-3">
              DESIGN YOUR DREAM HOME
            </p>

            <h2 className="text-2xl sm:text-3xl font-semibold leading-tight">
              A new color can change everything.
            </h2>

            <p className="text-gray-600 dark:text-gray-300 text-sm mt-3 mb-6">
              Upload your room photo and experiment with beautiful paint colors.
            </p>

            <button
              type="button"
              onClick={() => navigate("/allprojects")}
              className="bg-[#526B50] text-white px-5 py-3 rounded-lg text-sm hover:bg-[#405640] transition"
            >
              Start Visualizing →
            </button>
          </div>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          {[
            ["Total Projects", projects.length],
            [
              "Saved Designs",
              projects.filter((p) => p.visualizer?.painted_image_url).length,
            ],
            ["Favorite Colors", favouriteCount],
          ].map(([title, value]) => (
            <div key={title} className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-xl p-5">
              <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
              <h3 className="text-3xl font-semibold mt-2">{value}</h3>
            </div>
          ))}
        </section>

        {/* Recent Projects */}
        <section className="mb-10">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-xl font-semibold">Recent Projects</h2>
            <button
              type="button"
              onClick={() => navigate("/allprojects")}
              className="text-sm text-[#526B50] dark:text-[#8FB38C] font-medium hover:underline"
            >
              View all →
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-xl p-8 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No projects yet. Upload your first room photo to get started!
              </p>
              <button
                type="button"
                onClick={() => navigate("/create")}
                className="mt-4 bg-[#526B50] text-white px-5 py-2.5 rounded-lg text-sm"
              >
                + Create Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.slice(0, 3).map((project) => (
                <div
                  key={project._id}
                  className="bg-white dark:bg-[#181C18] rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 group"
                >
                  <img
                    onClick={() => navigate(`/visualizer/${project._id}`)}
                    src={project.image_url}
                    alt={project.name}
                    className="w-full h-48 object-cover cursor-pointer group-hover:scale-105 transition duration-300"
                  />

                  <div className="p-4">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold truncate">{project.name}</h3>
                      {project.details?.hex && (
                        <div
                          className="w-6 h-6 rounded-full border border-gray-200 dark:border-gray-700 shrink-0"
                          style={{ backgroundColor: project.details.hex }}
                        />
                      )}
                    </div>

                    <p className="text-xs text-gray-400 mt-2">
                      Last edited:{" "}
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Popular Colors */}
        <section>
          <h2 className="text-xl font-semibold mb-5">Explore Popular Colors</h2>

          <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-xl p-5">
            <div className="flex flex-wrap gap-4">
              {colors.map((color) => (
                <div key={color} className="text-center">
                  <div
                    className="w-12 h-12 rounded-full border border-gray-200 dark:border-gray-700"
                    style={{ backgroundColor: color }}
                  />
                  <p className="text-xs text-gray-400 mt-2">{color}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
