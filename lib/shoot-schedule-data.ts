/**
 * Lịch quay — dữ liệu khởi tạo (seed) lấy từ `LỊCH QUAY.xlsx` (chỉ tham khảo).
 * Sau khi seed, dữ liệu sống trong Dexie bảng `shootSchedules` (xem `lib/shoot-schedule-store.ts`).
 */

export type ShootMonth = 9 | 10 | 11 | 12;
export type ShootBranch = "Quận 3" | "Phú Nhuận" | "Quận 10";
/** planned = đã xếp ngày nhưng chưa quay · done = đã quay · cancelled = hủy · unscheduled = chưa xếp ngày */
export type ShootStatus = "planned" | "done" | "cancelled" | "unscheduled";

export const SHOOT_MONTHS: ShootMonth[] = [9, 10, 11, 12];
export const SHOOT_BRANCHES: ShootBranch[] = ["Quận 3", "Phú Nhuận", "Quận 10"];
export const SHOOT_YEAR = 2026;

export type ClassShoot = {
  id: string;
  month: ShootMonth;
  /** STT trong sheet (dùng để sắp các dòng chưa xếp ngày). */
  stt?: number;
  teacher: string;
  className: string;
  /** MA: khóa CRM gắn buổi quay (nullable). Demo Dexie có thể bỏ trống. */
  courseId?: string;
  courseCode?: string;
  courseName?: string;
  /** YYYY-MM-DD. Undefined = chưa xếp ngày. */
  date?: string;
  /** HH:mm */
  time?: string;
  branch?: ShootBranch;
  status: ShootStatus;
  /** Link Google Drive (folder hoặc file clip). */
  clipUrl?: string;
  song?: string;
  music?: string;
};

/** Seed từ sheet tháng 09–12 (dòng tháng 12 chưa có ngày/giờ/cơ sở). */
export const CLASS_SHOOTS_SEED: ClassShoot[] = [
  // ── Tháng 09 ──────────────────────────────────────────────
  {
    id: "s09-1",
    month: 9,
    stt: 1,
    teacher: "A CHỀ",
    className: "T2T4 - Dance Cover",
    date: "2026-09-23",
    time: "18:30",
    branch: "Quận 3",
    status: "done",
    clipUrl: "https://drive.google.com/drive/folders/1CvEYXW8HGvIcyniI40HYF_PpSXkhqJjZ?usp=drive_link",
  },
  {
    id: "s09-2",
    month: 9,
    stt: 2,
    teacher: "ChenChen",
    className: "T2T6- Girlstyle",
    date: "2026-09-28",
    time: "20:30",
    branch: "Phú Nhuận",
    status: "done",
    clipUrl: "https://drive.google.com/file/d/1zgxjbrkD_6cZcmQH_S44Zd04ohWMF0ss/view?usp=drive_link",
  },
  {
    id: "s09-3",
    month: 9,
    stt: 3,
    teacher: "Nami",
    className: "T2T6 - Girlstyle",
    date: "2026-09-14",
    time: "20:30",
    branch: "Phú Nhuận",
    status: "done",
    clipUrl: "https://drive.google.com/file/d/12GkM3dPJEh18PqmOWKMsSgGHiInIMTei/view?usp=drive_link",
  },
  {
    id: "s09-4",
    month: 9,
    stt: 4,
    teacher: "Phím",
    className: "T7CN - HipHop",
    date: "2026-09-27",
    time: "17:30",
    branch: "Phú Nhuận",
    status: "done",
    clipUrl: "https://drive.google.com/file/d/1XWJ7o_KlUZVqlqLIeFZQiCLC9LkNLV9W/view?usp=drive_link",
  },
  {
    id: "s09-5",
    month: 9,
    stt: 5,
    teacher: "Is Vy",
    className: "T6,7 - HIPHOP",
    date: "2026-09-26",
    time: "19:00",
    branch: "Phú Nhuận",
    status: "done",
    clipUrl: "https://drive.google.com/file/d/1wWvGdEWMFgwozMUAfdOjtniHG-Zn3V6X/view?usp=drive_link",
  },

  // ── Tháng 10 ──────────────────────────────────────────────
  {
    id: "s10-1",
    month: 10,
    stt: 1,
    teacher: "CHỀ",
    className: "T2T4 Cover",
    date: "2026-10-28",
    time: "18:30",
    branch: "Quận 3",
    status: "done",
    clipUrl: "https://drive.google.com/drive/folders/1C2KMnFs1NkH1Sajd_NCtarwzQMTRh3JO?usp=drive_link",
  },
  {
    id: "s10-2",
    month: 10,
    stt: 2,
    teacher: "CHU VI",
    className: "T4-T6 Girlstyle",
    date: "2026-10-23",
    time: "19:30",
    branch: "Phú Nhuận",
    status: "done",
    clipUrl: "https://drive.google.com/drive/folders/1kSAIuQ7lgXijnQy7_kahNyLkc9FPzjvM?usp=drive_link",
  },
  {
    id: "s10-3",
    month: 10,
    stt: 3,
    teacher: "PHÍM",
    className: "T2T6 HIPHOP",
    date: "2026-10-26",
    time: "20:00",
    branch: "Quận 10",
    status: "done",
    clipUrl: "https://drive.google.com/drive/folders/1t-MUP6ylDVctPQlAch0RSfqsrqr3B8FN?usp=drive_link",
  },
  {
    id: "s10-4",
    month: 10,
    stt: 4,
    teacher: "CHEN",
    className: "T7-Cn Girlstyle",
    date: "2026-10-25",
    time: "17:00",
    branch: "Quận 10",
    status: "done",
    clipUrl: "https://drive.google.com/file/d/1FkkOMo4HEWcjm62yHYQy0TeAG4l8lTC8/view?usp=drive_link",
  },
  {
    id: "s10-5",
    month: 10,
    stt: 5,
    teacher: "HIẾU",
    className: "T2 - T6 HIPHOP",
    date: "2026-10-16",
    time: "20:30",
    branch: "Quận 3",
    status: "done",
    clipUrl: "https://drive.google.com/drive/folders/1aggaXiWkwOPVGZdi77y_EyJp4TMxDHBW?usp=drive_link",
  },

  // ── Tháng 11 ──────────────────────────────────────────────
  {
    id: "s11-1",
    month: 11,
    stt: 9,
    teacher: "ISVY",
    className: "INTER HH T3T5",
    date: "2026-11-12",
    time: "19:00",
    branch: "Quận 10",
    status: "done",
  },
  {
    id: "s11-2",
    month: 11,
    stt: 11,
    teacher: "PHÍM",
    className: "INTER HH T2T4",
    date: "2026-11-25",
    time: "19:00",
    branch: "Quận 10",
    status: "done",
  },
  {
    id: "s11-3",
    month: 11,
    teacher: "PHÍM",
    className: "INTER GS T3T5",
    date: "2026-11-26",
    time: "20:00",
    branch: "Quận 10",
    status: "cancelled",
  },
  {
    id: "s11-4",
    month: 11,
    stt: 14,
    teacher: "CHEN",
    className: "INTER GS T3-T5",
    date: "2026-11-26",
    time: "18:00",
    branch: "Quận 10",
    status: "cancelled",
  },
  {
    id: "s11-5",
    month: 11,
    stt: 17,
    teacher: "HIẾU",
    className: "ADVANCE T2T6",
    date: "2026-11-02",
    time: "20:30",
    branch: "Quận 3",
    status: "done",
  },
  {
    id: "s11-6",
    month: 11,
    stt: 18,
    teacher: "HIẾU",
    className: "ADVANCE T2T6",
    date: "2026-11-16",
    time: "20:30",
    branch: "Quận 3",
    status: "done",
  },

  // ── Tháng 12 (chưa xếp ngày / giờ / cơ sở trong file) ─────
  { id: "s12-1", month: 12, stt: 7, teacher: "CHỀ", className: "", status: "unscheduled" },
  { id: "s12-2", month: 12, stt: 8, teacher: "CHU VI", className: "", status: "unscheduled" },
  { id: "s12-3", month: 12, stt: 9, teacher: "ISVY", className: "", status: "unscheduled" },
  { id: "s12-4", month: 12, stt: 10, teacher: "NAMI", className: "", status: "unscheduled" },
  { id: "s12-5", month: 12, stt: 11, teacher: "PHÍM", className: "", status: "unscheduled" },
  { id: "s12-6", month: 12, teacher: "PHÍM", className: "", status: "unscheduled" },
  { id: "s12-7", month: 12, stt: 12, teacher: "EIRA", className: "", status: "unscheduled" },
  { id: "s12-8", month: 12, stt: 13, teacher: "JAY", className: "", status: "unscheduled" },
  { id: "s12-9", month: 12, stt: 14, teacher: "CHEN", className: "", status: "unscheduled" },
  { id: "s12-10", month: 12, stt: 15, teacher: "TIÊN", className: "", status: "unscheduled" },
  { id: "s12-11", month: 12, stt: 16, teacher: "CHUỐI", className: "", status: "unscheduled" },
  { id: "s12-12", month: 12, stt: 17, teacher: "HIẾU", className: "", status: "unscheduled" },
  { id: "s12-13", month: 12, stt: 18, teacher: "HIẾU", className: "", status: "unscheduled" },
];
