import type Database from 'better-sqlite3'

export function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'counselor', 'department', 'academic', 'leader')),
      department TEXT,
      studentId TEXT UNIQUE,
      password TEXT NOT NULL,
      avatar TEXT,
      phone TEXT,
      email TEXT,
      major TEXT,
      grade TEXT,
      classId TEXT
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      teacher TEXT,
      department TEXT,
      credits INTEGER,
      maxStudents INTEGER,
      enrolled INTEGER DEFAULT 0,
      category TEXT,
      heat INTEGER DEFAULT 0,
      description TEXT,
      prerequisites TEXT
    );

    CREATE TABLE IF NOT EXISTS course_times (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      courseId TEXT,
      day TEXT,
      start TEXT,
      end TEXT,
      location TEXT,
      FOREIGN KEY(courseId) REFERENCES courses(id)
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      studentId TEXT,
      courseId TEXT,
      status TEXT NOT NULL CHECK(status IN ('enrolled', 'queuing', 'locked', 'dropped')),
      position INTEGER,
      lockedUntil INTEGER,
      createdAt INTEGER,
      FOREIGN KEY(studentId) REFERENCES users(id),
      FOREIGN KEY(courseId) REFERENCES courses(id)
    );

    CREATE TABLE IF NOT EXISTS status_requests (
      id TEXT PRIMARY KEY,
      studentId TEXT,
      type TEXT NOT NULL CHECK(type IN ('transfer_major', 'suspension', 'reinstatement')),
      reason TEXT,
      attachments TEXT,
      currentStage TEXT NOT NULL CHECK(currentStage IN ('counselor', 'department', 'academic', 'done')),
      finalStatus TEXT,
      createdAt INTEGER
    );

    CREATE TABLE IF NOT EXISTS approvals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requestId TEXT,
      stage TEXT,
      approverId TEXT,
      approverName TEXT,
      status TEXT NOT NULL CHECK(status IN ('pending', 'approved', 'rejected', 'overridden')),
      comment TEXT,
      deadline INTEGER,
      decidedAt INTEGER,
      overridden INTEGER DEFAULT 0,
      FOREIGN KEY(requestId) REFERENCES status_requests(id)
    );

    CREATE TABLE IF NOT EXISTS grades (
      id TEXT PRIMARY KEY,
      studentId TEXT,
      courseId TEXT,
      courseName TEXT,
      score REAL,
      gradePoint REAL,
      credit INTEGER,
      semester TEXT,
      isPassed INTEGER,
      FOREIGN KEY(studentId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS scholarships (
      id TEXT PRIMARY KEY,
      name TEXT,
      level TEXT,
      amount REAL,
      quota INTEGER,
      deadline INTEGER,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS scholarship_applications (
      id TEXT PRIMARY KEY,
      scholarshipId TEXT,
      studentId TEXT,
      studentName TEXT,
      comprehensiveScore REAL,
      ranking INTEGER,
      materials TEXT,
      publicityStage TEXT NOT NULL CHECK(publicityStage IN ('primary', 'secondary', 'final', 'rejected')),
      appealId TEXT,
      FOREIGN KEY(scholarshipId) REFERENCES scholarships(id)
    );

    CREATE TABLE IF NOT EXISTS appeals (
      id TEXT PRIMARY KEY,
      applicationId TEXT,
      content TEXT,
      assignedTo TEXT,
      status TEXT NOT NULL CHECK(status IN ('pending', 'processing', 'resolved', 'rejected')),
      response TEXT,
      createdAt INTEGER
    );

    CREATE TABLE IF NOT EXISTS dormitories (
      id TEXT PRIMARY KEY,
      building TEXT,
      roomNumber TEXT,
      floor INTEGER,
      capacity INTEGER,
      currentOccupants INTEGER DEFAULT 0,
      facilities TEXT
    );

    CREATE TABLE IF NOT EXISTS dorm_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dormId TEXT,
      studentId TEXT,
      personalityTags TEXT,
      sleepSchedule TEXT,
      matchScore INTEGER,
      FOREIGN KEY(dormId) REFERENCES dormitories(id),
      FOREIGN KEY(studentId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS dorm_requests (
      id TEXT PRIMARY KEY,
      studentId TEXT,
      reason TEXT,
      targetRoomId TEXT,
      roommatesApproved TEXT,
      dormAdminApproved INTEGER DEFAULT 0,
      status TEXT
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      courseId TEXT,
      courseName TEXT,
      studentId TEXT,
      date TEXT,
      status TEXT NOT NULL CHECK(status IN ('present', 'absent', 'late', 'leave')),
      scannedAt INTEGER,
      reason TEXT
    );

    CREATE TABLE IF NOT EXISTS warnings (
      id TEXT PRIMARY KEY,
      type TEXT,
      level TEXT NOT NULL CHECK(level IN ('blue', 'yellow', 'red')),
      title TEXT,
      description TEXT,
      targetUser TEXT,
      createdAt INTEGER,
      isRead INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `)
}
