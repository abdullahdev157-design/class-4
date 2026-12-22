const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const userModel = require("../models/user.model")
async function registerUser(req, res) {
  try {
    const { username, email, password, role = "user" } = req.body;

    if (!username || !email || !password) {
      return res.status(400).send("Username, email aur password required hain");
    }

    const isUserAlreadyExists = await mongoose.connection.collection("users").findOne({
      $or: [{ username }, { email }],
    });

    if (isUserAlreadyExists) {
      return res.status(409).send("User Already Exists");
    }
    const hash = await bcrypt.hash(password, 10);
    const result = await userModel.create({
      username,
      email,
      password: hash,
      role,
    });
    const user = { _id: result._id, role };
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET
    );
    res.cookie("token", token);
    res.status(201).json({
      message: "User Registered Successfully",
      userData: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ message: "User register nahi ho saka" });
  }
}
async function loginUser(req, res) {
  try {
    const { username, password, email } = req.body;
    if ((!username && !email) || !password) {
      return res.status(400).send("Username ya email aur password required hain");
    }

    const user = await userModel.findOne({
      $or: [{ username }, { email }],
    });
    if (!user) {
      return res.status(401).send("User is Invalid (not Register)");
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).send("Invalid User! Password not match in DB");
    }
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET
    );
    res.cookie("token", token);
    res.status(200).json({
      message: "user Login Successfully",
      userDetails: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "User login nahi ho saka" });
  }
}
async function logOutUser(req,res){
  res.clearCookie("token")
  res.status(200).send("User logout successfully")
}

module.exports = { registerUser, loginUser,logOutUser };
