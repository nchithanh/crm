export type VerticalId = "nhay" | "anh" | "nhac" | "boi" | "spa" | "nails" | "salon" | "massage";

/** 6 role hệ thống. Role optional theo merchant = string slug khác (vd. `ctv-media`). */
export type BuiltinRole = "boss" | "owner" | "reception" | "teacher" | "marketing" | "accountant";
export type Role = BuiltinRole | (string & {});

/** Meta role tùy chỉnh (GET /access → custom_roles). */
export type CustomRoleMeta = {
  id: string;
  name: string;
  base: Exclude<BuiltinRole, "boss">;
  builtin: false;
};

/** Phạm vi xem tác vụ theo role (Boss luôn `all`). */
export type TaskVisibility = "all" | "mine";

/** Hành động tác vụ trong ma trận (không gồm rule verifier — runtime cố định). */
export type TaskAccessKey =
  | "create"
  | "delete"
  | "changeStatus"
  | "comment"
  | "markDone"
  | "manageParents"
  | "editFields";

export type TaskAccess = {
  visibility: TaskVisibility;
  actions: Record<TaskAccessKey, boolean>;
};

/** Hành động khóa học trong ma trận (Boss luôn full). */
export type CourseAccessKey = "create" | "edit" | "generate" | "activate" | "delete";

export type CourseAccess = {
  actions: Record<CourseAccessKey, boolean>;
};

/** Ma trận phân quyền theo role — Dexie `roleAccess` / API (id = builtin hoặc slug custom). */
export type RoleAccess = {
  id: string;
  items: Record<string, boolean>;
  tabs: Record<string, boolean>;
  /** Quyền module Tác vụ — thiếu → merge mặc định. */
  tasks?: TaskAccess;
  /** Quyền write khóa / generate — thiếu → merge mặc định. */
  courses?: CourseAccess;
  /** Sửa quà sau khi học viên đã nhận. */
  gifts?: { edit: boolean };
};

export type LeadStage = "new" | "contacted" | "trial" | "won" | "lost";

export type StudentStatus = "active" | "trial" | "paused";

export type Level = "begin" | "inter" | "advance";

export type TeacherStatus = "active" | "paused" | "left";

export type TeacherRole = "main" | "assistant";

/** Status of one class buổi */
export type ClassStatus = "upcoming" | "ongoing" | "completed" | "cancelled";

export type AttendStatus = "present" | "absent" | "excused";

export type AttendSubject = "student" | "teacher";

export type PayMethod = "cash" | "transfer";

export type DebtStatus = "unpaid" | "partial" | "paid" | "overdue";

export type SubscriptionStatus = "pending" | "active" | "expired" | "cancelled";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** Primary role (JWT / tương thích). */
  role: Role;
  /** Toàn bộ chức vụ — quyền FE = union. Thiếu → `[role]`. */
  roles?: Role[];
  pin: string;
  avatarColor: string;
  /** Primary chi nhánh (compat). Thiếu / rỗng + branchIds rỗng = mọi CN. */
  branchId?: string;
  /** Toàn bộ chi nhánh GV (multi-branch). Thiếu → `[branchId]` nếu có. */
  branchIds?: string[];
  styles?: string[];
  levels?: Level[];
  teacherStatus?: TeacherStatus;
  note?: string;
};

export type TeacherAbsence = {
  id: string;
  teacherId: string;
  day: string;
  note: string;
};

export type StudioSettings = {
  id: string;
  name: string;
  vertical: VerticalId;
  address: string;
  phone: string;
  email?: string;
};

export type Activity = {
  day: string;
  text: string;
  kind?: "call" | "zalo" | "note";
};

export type Lead = {
  id: string;
  name: string;
  phone: string;
  source: string;
  stage: LeadStage;
  interest: string;
  ownerId: string;
  day: string;
  note: string;
  activities: Activity[];
  nextAction?: string;
  reminderDay?: string;
  convertedStudentId?: string;
  /** Attribution — Social CTA link */
  email?: string;
  channel?: SocialChannel;
  postId?: string;
  linkSlug?: string;
};

/** Kênh social cho Link CTA / tracking post. */
export type SocialChannel = "tiktok" | "facebook" | "zalo" | "instagram" | "other";

export type SocialPostStatus = "active" | "paused";

/** 1 post / video gắn CTA đăng ký nhanh. */
export type SocialPost = {
  id: string;
  title: string;
  channel: SocialChannel;
  /** URL video gốc (tuỳ chọn) */
  externalUrl: string;
  slug: string;
  headline: string;
  subhead: string;
  status: SocialPostStatus;
  createdDay: string;
  clickCount: number;
  formViewCount: number;
  leadCount: number;
  note: string;
};

export type LinkEventKind = "click" | "form_view" | "submit";

export type LinkEvent = {
  id: string;
  postId: string;
  slug: string;
  kind: LinkEventKind;
  day: string;
  at: number;
};

export type StudentNote = {
  day: string;
  text: string;
  author?: string;
};

export type Student = {
  id: string;
  name: string;
  phone: string;
  email: string;
  birthDay: string;
  avatarColor: string;
  status: StudentStatus;
  /** Active subscription id */
  subscriptionId: string;
  courseId: string;
  /** @deprecated roster via classStudents */
  classId?: string;
  /** @deprecated use subscriptionId / plan */
  packageId?: string;
  branchId: string;
  level: Level;
  remainingSessions: number;
  debt: number;
  parentName: string;
  parentPhone: string;
  flagged: boolean;
  joinedDay: string;
  notes: StudentNote[];
};

export type Branch = {
  id: string;
  name: string;
  address: string;
  /** Demo geofence center for QR self check-in (WGS84). */
  lat?: number;
  lng?: number;
  /** Meters from center allowed for self check-in. Default 150. */
  checkInRadiusM?: number;
};

/** Course = khung khóa + lịch mẫu. Room optional. */
export type Course = {
  id: string;
  /** URL slug (MA) — detail `/courses/view/?code=` */
  code?: string;
  name: string;
  style: string;
  level: Level;
  slot: string;
  branchId: string;
  /** Default main teacher when generating classes */
  teacherId: string;
  /** Default room for generated classes — may be empty */
  roomId: string;
  startDay: string;
  endDay: string;
  weekdays: number[];
  start: string;
  end: string;
  /** How many buổi to generate from template */
  sessionCount: number;
  /** Max students (sĩ số) — applied to generated classes */
  capacity: number;
  durationMonths: number;
  description: string;
  active: boolean;
  /** @deprecated removed — classes generated as buổi */
  classId?: string;
};

export type CourseTeacher = {
  id: string;
  courseId: string;
  teacherId: string;
  role: TeacherRole;
};

export type CourseRoom = {
  id: string;
  courseId: string;
  roomId: string;
};

export type Room = {
  id: string;
  name: string;
  branchId: string;
  capacity: number;
  floor: string;
  note: string;
};

/**
 * Class = one buổi học (materialized from Course).
 * Schedule SoT — there is no Session entity.
 */
export type StudioClass = {
  id: string;
  courseId: string;
  branchId: string;
  /** 1-based index within course */
  index: number;
  name: string;
  day: string;
  start: string;
  end: string;
  teacherId: string;
  roomId: string;
  status: ClassStatus;
  capacity: number;
  note: string;
  /** @deprecated old session.parentClass — use courseId / id */
  classId?: string;
};

export type ClassStudent = {
  id: string;
  classId: string;
  studentId: string;
};

export type Attendance = {
  id: string;
  classId: string;
  /** studentId or teacher userId depending on subject */
  personId: string;
  subject: AttendSubject;
  day: string;
  status: AttendStatus;
  waived: boolean;
  /** @deprecated use personId */
  studentId?: string;
  /** @deprecated */
  sessionId?: string;
};

/** Catalog plan (gói mẫu) */
export type SubscriptionPlan = {
  id: string;
  name: string;
  sessions: number;
  months: number;
  price: number;
  note: string;
  kind: "course" | "hold";
  deposit: number;
};

/** 1 subscription = 1 student on a course */
export type Subscription = {
  id: string;
  studentId: string;
  courseId: string;
  planId: string;
  day: string;
  endDay: string;
  sessions: number;
  remainingSessions: number;
  status: SubscriptionStatus;
  promotionId?: string;
  promotionName?: string;
  listPrice?: number;
  discountAmount?: number;
  /** @deprecated use planId */
  packageId?: string;
  /** @deprecated */
  classId?: string;
};

export type Installment = {
  id: string;
  subscriptionId: string;
  studentId: string;
  branchId: string;
  title: string;
  amount: number;
  paid: number;
  dueDay: string;
};

export type Payment = {
  id: string;
  studentId: string;
  subscriptionId: string;
  installmentId: string;
  branchId: string;
  amount: number;
  method: PayMethod;
  day: string;
  note: string;
  billNote: string;
  billImage?: string;
  /** Số phiếu xác nhận học phí, sinh lúc thu tiền: {MÃ}{yy}.{mm}.{seq} */
  receiptNo?: string;
  /** Ngườờ lập phiếu (user.id) */
  actorId?: string;
};

/** Tài khoản nhận CK. `bank` là mã SePay (vd. MBBank). */
export type PaymentAccount = {
  id: string;
  name: string;
  bank: string;
  accountNumber: string;
  accountHolder: string;
  active: boolean;
  isDefault: boolean;
};

/** Khoảng tiền subscription → tài khoản. `maxAmount` null = không trần. Priority cao hơn thắng khi chồng nhau. */
export type PaymentRoute = {
  id: string;
  accountId: string;
  minAmount: number;
  maxAmount: number | null;
  priority: number;
};

export type PromotionBenefit = "percent" | "amount" | "sessions";

export type PromotionCodeMode = "none" | "or" | "and";

export type PromotionCode = {
  code: string;
  /** null = không giới hạn */
  maxUses: number | null;
  used: number;
};

export type Promotion = {
  id: string;
  name: string;
  startDay: string;
  endDay: string;
  /** 0 = CN … 6 = T7. Rỗng = mọi ngày. */
  weekdays: number[];
  /** Rỗng = mọi chi nhánh. */
  branchIds: string[];
  /** Rỗng = mọi khóa. */
  courseIds: string[];
  /** null = không ngưỡng học phí. */
  minTuition: number | null;
  benefit: PromotionBenefit;
  benefitValue: number;
  codeMode: PromotionCodeMode;
  codes: PromotionCode[];
  oncePerStudent: boolean;
  active: boolean;
  note: string;
};

export type Hold = {
  id: string;
  studentId: string;
  fromDay: string;
  toDay: string;
  reason: string;
  status: "pending" | "approved" | "rejected" | "done";
  credits: number;
  needsPackage: boolean;
  approverId?: string;
  rejectReason?: string;
  decidedDay?: string;
};

export type RoomBooking = {
  id: string;
  roomId: string;
  renter: string;
  phone: string;
  day: string;
  start: string;
  end: string;
  fee: number;
  status: "booked" | "done" | "cancelled";
};

export type TaskStatus = "todo" | "inprogress" | "verify" | "feedback" | "done";
export type TaskPriority = "low" | "medium" | "high";

export type TaskComment = {
  id: string;
  day: string;
  actorId: string;
  text: string;
  /** @deprecated dùng imageUrls */
  imageUrl?: string;
  imageUrls?: string[];
  at?: string;
};

export type TaskActivityKind = "created" | "field" | "comment";

export type TaskActivity = {
  id: string;
  kind: TaskActivityKind;
  field: string;
  fromValue: string;
  toValue: string;
  text: string;
  /** @deprecated dùng imageUrls */
  imageUrl?: string;
  imageUrls?: string[];
  actorId: string;
  at: string;
};

export type TaskParent = {
  id: string;
  name: string;
};

export type StudioTask = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string;
  /** Nhiều người phụ trách; `assigneeId` = phần tử đầu (tương thích). */
  assigneeIds?: string[];
  /** Người kiểm tra — 0/"" = chưa gán. */
  verifierId: string;
  branchId: string;
  parentId: string;
  dueDay: string;
  note: string;
  /** Ảnh mô tả (R2 URLs). */
  noteImageUrls?: string[];
  comments: TaskComment[];
  activity?: TaskActivity[];
};

export type Meta = {
  key: string;
  value: string;
};

/** @deprecated aliases during migrate */
export type SessionStatus = ClassStatus;
export type ClassSession = StudioClass;
export type DanceClass = StudioClass;
export type CoursePackage = SubscriptionPlan;
export type Enrollment = Subscription;
export type Receivable = Installment;
