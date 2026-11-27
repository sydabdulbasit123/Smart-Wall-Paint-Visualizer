import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, Heart, Search } from "lucide-react";
import { COLOR_PRESETS } from "../data/colors";
import { getColours } from "../services/catalog.service";
import {
  getFavourites,
  addFavouriteColour,
  removeFavouriteColour,
} from "../services/user.service";
import ThemeToggle from "../components/ThemeToggle";

const hexToRgbLabel = (hex) => {
  const clean = (hex || "").replace("#", "");
  if (clean.length !== 6) return "";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
};

function ExploreColors() {
  const userdata = useSelector((state) => state.user.userData);
  const [colours, setColours] = useState(COLOR_PRESETS);
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("All");
  const [favourites, setFavourites] = useState([]);
  const [copied, setCopied] = useState("");

  // Colours come from the database (managed in the Admin Panel); presets are the fallback
  useEffect(() => {
    getColours()
      .then((res) => {
        if (res.colours?.length) setColours(res.colours);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!userdata) return;
    getFavourites()
      .then((res) => setFavourites(res.favourites?.colours ?? []))
      .catch((error) => console.log(error));
  }, [userdata]);

  const toggleFavourite = async (hex) => {
    const key = hex.toUpperCase();
    const isFavourite = favourites.includes(key);

    setFavourites((prev) => (isFavourite ? prev.filter((c) => c !== key) : [...prev, key]));

    try {
      if (isFavourite) await removeFavouriteColour(key);
      else await addFavouriteColour(key);
    } catch (error) {
      console.log(error);
      setFavourites((prev) => (isFavourite ? [...prev, key] : prev.filter((c) => c !== key)));
    }
  };

  const copyHex = async (hex) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(hex);
      setTimeout(() => setCopied(""), 1200);
    } catch (error) {
      console.log(error);
    }
  };

  const tags = ["All", ...new Set(colours.flatMap((c) => c.tags || []))];
  const query = search.trim().toLowerCase();
  const filtered = colours.filter(
    (c) =>
      (tag === "All" || c.tags?.includes(tag)) &&
      (c.name.toLowerCase().includes(query) ||
        c.hex.toLowerCase().includes(query) ||
        (c.brand || "").toLowerCase().includes(query)),
  );

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-5 md:p-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <Link
            to={userdata ? "/dashboard" : "/"}
            className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]"
          >
            <ArrowLeft size={17} />
            {userdata ? "Back to Dashboard" : "Back to Home"}
          </Link>
          <ThemeToggle />
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold">Explore Colors</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 mb-8">
          Tap a color to copy its hex code.
          {userdata
            ? " Use the heart to keep favourites for the visualizer."
            : " Log in to save favourites."}
        </p>

        <div className="relative w-full sm:max-w-sm mb-5">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, brand or hex..."
            className="w-full bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-xl pl-11 pr-4 py-3 text-sm outline-none focus:border-[#526B50] dark:focus:border-[#8FB38C]"
          />
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTag(t)}
              className={`px-3 py-1.5 rounded-full text-xs border transition ${
                tag === t
                  ? "bg-[#526B50] text-white border-[#526B50]"
                  : "bg-white dark:bg-[#181C18] text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No colors match your search.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
            {filtered.map((color) => (
              <div
                key={color._id || color.hex}
                className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => copyHex(color.hex)}
                  className="block w-full h-28"
                  style={{ backgroundColor: color.hex }}
                  aria-label={`Copy ${color.name} hex code`}
                />
                <div className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{color.name}</p>
                    <p className="text-xs text-gray-400 truncate">
                      {copied === color.hex ? "Copied!" : color.hex}
                      {color.brand ? ` · ${color.brand}` : ""}
                    </p>
                    <p className="text-[11px] text-gray-400 truncate">
                      {hexToRgbLabel(color.hex)}
                    </p>
                  </div>
                  {userdata && (
                    <button
                      type="button"
                      onClick={() => toggleFavourite(color.hex)}
                      aria-label={`Toggle ${color.name} favourite`}
                    >
                      <Heart
                        size={18}
                        className={
                          favourites.includes(color.hex.toUpperCase())
                            ? "fill-red-500 text-red-500"
                            : "text-gray-400"
                        }
                      />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ExploreColors;
