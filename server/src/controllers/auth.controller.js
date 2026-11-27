const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const Session = require("../models/session.model");
const Setting = require("../models/setting.model");

const isProd = process.env.NODE_ENV === "production";

// Cross-site cookies (client and API on different domains) need sameSite "none" + secure
const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
};

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "24h" });

const setAuthCookie = (res, token) =>
  res.cookie("token", token, {
    ...cookieOptions,
    maxAge: 24 * 60 * 60 * 1000,
  });

const register = async (req, res) => {
  try {
    const settings = await Setting.getMain();
    if (!settings.allowRegistration) {
      return res.status(403).json({ message: "Registration is currently closed" });
    }

    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hashedPassword });

    await Session.create({ user: user._id });
    setAuthCookie(res, signToken(user._id));

    res.status(201).json({
      message: "User registered successfully",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.log("Register error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const login = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const existingUser = await User.findOne({ email });

    // Same message for unknown email and wrong password (no user enumeration)
    const isPasswordCorrect = existingUser
      ? await bcrypt.compare(password, existingUser.password)
      : false;

    if (!isPasswordCorrect) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    await Session.create({ user: existingUser._id });
    setAuthCookie(res, signToken(existingUser._id));

    res.status(200).json({
      message: "Login successful",
      user: {
        id: existingUser._id,
        name: existingUser.name,
        email: existingUser.email,
        role: existingUser.role,
      },
    });
  } catch (error) {
    console.log("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const logout = async (req, res) => {
  res.clearCookie("token", cookieOptions);
  res.status(200).json({ message: "Logout successful" });
};

const getme = async (req, res) => {
  try {
    const userdata = await User.findById(req.user.id).select("-password");

    if (!userdata) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ userdata });
  } catch (error) {
    console.log(`error: ${error}`);
    res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = { register, login, getme, logout };
