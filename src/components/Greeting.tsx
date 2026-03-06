"use client";

interface GreetingProps {
  email?: string;
}

function getGreeting(): { text: string; gradient: string } {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return { text: "Good morning", gradient: "from-amber-400 to-orange-500" };
  }
  if (hour >= 12 && hour < 17) {
    return { text: "Good afternoon", gradient: "from-yellow-400 to-amber-500" };
  }
  if (hour >= 17 && hour < 21) {
    return { text: "Good evening", gradient: "from-orange-400 to-rose-500" };
  }
  return { text: "Wind down", gradient: "from-indigo-400 to-purple-500" };
}

function getFirstName(email?: string): string {
  if (!email) return "";
  const local = email.split("@")[0];
  // Capitalize first letter
  return local.charAt(0).toUpperCase() + local.slice(1);
}

export default function Greeting({ email }: GreetingProps) {
  const { text, gradient } = getGreeting();
  const name = getFirstName(email);

  return (
    <p className={`text-sm font-medium bg-clip-text text-transparent bg-gradient-to-r ${gradient}`}>
      {text}{name ? `, ${name}` : ""}
    </p>
  );
}
