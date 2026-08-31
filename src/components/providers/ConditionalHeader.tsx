"use client";

import { usePathname } from "next/navigation";
import Header from "../header";

// Only show the app header (Fitness Tracker + user icon) on main tab pages
const MAIN_PAGES = ["/focus", "/log", "/progress", "/progress/goals", "/stats", "/settings"];

export default function ConditionalHeader() {
  const pathname = usePathname();

  // Check if current path is exactly one of the main pages
  const isMainPage = MAIN_PAGES.includes(pathname);

  if (!isMainPage) {
    return null;
  }

  return <Header />;
}
