// Usage (from /server): npm run seed:colors
require("dotenv").config();
const mongoose = require("mongoose");
const Color = require("../src/models/color.model");

const COLOURS = [
  ["Pure White", "#F5F5F0", ["Living Room", "Neutral"]],
  ["Soft White", "#EDEAE2", ["Bedroom", "Neutral"]],
  ["Ivory", "#FFFFF0", ["Living Room", "Neutral"]],
  ["Cream", "#FFFDD0", ["Kitchen", "Warm"]],
  ["Beige", "#D8C3A5", ["Living Room", "Warm"]],
  ["Sand", "#C2B280", ["Living Room", "Warm"]],
  ["Peach", "#F4C7A1", ["Bedroom", "Warm"]],
  ["Dusty Pink", "#DCAE96", ["Bedroom", "Accent"]],
  ["Rose", "#E8B4B8", ["Bedroom", "Accent"]],
  ["Terracotta", "#C76B4A", ["Accent", "Warm"]],
  ["Burgundy", "#6D2E3A", ["Accent", "Dark"]],
  ["Chocolate", "#7B4B2A", ["Accent", "Dark"]],
  ["Mustard", "#D4A72C", ["Accent", "Warm"]],
  ["Sage Green", "#9CAF88", ["Bedroom", "Cool"]],
  ["Olive Green", "#808000", ["Accent", "Cool"]],
  ["Forest Green", "#355E3B", ["Accent", "Dark"]],
  ["Teal", "#2F7F7A", ["Accent", "Cool"]],
  ["Sky Blue", "#87CEEB", ["Bedroom", "Cool"]],
  ["Dusty Blue", "#8CA5B5", ["Living Room", "Cool"]],
  ["Navy Blue", "#243B55", ["Accent", "Dark"]],
  ["Lavender", "#B4A7D6", ["Bedroom", "Cool"]],
  ["Light Grey", "#D3D3D3", ["Living Room", "Neutral"]],
  ["Charcoal", "#36454F", ["Accent", "Dark"]],
];

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  for (const [name, hex, tags] of COLOURS) {
    await Color.updateOne(
      { name },
      { $setOnInsert: { name, hex, tags, brand: "WallStudio", finishes: Color.FINISHES } },
      { upsert: true },
    );
  }

  console.log(`Seeded ${COLOURS.length} colours (existing ones were left untouched)`);
  await mongoose.disconnect();
})();
