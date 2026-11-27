// Usage (from /server): npm run make-admin -- you@example.com
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../src/models/user.model");

(async () => {
  const email = (process.argv[2] || "").trim().toLowerCase();

  if (!email) {
    console.log("Usage: npm run make-admin -- you@example.com");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const user = await User.findOneAndUpdate({ email }, { role: "admin" }, { returnDocument: "after" });
  console.log(user ? `${user.email} is now an admin` : "No user found with that email");
  await mongoose.disconnect();
})();
