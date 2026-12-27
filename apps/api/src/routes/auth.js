import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import prisma from "../lib/prisma.js";
import { Prisma } from "@prisma/client";
import { formatZodError } from "../lib/validation.js";
import { requireAuth } from "../middleware/requireAuth.js";


// Compared against when the user doesn't exist, so response time is the same either way
const DUMMY_HASH = await bcrypt.hash("dummy-password-for-timing", 10);

const router = Router();

// Validation schemas (zod checks req.body before it touches the DB)
const signupSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Invalid email address")),
  name: z.string().trim().min(1, "Name is required"),
  password: z
    .string()
    .min(8, "Password must consist of at least 8 characters")
    .refine(
      (pw) => Buffer.byteLength(pw, "utf-8") <= 72,
      "Password must be at most 72 bytes",
    ),
});

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

router.post("/signup", async (req, res) => {
  //Validate input
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Validation failed!",
      details: formatZodError(parsed.error),
    });
  }
  const { email, name, password } = parsed.data;
  // Check if email already exists
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return res.status(409).json({ error: "Email already in use" });
  }

  //Hash the password (10 = salt rounds / cost factor)
  const passwordHash = await bcrypt.hash(password, 10);

  let user;
  try {
    //Save to Postgres and use 'select' so passwordHash is Never returned!
    user = await prisma.user.create({
      data: { email, name, passwordHash },
      select: { id: true, email: true, name: true, createdAt: true },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return res.status(409).json({ error: "Email already in use" });
    }
    throw err;
  }

  const token = signToken(user.id);
  return res.status(201).json({ user, token });
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1, "Password is required"),
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Validation failed!",
      details: formatZodError(parsed.error),
    });
  }
  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email }});
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) {
    return res.status(401).json({ error: "Invalid email or password"});
  }
  const token = signToken(user.id);

  return res.status(200).json({
    user: { id: user.id, email: user.email, name: user.name },
    token,
  });
});

router.get("/me", requireAuth, async (req,res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, email: true, name: true, createdAt: true },
  })

  if(!user){
    return res.status(401).json({ error: "User no longer exists" });
  }

  return res.json({user});
});

export default router;
