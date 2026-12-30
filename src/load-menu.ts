import { writeFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { PrismaClient } from "./generated/prisma/client";

import { pickStation } from "./menu-rules";

const prisma = new PrismaClient();
const company = "Nawabi Dastarkhwan";

async function main() {
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile("data/menu.xlsx");
  const sheet = book.getWorksheet("MENU");
  if (!sheet) throw new Error("MENU sheet not found");

  const col: Record<string, number> = {};
  sheet.getRow(1).eachCell((c, i) => { col[c.text.trim()] = i; });

  const rows: Record<string, string>[] = [];
  sheet.eachRow((row, n) => {
    if (n === 1) return;
    const r: Record<string, string> = { ROW: String(n) };
    for (const [name, i] of Object.entries(col)) r[name] = row.getCell(i).text.trim();
    rows.push(r);
  });

  // first row of each code is used both for counting and for saving
  const codes = new Set<string>();
  const unique = rows.filter((r) => !codes.has(r.CODE) && codes.add(r.CODE));

  const price = (s: string) => {
    const digits = s.replace(/rs|\/-|,|\s/gi, "");
    return /^\d+$/.test(digits) ? Number(digits) : null;
  };

  const seen = new Set<string>();
  const report = ["row,code,status,notes"];

  for (const r of rows) {
    if (seen.has(r.CODE)) {
      report.push(`${r.ROW},${r.CODE},left out,duplicate code`);
      continue;
    }
    seen.add(r.CODE);

    const notes: string[] = [];
    const fullPrice = price(r.FULL_PRICE);
    if (fullPrice === null) notes.push("full price missing");
    else if (String(fullPrice) !== r.FULL_PRICE) notes.push("price text cleaned");

    let halfPrice = price(r.HALF_PRICE);
    if (r.HALF_PRICE.toLowerCase() === "half avl" && fullPrice !== null) {
      halfPrice = Math.round((fullPrice * 0.6) / 10) * 10;
      notes.push("half price worked out at 60%");
    }

    const { station, tie } = pickStation(unique.filter((u) => u.DISH === r.DISH).map((u) => u.KITCHEN));
    if (tie) notes.push("station tie - unavailable until confirmed");
    if (station !== r.KITCHEN) notes.push(`station ${r.KITCHEN} changed to ${station}`);

    let timeSlot: string | null = null;
    if (r.ACTIVE.toLowerCase() === "fri only") timeSlot = "Friday only";
    if (r.OUTLET === "AMINABAD" && /nihari|paya/i.test(r.DISH)) timeSlot = "Friday and Sunday morning";

    const item = { outlet: r.OUTLET, section: r.SECTION, name: r.DISH, fullPrice, halfPrice, station, timeSlot, available: !tie };
    await prisma.menuItem.upsert({
      where: { company_code: { company, code: r.CODE } },
      update: item,
      create: { company, code: r.CODE, ...item },
    });
    report.push(`${r.ROW},${r.CODE},${notes.length ? "corrected" : "loaded"},${notes.join("; ")}`);
  }

  writeFileSync("data/menu-report.csv", report.join("\n"));
  console.log("File rows:", rows.length, "| In table:", await prisma.menuItem.count());
}

main().finally(() => prisma.$disconnect());