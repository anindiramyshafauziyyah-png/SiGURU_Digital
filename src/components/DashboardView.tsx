import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Database,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Layers,
  Moon,
  Palette,
  School,
  Settings,
  Shield,
  Sun,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import type { AppDatabase, AppThemeId, NavSection, UserAccount } from '../types';
import {
  computeAttendanceChartByPeriod,
  computeDashboardSummary,
  computeGradesAnalytics,
  computeStudentsPerClassChart,
  type AttendanceChartPeriod,
} from '../utils/calculations';
import { APP_THEMES, getAppTheme } from '../utils/themes';

interface DashboardViewProps {
  db: AppDatabase;
  currentUser: UserAccount;
  appTheme: AppThemeId;
  isDark: boolean;
  onChangeAppTheme: (theme: AppThemeId) => void;
  onToggleDark: () => void;
  onNavigate: (section: NavSection) => void;
  onMarkNotificationsRead: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  db,
  currentUser,
  appTheme,
  isDark,
  onChangeAppTheme,
  onToggleDark,
  onNavigate,
  onMarkNotificationsRead,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const activeTeachers = db.teachers.filter((t) => t.isActive);
  const homeroomCount = db.classes.filter((c) => Boolean(c.homeroomTeacherId)).length;
  const activeThemeMeta = getAppTheme(appTheme);

  // Interactive chart controls
  const [studentChartMode, setStudentChartMode] = useState<'class' | 'level'>('class');
  const [attendancePeriod, setAttendancePeriod] = useState<AttendanceChartPeriod>('daily');
  const [attendanceClassFilter, setAttendanceClassFilter] = useState<string>('ALL');
  const [activeAttKey, setActiveAttKey] = useState<string | null>(null);
  const [gradeChartMode, setGradeChartMode] = useState<'subject' | 'predicate' | 'class' | 'component'>('subject');
  const [gradeClassFilter, setGradeClassFilter] = useState<string>('ALL');

  const {
    activeStudents,
    todayStats,
    overallStats,
  } = computeDashboardSummary({
    students: db.students,
    attendance: db.attendance,
    grades: db.grades,
    today,
  });

  const studentsPerClass = useMemo(
    () => computeStudentsPerClassChart(db.students, db.classes),
    [db.students, db.classes]
  );

  const studentsByLevel = useMemo(() => {
    const levels: Array<'X' | 'XI' | 'XII'> = ['X', 'XI', 'XII'];
    return levels.map((lvl) => {
      const items = studentsPerClass.filter((c) => c.gradeLevel === lvl);
      return {
        level: lvl,
        classCount: items.length,
        activeCount: items.reduce((sum, x) => sum + x.activeCount, 0),
        maleCount: items.reduce((sum, x) => sum + x.maleCount, 0),
        femaleCount: items.reduce((sum, x) => sum + x.femaleCount, 0),
        capacity: items.reduce((sum, x) => sum + x.capacity, 0),
      };
    });
  }, [studentsPerClass]);

  const attendanceSeries = useMemo(
    () =>
      computeAttendanceChartByPeriod({
        attendance: db.attendance,
        students: db.students,
        period: attendancePeriod,
        classId: attendanceClassFilter,
      }),
    [db.attendance, db.students, attendancePeriod, attendanceClassFilter]
  );

  const selectedAttPoint = useMemo(() => {
    if (attendanceSeries.length === 0) return null;
    if (activeAttKey) {
      const match = attendanceSeries.find((p) => p.key === activeAttKey);
      if (match) return match;
    }
    return attendanceSeries[attendanceSeries.length - 1];
  }, [attendanceSeries, activeAttKey]);

  const gradeAnalytics = useMemo(
    () =>
      computeGradesAnalytics({
        grades: db.grades,
        students: db.students,
        classes: db.classes,
        classId: gradeClassFilter,
      }),
    [db.grades, db.students, db.classes, gradeClassFilter]
  );

  const unreadCount = db.notifications.filter((n) => !n.read).length;
  const isAdmin = currentUser.role === 'admin';

  const rawMenus: Array<{
    id: NavSection;
    label: string;
    desc: string;
    icon: React.ReactNode;
    visible: boolean;
  }> = [
    { id: 'master-data', label: 'Master Data Sheets', desc: 'Satu Google Sheets HP & Laptop', icon: <Database className="w-5 h-5" />, visible: true },
    { id: 'school', label: 'Identitas Sekolah', desc: 'Profil & logo sekolah', icon: <School className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canManageSchool },
    { id: 'users', label: 'Data User & Akses', desc: 'Akun admin, guru & izin', icon: <Shield className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canManageUsers },
    { id: 'teachers', label: 'Data Guru', desc: 'Profil pendidik & mapel', icon: <UserCheck className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canManageTeachers },
    { id: 'classes', label: 'Data Kelas', desc: 'Tingkat, rombel & kapasitas', icon: <Layers className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canManageClasses },
    { id: 'homeroom', label: 'Wali Kelas', desc: 'Penetapan wali kelas aktif', icon: <UserCheck className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canManageClasses },
    { id: 'students', label: 'Data Siswa', desc: 'Induk siswa & riwayat', icon: <GraduationCap className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canManageStudents },
    { id: 'class-roster', label: 'Siswa Per Kelas', desc: 'Roster & pindah kelas', icon: <Users className="w-5 h-5" />, visible: true },
    { id: 'attendance', label: 'Absensi Sekali Klik', desc: 'Rekam kehadiran H/S/I/A/T', icon: <CalendarCheck className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canInputAttendance },
    { id: 'grades', label: 'Penilaian Siswa', desc: 'NH1-4, PTS, PAS & Rumus', icon: <ClipboardList className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canInputGrades },
    { id: 'import-export', label: 'Import & Export', desc: 'XLSX, CSV & Template', icon: <FileSpreadsheet className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canExportData },
    { id: 'lesson-docs', label: 'Perangkat Ajar', desc: 'Modul Ajar, Prota, RPP', icon: <BookOpen className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canManageDocs },
    { id: 'reports', label: 'Pusat Laporan', desc: 'Cetak PDF, Excel, Word', icon: <FileText className="w-5 h-5" />, visible: isAdmin || currentUser.permissions.canViewReports },
    { id: 'settings', label: 'Pengaturan', desc: 'Tema, backup & sinkron', icon: <Settings className="w-5 h-5" />, visible: true },
  ];
  const quickMenus = rawMenus.filter((m) => m.visible);

  const maleCount = activeStudents.filter((s) => s.gender === 'L').length;
  const femaleCount = activeStudents.filter((s) => s.gender === 'P').length;
  const displayAttendanceRate =
    todayStats.total > 0
      ? `${todayStats.presentRate}%`
      : overallStats.total > 0
        ? `${overallStats.presentRate}% (Rekap)`
        : '0%';

  const maxClassCapacity = Math.max(
    1,
    ...studentsPerClass.map((c) => Math.max(c.activeCount, c.capacity))
  );
  const maxLevelStudents = Math.max(1, ...studentsByLevel.map((l) => l.activeCount));

  const kkmScore = db.school.gradingFormula.kkm;
  const totalPredicates = gradeAnalytics.predicateDistribution.reduce((s, p) => s + p.count, 0);

  return (
    <div className="space-y-5 sm:space-y-6 animate-glass-enter">
      {/* Glossy Dark Navy & Premium Black Hero Command Surface */}
      <section className="glossy-v4-hero rounded-3xl p-5 sm:p-8 space-y-5 sm:space-y-6">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 sm:gap-6">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-5 min-w-0">
            {db.school.logoUrl && (
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl p-1.5 glossy-v4-well shrink-0 flex items-center justify-center">
                <img
                  src={db.school.logoUrl}
                  alt={`Logo ${db.school.name}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-xl object-cover bg-white"
                />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold theme-accent-text tracking-wide truncate">
                {db.school.name} · TA {db.school.activeYear} · Semester {db.school.activeSemester}
              </p>
              <h1 className="font-display text-xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1 tracking-tight">
                Selamat Datang, {currentUser.fullName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                {currentUser.role === 'admin'
                  ? 'Administrator Sekolah · Panel Kendali Akademik'
                  : 'Guru Mata Pelajaran / Wali Kelas'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="btn-theme-primary px-4 sm:px-5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 shrink-0" />
              <span>Input Absensi Hari Ini</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="glossy-v4-well px-4 sm:px-5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:brightness-110 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-4 h-4 theme-accent-text shrink-0" />
              <span>Pusat Laporan</span>
            </button>
          </div>
        </div>

        {/* Live Theme & Mode Switcher Bar */}
        <div className="relative z-10 pt-4 border-t border-slate-200/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 theme-accent-text" />
              <span>Aksen:</span>
              <span className="text-slate-900 dark:text-white">{activeThemeMeta.name}</span>
            </span>
            <div className="flex items-center gap-2" role="radiogroup" aria-label="Pilih tema warna aplikasi">
              {APP_THEMES.map((theme) => {
                const selected = appTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`Tema ${theme.name}`}
                    title={theme.name}
                    onClick={() => onChangeAppTheme(theme.id)}
                    className={`w-6 h-6 rounded-full transition-transform cursor-pointer border border-white/80 dark:border-slate-700 shadow-sm ${
                      selected
                        ? 'scale-110 ring-2 ring-offset-2 ring-slate-800 dark:ring-white dark:ring-offset-slate-950'
                        : 'opacity-80 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${theme.previewFrom}, ${theme.previewTo})`,
                    }}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={onToggleDark}
              className="glossy-v4-well px-3 py-1.5 min-h-[36px] rounded-xl font-semibold flex items-center gap-1.5 hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 theme-accent-text" />}
              <span>{isDark ? 'Mode Terang' : 'Mode Dark Navy'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="font-semibold theme-accent-text hover:underline whitespace-nowrap cursor-pointer"
            >
              Pengaturan
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Bento Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Ringkasan Data Sekolah">
        <div className="glossy-v4-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Guru Aktif</p>
            <span className="w-9 h-9 rounded-xl theme-icon-badge flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="font-mono text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
            {activeTeachers.length}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/60 dark:border-white/10 tabular-nums truncate">
            Terdaftar: {db.teachers.length} guru
          </p>
        </div>

        <div className="glossy-v4-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Siswa Aktif</p>
            <span className="w-9 h-9 rounded-xl theme-icon-badge flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </span>
          </div>
          <p className="font-mono text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
            {activeStudents.length}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/60 dark:border-white/10 tabular-nums">
            L: {maleCount} · P: {femaleCount}
          </p>
        </div>

        <div className="glossy-v4-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Jumlah Kelas</p>
            <span className="w-9 h-9 rounded-xl theme-icon-badge flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <p className="font-mono text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
            {db.classes.length}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/60 dark:border-white/10">
            Tingkat X, XI &amp; XII
          </p>
        </div>

        <div className="glossy-v4-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Wali Kelas</p>
            <span className="w-9 h-9 rounded-xl theme-icon-badge flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="font-mono text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
            {homeroomCount}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/60 dark:border-white/10 tabular-nums truncate">
            Periode {db.school.activeYear}
          </p>
        </div>
      </section>

      {/* Grafik 1: Data Siswa Per Kelas */}
      <section className="glossy-v4-panel rounded-3xl p-5 sm:p-6 space-y-5" aria-label="Grafik Data Siswa Per Kelas">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 theme-accent-text shrink-0" />
              <span>Grafik Data Siswa Per Kelas</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Total {activeStudents.length} siswa aktif pada {db.classes.length} rombel · Laki-laki {maleCount} · Perempuan {femaleCount}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl glossy-v4-well self-start sm:self-auto" role="tablist" aria-label="Mode tampilan data siswa">
            <button
              type="button"
              role="tab"
              aria-selected={studentChartMode === 'class'}
              onClick={() => setStudentChartMode('class')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                studentChartMode === 'class'
                  ? 'btn-theme-primary'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Per Kelas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studentChartMode === 'level'}
              onClick={() => setStudentChartMode('level')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                studentChartMode === 'level'
                  ? 'btn-theme-primary'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Per Tingkat
            </button>
          </div>
        </div>

        {db.classes.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Belum ada kelas dan siswa untuk ditampilkan pada grafik.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('classes')}
              className="glossy-v4-well px-4 py-2 rounded-xl text-xs font-semibold theme-accent-text cursor-pointer"
            >
              Kelola Data Kelas
            </button>
          </div>
        ) : studentChartMode === 'class' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-sky-500 inline-block" />
                <span>Laki-laki (L)</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-indigo-500 inline-block" />
                <span>Perempuan (P)</span>
              </span>
              <span className="text-slate-500 dark:text-slate-400">· Lebar trek menunjukkan kapasitas rombel</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {studentsPerClass.map((cls) => {
                const malePct = (cls.maleCount / maxClassCapacity) * 100;
                const femalePct = (cls.femaleCount / maxClassCapacity) * 100;
                const fillRate = cls.capacity > 0 ? Math.min(100, Math.round((cls.activeCount / cls.capacity) * 100)) : 0;
                return (
                  <div key={cls.classId} className="glossy-v4-well rounded-2xl p-3.5 sm:p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        {cls.className}
                      </span>
                      <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                        {cls.activeCount}/{cls.capacity} siswa ({fillRate}%)
                      </span>
                    </div>
                    <div className="w-full h-3.5 rounded-full bg-slate-900/10 dark:bg-black/40 p-0.5 flex overflow-hidden">
                      {cls.maleCount > 0 && (
                        <div
                          className="h-full bg-gradient-to-r from-sky-500 to-cyan-400 rounded-l-full transition-all duration-300"
                          style={{ width: `${malePct}%` }}
                          title={`Laki-laki: ${cls.maleCount}`}
                        />
                      )}
                      {cls.femaleCount > 0 && (
                        <div
                          className={`h-full bg-gradient-to-r from-indigo-500 to-violet-400 transition-all duration-300 ${
                            cls.maleCount === 0 ? 'rounded-l-full' : ''
                          } rounded-r-full`}
                          style={{ width: `${femalePct}%` }}
                          title={`Perempuan: ${cls.femaleCount}`}
                        />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <span>L: {cls.maleCount} · P: {cls.femaleCount}</span>
                      <span>Tingkat {cls.gradeLevel}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {studentsByLevel.map((lvl) => {
              const pct = Math.round((lvl.activeCount / maxLevelStudents) * 100);
              return (
                <div key={lvl.level} className="glossy-v4-well rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-base text-slate-900 dark:text-white">
                      Tingkat {lvl.level}
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {lvl.classCount} kelas
                    </span>
                  </div>
                  <p className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {lvl.activeCount}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1.5">siswa</span>
                  </p>
                  <div className="w-full h-3 rounded-full bg-slate-900/10 dark:bg-black/40 p-0.5 overflow-hidden">
                    <div
                      className="h-full rounded-full glossy-v4-bar transition-all duration-300"
                      style={{ width: `${Math.max(lvl.activeCount > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    L: {lvl.maleCount} · P: {lvl.femaleCount} · Kap: {lvl.capacity}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Grafik 2: Grafik Kehadiran Siswa (Harian, Mingguan, Bulanan, Semester) */}
      <section className="glossy-v4-panel rounded-3xl p-5 sm:p-6 space-y-5" aria-label="Grafik Kehadiran Siswa">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 theme-accent-text shrink-0" />
              <span>Grafik Kehadiran Siswa</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Hari ini ({today}): <span className="font-mono font-semibold theme-accent-text">{displayAttendanceRate}</span> · Keseluruhan: {overallStats.presentRate}% ({overallStats.total} catatan)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl glossy-v4-well"
              role="tablist"
              aria-label="Periode grafik kehadiran"
            >
              {(
                [
                  { id: 'daily', label: 'Harian' },
                  { id: 'weekly', label: 'Mingguan' },
                  { id: 'monthly', label: 'Bulanan' },
                  { id: 'semester', label: 'Semester' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={attendancePeriod === tab.id}
                  onClick={() => {
                    setAttendancePeriod(tab.id);
                    setActiveAttKey(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    attendancePeriod === tab.id
                      ? 'btn-theme-primary'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter kelas untuk grafik kehadiran"
              value={attendanceClassFilter}
              onChange={(e) => {
                setAttendanceClassFilter(e.target.value);
                setActiveAttKey(null);
              }}
              className="px-3 py-2 rounded-xl glossy-v4-well text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="ALL">Semua Kelas</option>
              {db.classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Today quick status strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
          <div className="glossy-v4-well rounded-2xl p-3.5">
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Hadir (H+T)</p>
            <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1 tabular-nums">
              {todayStats.H + todayStats.T}
            </p>
          </div>
          <div className="glossy-v4-well rounded-2xl p-3.5">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Sakit (S)</p>
            <p className="font-mono text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
              {todayStats.S}
            </p>
          </div>
          <div className="glossy-v4-well rounded-2xl p-3.5">
            <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Izin (I)</p>
            <p className="font-mono text-xl sm:text-2xl font-bold text-sky-700 dark:text-sky-300 mt-1 tabular-nums">
              {todayStats.I}
            </p>
          </div>
          <div className="glossy-v4-well rounded-2xl p-3.5">
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">Alpa (A)</p>
            <p className="font-mono text-xl sm:text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1 tabular-nums">
              {todayStats.A}
            </p>
          </div>
          <div className="glossy-v4-well rounded-2xl p-3.5 col-span-2 sm:col-span-1">
            <p className="text-xs font-semibold theme-accent-text">Hadir Hari Ini</p>
            <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
              {todayStats.presentRate}%
            </p>
          </div>
        </div>

        {/* Multi-period Attendance Chart */}
        {attendanceSeries.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Belum ada data absensi untuk periode dan kelas yang dipilih.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="glossy-v4-well px-4 py-2 rounded-xl text-xs font-semibold theme-accent-text cursor-pointer"
            >
              Catat Absensi Sekarang
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Active Point Summary */}
            {selectedAttPoint && (
              <div className="glossy-v4-well rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">{selectedAttPoint.fullLabel}</span>
                  <span className="text-slate-500 dark:text-slate-400 ml-2 font-mono tabular-nums">
                    · {selectedAttPoint.total} rekaman
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">H: {selectedAttPoint.H}</span>
                  <span className="text-sky-600 dark:text-sky-400 font-semibold">T: {selectedAttPoint.T}</span>
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">S: {selectedAttPoint.S}</span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">I: {selectedAttPoint.I}</span>
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">A: {selectedAttPoint.A}</span>
                  <span className="font-bold theme-accent-text">{selectedAttPoint.presentRate}% Hadir</span>
                </div>
              </div>
            )}

            {/* Glossy Bar Chart Columns */}
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[300px] h-52 flex items-end gap-2 sm:gap-3.5 pt-4 px-1">
                {attendanceSeries.map((item) => {
                  const isSelected = selectedAttPoint?.key === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveAttKey(item.key)}
                      onMouseEnter={() => setActiveAttKey(item.key)}
                      className="flex-1 min-w-[40px] flex flex-col items-center gap-2 h-full justify-end group cursor-pointer focus-visible:outline-none"
                    >
                      <span className="text-[11px] sm:text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {item.presentRate}%
                      </span>
                      <div
                        className={`w-full max-w-[46px] glossy-v4-well rounded-xl h-32 p-1 flex items-end overflow-hidden transition-all ${
                          isSelected ? 'ring-2 ring-sky-400/70' : 'opacity-90 group-hover:opacity-100'
                        }`}
                      >
                        <div
                          className="w-full glossy-v4-bar-vertical rounded-lg transition-all duration-300"
                          style={{ height: `${Math.max(8, item.presentRate)}%` }}
                        />
                      </div>
                      <span className="text-[10px] sm:text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums truncate max-w-full">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Grafik 3: Grafik Nilai Siswa */}
      <section className="glossy-v4-panel rounded-3xl p-5 sm:p-6 space-y-5" aria-label="Grafik Nilai Siswa">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 theme-accent-text shrink-0" />
              <span>Grafik Nilai &amp; Ketuntasan Siswa</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
              Rata-rata: {gradeAnalytics.stats.average} · Tuntas KKM ({kkmScore}): {gradeAnalytics.stats.passRate}% · Tertinggi: {gradeAnalytics.stats.highest}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl glossy-v4-well"
              role="tablist"
              aria-label="Mode grafik nilai"
            >
              {(
                [
                  { id: 'subject', label: 'Per Mapel' },
                  { id: 'predicate', label: 'Predikat' },
                  { id: 'class', label: 'Per Kelas' },
                  { id: 'component', label: 'NH / PTS / PAS' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={gradeChartMode === tab.id}
                  onClick={() => setGradeChartMode(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    gradeChartMode === tab.id
                      ? 'btn-theme-primary'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter kelas untuk grafik nilai"
              value={gradeClassFilter}
              onChange={(e) => setGradeClassFilter(e.target.value)}
              className="px-3 py-2 rounded-xl glossy-v4-well text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="ALL">Semua Kelas</option>
              {db.classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {gradeAnalytics.stats.count === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Belum ada nilai yang diinput pada filter yang dipilih.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('grades')}
              className="glossy-v4-well px-4 py-2 rounded-xl text-xs font-semibold theme-accent-text cursor-pointer"
            >
              Input Penilaian Siswa
            </button>
          </div>
        ) : gradeChartMode === 'subject' ? (
          <div className="space-y-3.5">
            {gradeAnalytics.bySubject.map((item) => (
              <div key={item.subject} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {item.subject}
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                    Rata-rata {item.average} · Tuntas {item.passRate}%
                  </span>
                </div>
                <div className="relative w-full h-4 rounded-full glossy-v4-well p-0.5 overflow-hidden">
                  <div
                    className="h-full rounded-full glossy-v4-bar transition-all duration-300"
                    style={{ width: `${Math.min(100, item.average)}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-amber-400/90"
                    style={{ left: `${Math.min(100, kkmScore)}%` }}
                    title={`Batas KKM: ${kkmScore}`}
                  />
                </div>
              </div>
            ))}
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums pt-1">
              Garis vertikal kuning menandai batas KKM ({kkmScore}).
            </p>
          </div>
        ) : gradeChartMode === 'predicate' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 flex items-center justify-center">
              <div className="relative w-44 h-44 flex items-center justify-center">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" role="img" aria-label="Diagram distribusi predikat nilai">
                  <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="14" />
                  {(() => {
                    const colors: Record<'A' | 'B' | 'C' | 'D', string> = {
                      A: '#10b981',
                      B: '#38bdf8',
                      C: '#f59e0b',
                      D: '#f43f5e',
                    };
                    const circumference = 2 * Math.PI * 46;
                    let offsetAcc = 0;
                    return gradeAnalytics.predicateDistribution.map((item) => {
                      const dash = totalPredicates === 0 ? 0 : (item.count / totalPredicates) * circumference;
                      const el = (
                        <circle
                          key={item.predicate}
                          cx="60"
                          cy="60"
                          r="46"
                          fill="none"
                          stroke={colors[item.predicate]}
                          strokeWidth="14"
                          strokeDasharray={`${dash} ${circumference}`}
                          strokeDashoffset={-offsetAcc}
                          strokeLinecap="butt"
                        />
                      );
                      offsetAcc += dash;
                      return el;
                    });
                  })()}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {gradeAnalytics.stats.passRate}%
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tuntas KKM
                  </span>
                </div>
              </div>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 gap-3">
              {gradeAnalytics.predicateDistribution.map((p) => {
                const labelMap: Record<'A' | 'B' | 'C' | 'D', { desc: string; bar: string }> = {
                  A: { desc: 'Sangat Baik', bar: 'from-emerald-500 to-teal-400' },
                  B: { desc: 'Baik', bar: 'from-sky-500 to-blue-400' },
                  C: { desc: 'Cukup', bar: 'from-amber-500 to-orange-400' },
                  D: { desc: 'Perlu Bimbingan', bar: 'from-rose-500 to-red-400' },
                };
                return (
                  <div key={p.predicate} className="glossy-v4-well rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                        Predikat {p.predicate}
                      </span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {p.percentage}%
                      </span>
                    </div>
                    <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {p.count}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">nilai</span>
                    </p>
                    <div className="w-full h-2 rounded-full bg-slate-900/10 dark:bg-black/40 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${labelMap[p.predicate].bar}`}
                        style={{ width: `${Math.max(p.count > 0 ? 6 : 0, p.percentage)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{labelMap[p.predicate].desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : gradeChartMode === 'class' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {gradeAnalytics.byClass.map((cls) => (
              <div key={cls.classId} className="glossy-v4-well rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white truncate">{cls.className}</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {cls.count} nilai · Tuntas {cls.passRate}%
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Rata-rata Nilai</span>
                  <span className="font-mono text-xl font-bold theme-accent-text tabular-nums">{cls.average}</span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-900/10 dark:bg-black/40 p-0.5 overflow-hidden">
                  <div
                    className="h-full rounded-full glossy-v4-bar transition-all duration-300"
                    style={{ width: `${Math.min(100, cls.average)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-sky-500 inline-block" />
                <span>Rata-rata Harian (NH)</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-indigo-500 inline-block" />
                <span>PTS</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
                <span>PAS / ASAS</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {gradeAnalytics.bySubject.map((item) => (
                <div key={item.subject} className="glossy-v4-well rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">{item.subject}</span>
                    <span className="font-mono theme-accent-text font-semibold tabular-nums">Akhir: {item.average}</span>
                  </div>
                  {[
                    { label: 'NH', val: item.dailyAvg, cls: 'from-sky-500 to-cyan-400' },
                    { label: 'PTS', val: item.ptsAvg, cls: 'from-indigo-500 to-violet-400' },
                    { label: 'PAS', val: item.pasAvg, cls: 'from-emerald-500 to-teal-400' },
                  ].map((comp) => (
                    <div key={comp.label} className="flex items-center gap-2.5 text-xs">
                      <span className="w-8 font-mono text-slate-500 dark:text-slate-400 shrink-0">{comp.label}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-slate-900/10 dark:bg-black/40 overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${comp.cls} transition-all duration-300`}
                          style={{ width: `${Math.min(100, comp.val)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {comp.val}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Quick Access Menu */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Akses Cepat Menu Aplikasi
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {quickMenus.length} modul tersedia
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-3.5">
          {quickMenus.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="glossy-v4-tile rounded-2xl p-3.5 sm:p-4 text-left group cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="w-10 h-10 rounded-xl theme-icon-badge flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 theme-accent-text transition-opacity" />
              </div>
              <div>
                <p className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">{item.label}</p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{item.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Activity & Notifications Split */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        <div className="glossy-v4-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 theme-accent-text" />
              <span>Aktivitas Terbaru</span>
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {Math.min(6, db.activityLogs.length)} catatan
            </span>
          </div>
          {db.activityLogs.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Belum ada aktivitas yang tercatat.
            </p>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/10">
              {db.activityLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{log.action}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {log.actorName} · {log.module}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                    {new Date(log.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glossy-v4-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Bell className="w-5 h-5 theme-accent-text" />
              <span>Notifikasi Sistem ({unreadCount})</span>
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkNotificationsRead}
                className="text-xs font-semibold theme-accent-text hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Tandai Dibaca</span>
              </button>
            )}
          </div>
          {db.notifications.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Tidak ada notifikasi baru saat ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/10">
              {db.notifications.slice(0, 6).map((notif) => (
                <div
                  key={notif.id}
                  className={`py-3.5 transition-opacity ${notif.read ? 'opacity-65' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{notif.title}</p>
                    {!notif.read && (
                      <span className="text-[11px] font-semibold theme-accent-text shrink-0">
                        Baru
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{notif.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
