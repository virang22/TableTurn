export function pickStation(stations: string[]) {
  const counts = new Map<string, number>();
  for (const s of stations) counts.set(s, (counts.get(s) ?? 0) + 1);
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  const tie = ranked.length > 1 && ranked[0][1] === ranked[1][1];
  return { station: ranked[0][0], tie };
}

export function onSale(timeSlot: string | null, at: Date) {
  if (!timeSlot) return true;
  const timeZone = "Asia/Kolkata";
  const day = at.toLocaleDateString("en-US", { timeZone, weekday: "short" });
  const hour = Number(at.toLocaleTimeString("en-GB", { timeZone, hourCycle: "h23" }).slice(0, 2));
  if (timeSlot === "Friday only") return day === "Fri";
  if (timeSlot === "Friday and Sunday morning") return (day === "Fri" || day === "Sun") && hour < 12;
  return false;
}
