/**
 * Base URL of the Next.js app that serves /api/v1. Set EXPO_PUBLIC_API_URL in apps/mobile/.env
 * (e.g. https://defter.vercel.app). 10.0.2.2 is the host machine from the Android emulator.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:3000").replace(/\/$/, "");
