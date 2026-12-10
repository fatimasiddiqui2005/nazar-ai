import { promises as fs } from "node:fs";
import path from "node:path";
import { SEVERITY_RANK } from "@/lib/organizations";
import type { ComplaintRecord, ComplaintStatus } from "@/types/complaint";

const BUNDLED_DATA_DIR = path.join(process.cwd(), "data");
const BUNDLED_COMPLAINTS_FILE = path.join(BUNDLED_DATA_DIR, "complaints.json");
const IS_VERCEL = Boolean(process.env.VERCEL);
const COMPLAINTS_FILE = IS_VERCEL
  ? "/tmp/complaints.json"
  : BUNDLED_COMPLAINTS_FILE;

const SEED_COMPLAINTS: ComplaintRecord[] = [
  {
    id: "nzr-seed-1001",
    issue_title: "Low-Hanging Exposed High-Voltage Wires & Open Junction Box",
    category: "Electricity",
    severity: "Critical",
    severity_score: 95,
    organization_name: "IESCO (Islamabad Electric Supply Company)",
    organization_email: "complaints.demo+iesco@nazar-civic.pk",
    complaint_english:
      "Respected Executive Engineer (IESCO),\n\nI am writing to urgently report severely tangled and exposed low-hanging electrical wires connected to an open junction box near Faisal Shaheed Road, Main Bazaar Taxila. Due to heavy pedestrian and school-time traffic, this poses an immediate electrocution and short-circuit hazard to residents and commuters.\n\nWe kindly request your emergency technical team to inspect, insulate, and secure the pole wiring on a top-priority basis.\n\nSincerely,\nConcerned Citizen via Nazar (نظر)",
    complaint_urdu:
      "محترم ایگزیکٹو انجینئر (آئیسکو)،\n\nانتہائی ادب کے ساتھ گزارش ہے کہ فیصل شہید روڈ، مین بازار ٹیکسلا کے قریب بجلی کے کھمبے پر ننگی اور الجھی ہوئی ہائی وولٹیج تاریں اور کھلا جنکشن باکس موجود ہے، جو پیدل چلنے والوں، طلبہ اور قریبی دکانداروں کی جان و مال کے لیے شدید خطرہ بنا ہوا ہے۔\n\nبراہِ کرم ہنگامی بنیادوں پر فنی عملہ بھیج کر ان تاروں کی فوری مرمت اور محفوظ انسولیشن کو یقینی بنایا جائے۔\n\nمخلص،\nشہری برائے نظر (Nazar)",
    location: "Faisal Shaheed Road, Main Bazaar Taxila",
    complainantName: "Hamza Raza",
    complainantEmail: "hamza.raza@example.com",
    complainantPhone: "0333-4567890",
    userDescription:
      "This transformer wire has been sparking near the school gate since yesterday morning.",
    image_url: "/samples/exposed-wires.jpg",
    status: "Pending",
    emailStatus: "Dispatched",
    emailMode: "Simulated",
    emailDispatchedAt: "2026-12-09T09:15:00.000Z",
    createdAt: "2026-12-09T09:15:00.000Z",
    updatedAt: "2026-12-09T09:15:00.000Z",
  },
  {
    id: "nzr-seed-1002",
    issue_title: "Deep Water-Logged Asphalt Pothole on Main Carriageway",
    category: "Infrastructure",
    severity: "High",
    severity_score: 82,
    organization_name: "NHA / RDA (Highways & Development Authority)",
    organization_email: "complaints.demo+nha@nazar-civic.pk",
    complaint_english:
      "Respected Director Maintenance (NHA / RDA),\n\nI wish to bring to your attention a deep, water-logged asphalt pothole with crumbling edges on GT Road near UET Taxila. Vehicles and motorcycles are forced to swerve abruptly to avoid axle damage, creating serious collision risks during peak university and commuter hours.\n\nPlease arrange immediate road patching and drainage clearance at this stretch.\n\nSincerely,\nConcerned Citizen via Nazar (نظر)",
    complaint_urdu:
      "محترم ڈائریکٹر مینٹیننس (این ایچ اے / آر ڈی اے)،\n\nگزارش ہے کہ جی ٹی روڈ پر یو ای ٹی ٹیکسلا کے قریب سڑک پر ایک گہرا اور پانی سے بھرا ہوا گڑھا بن چکا ہے جس کے کنارے مسلسل ٹوٹ رہے ہیں۔ اس کی وجہ سے موٹر سائیکل سواروں اور گاڑیوں کو شدید مشکلات اور حادثات کا خطرہ لاحق ہے۔\n\nبراہِ مہربانی اس سڑک کی فوری مرمت اور نکاسیٔ آب کا انتظام کیا جائے۔\n\nمخلص،\nشہری برائے نظر (Nazar)",
    location: "GT Road near UET Taxila",
    complainantName: "Ali Khan",
    complainantEmail: "ali.khan@example.com",
    complainantPhone: "0300-1234567",
    userDescription:
      "Vehicles are swerving dangerously at peak hours due to this deep pothole near the university gate.",
    image_url: "/samples/pothole.jpg",
    status: "In Progress",
    emailStatus: "Dispatched",
    emailMode: "Simulated",
    emailDispatchedAt: "2026-12-09T08:30:00.000Z",
    createdAt: "2026-12-09T08:30:00.000Z",
    updatedAt: "2026-12-09T10:10:00.000Z",
  },
  {
    id: "nzr-seed-1003",
    issue_title: "Overflowing Roadside Garbage Dump Blocking Pedestrian Path",
    category: "Sanitation",
    severity: "Medium",
    severity_score: 58,
    organization_name: "TMA Taxila / RWMC",
    organization_email: "complaints.demo+rwmc@nazar-civic.pk",
    complaint_english:
      "Respected Chief Officer (TMA Taxila / RWMC),\n\nI am reporting an overflowing open garbage pile along Museum Road, Taxila Cantt. Solid waste and plastic bags have spilled across the roadside pedestrian path, causing foul odor, stray animal gathering, and unhygienic conditions for nearby households.\n\nWe request prompt waste collection and placement of a covered municipal bin at this spot.\n\nSincerely,\nConcerned Citizen via Nazar (نظر)",
    complaint_urdu:
      "محترم چیف آفیسر (ٹی ایم اے ٹیکسلا / آر ڈبلیو ایم سی)،\n\nمودبانہ گزارش ہے کہ میوزیم روڈ، ٹیکسلا کینٹ کے کنارے کچرے کا ڈھیر حد سے زیادہ بھر چکا ہے اور پیدل چلنے کے راستے پر پھیل رہا ہے۔ اس سے شدید بدبو اور ماحولیاتی آلودگی پیدا ہو رہی ہے جو مقامی رہائشیوں کی صحت کے لیے نقصان دہ ہے۔\n\nبراہِ کرم صفائی کا عملہ بھیج کر فوری طور پر کچرا اٹھوایا جائے اور ڈھکا ہوا کوڑا دان نصب کیا جائے۔\n\nمخلص،\nشہری برائے نظر (Nazar)",
    location: "Museum Road, Taxila Cantt",
    complainantName: "Sana Tariq",
    complainantEmail: "sana.tariq@example.com",
    complainantPhone: "0321-9876543",
    userDescription:
      "Waste has been overflowing onto the footpath for days, causing severe odor.",
    image_url: "/samples/open-trash.jpg",
    status: "Pending",
    emailStatus: "Dispatched",
    emailMode: "Simulated",
    emailDispatchedAt: "2026-12-09T07:45:00.000Z",
    createdAt: "2026-12-09T07:45:00.000Z",
    updatedAt: "2026-12-09T07:45:00.000Z",
  },
];

let writeQueue: Promise<unknown> = Promise.resolve();

function serializeWrite<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next;
}

export function sortComplaintsByPriority(
  complaints: ComplaintRecord[]
): ComplaintRecord[] {
  return [...complaints].sort((a, b) => {
    const rankDiff =
      (SEVERITY_RANK[b.severity] ?? 0) - (SEVERITY_RANK[a.severity] ?? 0);
    if (rankDiff !== 0) return rankDiff;

    const scoreDiff = (b.severity_score ?? 0) - (a.severity_score ?? 0);
    if (scoreDiff !== 0) return scoreDiff;

    return (
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  });
}

async function ensureComplaintsFile(): Promise<void> {
  if (!IS_VERCEL) {
    await fs.mkdir(BUNDLED_DATA_DIR, { recursive: true });
  }

  try {
    await fs.access(COMPLAINTS_FILE);
  } catch {
    let initialPayload = JSON.stringify(SEED_COMPLAINTS, null, 2);

    if (IS_VERCEL) {
      try {
        const bundledRaw = await fs.readFile(BUNDLED_COMPLAINTS_FILE, "utf-8");
        const parsed = JSON.parse(bundledRaw);
        if (Array.isArray(parsed)) {
          initialPayload = bundledRaw;
        }
      } catch {
        // Fall back to SEED_COMPLAINTS if bundled data/complaints.json is unavailable
      }
    }

    await fs.mkdir(path.dirname(COMPLAINTS_FILE), { recursive: true });
    await fs.writeFile(COMPLAINTS_FILE, initialPayload, "utf-8");
  }
}

export async function readComplaints(): Promise<ComplaintRecord[]> {
  await ensureComplaintsFile();
  const raw = await fs.readFile(COMPLAINTS_FILE, "utf-8");
  const parsed = JSON.parse(raw) as ComplaintRecord[];
  return sortComplaintsByPriority(Array.isArray(parsed) ? parsed : []);
}

export async function addComplaint(
  record: ComplaintRecord
): Promise<ComplaintRecord> {
  return serializeWrite(async () => {
    const existing = await readComplaints();
    const updated = sortComplaintsByPriority([record, ...existing]);
    await fs.writeFile(
      COMPLAINTS_FILE,
      JSON.stringify(updated, null, 2),
      "utf-8"
    );
    return record;
  });
}

export async function updateComplaintStatus(
  id: string,
  status: ComplaintStatus
): Promise<ComplaintRecord | null> {
  return serializeWrite(async () => {
    const existing = await readComplaints();
    const index = existing.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const updatedRecord: ComplaintRecord = {
      ...existing[index],
      status,
      updatedAt: new Date().toISOString(),
    };
    existing[index] = updatedRecord;

    const sorted = sortComplaintsByPriority(existing);
    await fs.writeFile(
      COMPLAINTS_FILE,
      JSON.stringify(sorted, null, 2),
      "utf-8"
    );
    return updatedRecord;
  });
}
