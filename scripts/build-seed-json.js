import { PrismaClient } from "@prisma/client";
import { writeFileSync } from "fs";

const db = new PrismaClient();

const GRADES = ["R", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

const TOPICS_BY_GRADE_BAND = {
  foundation: ["Number Sense", "Addition & Subtraction", "Shapes", "Money", "Time", "Patterns", "Fractions"],
  intermediate: ["Multiplication & Division", "Fractions & Decimals", "Geometry", "Measurement", "Data Handling", "Problem Solving"],
  senior: ["Algebra Basics", "Exponents", "Ratio & Rate", "Geometry of Triangles", "Probability"],
  fet: ["Functions", "Trigonometry", "Calculus Intro", "Analytical Geometry", "Statistics", "Sequences & Series", "Financial Maths"],
};

function topicsFor(grade) {
  if (["R", "1", "2", "3"].includes(grade)) return TOPICS_BY_GRADE_BAND.foundation;
  if (["4", "5", "6"].includes(grade)) return TOPICS_BY_GRADE_BAND.intermediate;
  if (["7", "8", "9"].includes(grade)) return TOPICS_BY_GRADE_BAND.senior;
  return TOPICS_BY_GRADE_BAND.fet;
}

const TYPES = ["WORKSHEET", "NOTES", "PAST_PAPER", "QUIZ", "VIDEO"];

const TITLE_TEMPLATES = {
  WORKSHEET: "{topic} — Practice Worksheet {n}",
  NOTES: "{topic} — Full Colour Notes",
  PAST_PAPER: "{topic} — Term {n} Past Paper",
  QUIZ: "{topic} — Quick Quiz {n}",
  VIDEO: "{topic} — Step-by-Step Video",
};

async function main() {
  console.log("→ Building static seed-data.json…");

  const resources = [];
  let resId = 1;
  for (const grade of GRADES) {
    const topics = topicsFor(grade);
    let counter = 1;
    for (const topic of topics.slice(0, 4)) {
      for (const type of TYPES.slice(0, 3)) {
        const tmpl = TITLE_TEMPLATES[type];
        const title = tmpl.replace("{topic}", topic).replace("{n}", String(counter));
        resources.push({
          id: `seed-r-${resId++}`,
          title,
          description: `Curriculum-aligned ${type.toLowerCase()} for Grade ${grade} — ${topic}. Designed by Mr. Ashiq for South African CAPS.`,
          type,
          grade,
          topic,
          uploadedBy: "Mr. Ashiq",
          isOfficial: true,
          fileSizeKb: 480 + Math.floor((resId * 13) % 900),
        });
      }
      counter++;
    }
  }

  const placeholderSvg =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='520' viewBox='0 0 400 520'><rect width='400' height='520' fill='#fff'/><rect x='20' y='20' width='360' height='6' fill='%231E3A8A'/><text x='200' y='120' font-family='sans-serif' font-size='22' text-anchor='middle' fill='%231E3A8A' font-weight='700'>Midlands Tutoring Academy</text><text x='200' y='160' font-family='sans-serif' font-size='16' text-anchor='middle' fill='%23C8102E'>Mr. Ashiq — Sample Handout</text><g stroke='%231E3A8A' stroke-width='1' fill='none'><rect x='40' y='200' width='320' height='40'/><rect x='40' y='260' width='320' height='40'/><rect x='40' y='320' width='320' height='40'/><rect x='40' y='380' width='320' height='40'/></g><text x='200' y='480' font-family='sans-serif' font-size='12' text-anchor='middle' fill='%23666'>Uploaded from teacher device — demo file</text></svg>`
    );

  const teacherFiles = [
    {
      id: "seed-tf-1",
      title: "Algebra Quick Reference (Grade 9)",
      description: "Hand-written worked examples for solving linear equations.",
      fileName: "algebra-quick-ref.svg",
      fileType: "image/svg+xml",
      fileSizeKb: 12,
      dataUrl: placeholderSvg,
      grade: "9",
      uploadedBy: "Mr. Ashiq",
      createdAt: new Date("2026-10-15T09:00:00Z").toISOString(),
    },
    {
      id: "seed-tf-2",
      title: "Trigonometry Cheat Sheet (Grade 12)",
      description: "Summary of identities — perfect the night before finals.",
      fileName: "trig-cheatsheet.svg",
      fileType: "image/svg+xml",
      fileSizeKb: 14,
      dataUrl: placeholderSvg,
      grade: "12",
      uploadedBy: "Mr. Ashiq",
      createdAt: new Date("2026-10-20T14:30:00Z").toISOString(),
    },
  ];

  const networkLeads = [
    { id: "seed-nl-1", name: "Lerato M.", province: "Gauteng", city: "Pretoria", phone: "+27 72 000 0001", message: "Found Midlands via a friend in PMB — please send Grade 11 info.", createdAt: new Date("2026-10-10T08:00:00Z").toISOString() },
    { id: "seed-nl-2", name: "Sipho D.", province: "Eastern Cape", city: "Mthatha", phone: "+27 72 000 0002", message: "Saw your testimonial on YouTube. Need a Grade 9 tutor for my son.", createdAt: new Date("2026-10-12T10:00:00Z").toISOString() },
    { id: "seed-nl-3", name: "Amara O.", province: "Western Cape", city: "Cape Town", phone: "+27 72 000 0003", message: "Relocating to KZN — looking at Grade 7 maths support.", createdAt: new Date("2026-10-14T13:30:00Z").toISOString() },
    { id: "seed-nl-4", name: "Tshepo K.", province: "Free State", city: "Bloemfontein", phone: "+27 72 000 0004", message: "Online tutoring options for Grade 12 — Maths Paper 1 & 2.", createdAt: new Date("2026-10-16T16:00:00Z").toISOString() },
    { id: "seed-nl-5", name: "Naledi P.", province: "Limpopo", city: "Polokwane", phone: "+27 72 000 0005", message: "Heard about Mr. Ashiq from a Midlands parent.", createdAt: new Date("2026-10-18T11:00:00Z").toISOString() },
  ];

  const demoUsers = [
    { id: "seed-u-parent", email: "parent@midlands.co.za", password: "parent123", name: "The Naidoo Family", role: "PARENT", province: "KwaZulu-Natal", phone: "+27 82 555 0143" },
    { id: "seed-u-teacher", email: "ashiq@midlands.co.za", password: "ashiq123", name: "Mr. Ashiq", role: "TEACHER", province: "KwaZulu-Natal", phone: "+27 83 555 0188" },
    { id: "seed-u-admin", email: "admin@midlands.co.za", password: "admin123", name: "Academy Admin", role: "ADMIN", province: "KwaZulu-Natal", phone: null },
  ];

  const seedData = {
    version: 1,
    generatedAt: new Date().toISOString(),
    resources,
    teacherFiles,
    networkLeads,
    demoUsers,
  };

  writeFileSync("/home/z/my-project/public/seed-data.json", JSON.stringify(seedData, null, 2));
  console.log(`✓ Wrote ${resources.length} resources, ${teacherFiles.length} teacher files, ${networkLeads.length} network leads, ${demoUsers.length} demo users to /public/seed-data.json`);
}

main()
  .catch((e) => {
    console.error("Build seed failed:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
