import { z } from "zod";

export const signupSchema = z.object({
  username: z.string().trim().min(3, "Username must be at least 3 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().optional(),
  address: z.string().trim().min(1, "Address is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  category: z.string().min(1, "Please select a category"),
  role: z.string().min(1, "Please choose Buyer or Seller"),
});
