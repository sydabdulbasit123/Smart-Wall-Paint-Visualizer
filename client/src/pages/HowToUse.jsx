import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";

const STEPS = [
  ["Create a project", "Upload a clear JPG or PNG photo of your room (max 5 MB). Daylight photos taken straight at the wall work best."],
  ["Select the wall", "Open the Visualizer. Use Click Select for a quick selection, Pencil to add areas, Eraser to remove areas, or Polygon to click the corners of a wall and close the shape."],
  ["Choose paint", "Pick a colour from the palette (or any custom colour), or switch to Pattern for wallpaper-style designs. Choose a finish and adjust opacity and brightness."],
  ["Apply and compare", "Press Apply Paint. Use Compare Original or the Before/After slider to see before and after. Press Clear Selection and select another wall to make a dual-tone room."],
  ["Save and download", "Save Design keeps a trial in your project, or click Download directly in the Visualizer. You can keep several trials per room and compare them from Saved Designs."],
];

const TIPS = [
  "Undo reverts the last applied paint. Reset to Original puts the photo back to the start without deleting saved designs.",
  "Tap the heart next to a colour to keep it in your favourites.",
  "Polygon tool: click the corners, then click the first point (or press Enter) to close. Press Esc to cancel.",
  "Results are a preview. Final colours vary with lighting, screen calibration and wall texture.",
];

function HowToUse() {
  const userdata = useSelector((state) => state.user.userData);

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-5 md:p-10">
      <div className="max-w-3xl mx-auto">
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

        <h1 className="text-2xl sm:text-3xl font-semibold">How to Use</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 mb-8">
          Preview wall colours on your own room in five steps.
        </p>

        <ol className="space-y-4">
          {STEPS.map(([title, text], index) => (
            <li
              key={title}
              className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex gap-4"
            >
              <span className="w-9 h-9 shrink-0 rounded-full bg-[#526B50] text-white flex items-center justify-center text-sm font-semibold">
                {index + 1}
              </span>
              <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="text-lg font-semibold mt-10 mb-3">Tips</h2>
        <ul className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3 text-sm text-gray-600 dark:text-gray-300 list-disc list-inside">
          {TIPS.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>

        <p className="text-xs text-gray-400 mt-6">
          Only upload photos you own. Your images stay private to your account.
        </p>
      </div>
    </div>
  );
}

export default HowToUse;
