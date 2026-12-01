import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { generateToken } from "../utils/generateToken.js";

export const registerUser = async ({ name, email, password, company }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw ApiError.conflict("An account with this email already exists");
  }

  // Never allow public registration to set admin role
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    company: company ? company.trim() : "",
    role: "user",
  });

  const token = generateToken(user._id);

  return {
    user: user.toJSON(),
    token,
  };
};

export const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select("+password");
  if (!user) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  const token = generateToken(user._id);

  return {
    user: user.toJSON(),
    token,
  };
};

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound("User not found");
  }
  return user.toJSON();
};

export const updateUserProfile = async (userId, data) => {
  const user = await User.findById(userId).select("+password");
  if (!user) {
    throw ApiError.notFound("User not found");
  }

  if (data.name !== undefined) user.name = data.name.trim();
  if (data.company !== undefined) user.company = data.company.trim();
  if (data.avatar !== undefined) user.avatar = data.avatar.trim();

  // If password update is requested
  if (data.password) {
    if (data.password.length < 6) {
      throw ApiError.badRequest("Password must be at least 6 characters");
    }
    user.password = data.password;
  }

  await user.save();
  return user.toJSON();
};
