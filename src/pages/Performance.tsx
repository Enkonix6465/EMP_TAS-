import React, { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  where,
} from "firebase/firestore";

import { db } from "../lib/firebase";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
  BarChart,
  Bar,
  Area,
  AreaChart,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useAuthStore } from "../store/authStore";
import {
  TrendingUp,
  Target,
  CheckCircle,
  Clock,
  AlertTriangle,
  Award,
  BarChart3,
  Activity,
  Star,
  ArrowUp,
  ArrowDown,
  Users,
  Briefcase,
  Zap,
  RefreshCw,
  Trophy,
  Calendar,
  Timer,
  Brain,
  Sparkles,
  Medal,
  ChevronRight,
  Eye,
} from "lucide-react";

const CustomTooltip = ({ performanceData, children }) => {
  const [show, setShow] = useState(false);

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <div className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-2 w-[350px] p-6 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-2xl shadow-2xl">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-blue-600 dark:bg-blue-500 rounded-full flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-800 dark:text-white text-lg">Performance Breakdown</span>
          </div>
          <div className="space-y-3 text-gray-700 dark:text-gray-300">
            <div className="flex items-center justify-between p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="font-medium">Productivity Score</span>
              </div>
              <span className="font-bold text-blue-600 dark:text-blue-400">{performanceData?.productivityScore ?? "0"}/100</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span className="font-medium">Completion Rate</span>
              </div>
              <span className="font-bold text-green-600 dark:text-green-400">{performanceData?.completionRate?.toFixed(1) ?? "0.0"}%</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span className="font-medium">On-Time Delivery</span>
              </div>
              <span className="font-bold text-amber-600 dark:text-amber-400">{performanceData?.onTimeRate?.toFixed(1) ?? "0.0"}%</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span className="font-medium">Review Score</span>
              </div>
              <span className="font-bold text-purple-600 dark:text-purple-400">{performanceData?.reviewScore ?? "0"}/100</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="font-medium">HR Score</span>
              </div>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {performanceData?.hrFeedbackScore !== undefined
                  ? Number(performanceData.hrFeedbackScore).toFixed(1)
                  : "0.0"}/100
              </span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
            <div className="flex items-center justify-between p-3 bg-blue-600 dark:bg-blue-500 rounded-lg text-white">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5" />
                <span className="font-bold">Final Score</span>
              </div>
              <span className="text-xl font-bold">{performanceData?.totalPerformanceScore ?? "0"}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function EmployeePerformancePage() {
  const { user } = useAuthStore();

  const [tasks, setTasks] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [groupedEmployees, setGroupedEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noTeam, setNoTeam] = useState(false);
  const [performanceData, setPerformanceData] = useState({});
  const [monthChartData, setMonthChartData] = useState([]);
  const [dateChartData, setDateChartData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!user?.uid) {
          setLoading(false);
          return;
        }

        const teamsSnap = await getDocs(collection(db, "teams"));

        if (teamsSnap.empty) {
          setEmployees([]);
          setGroupedEmployees([]);
          setNoTeam(true);
          setLoading(false);
          return;
        }

        const empSnap = await getDocs(collection(db, "employees"));
        const allEmployees = empSnap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const grouped = teamsSnap.docs.map((teamDoc) => {
          const teamData = teamDoc.data();
          const memberIds = teamData.members || [];

          const members = allEmployees.filter((emp) =>
            memberIds.includes(emp.id)
          );

          const lead = allEmployees.find(
            (emp) => emp.id === teamData.created_by
          );

          return {
            teamId: teamDoc.id,
            teamName: teamData.teamName || "Unnamed Team",
            teamLead: lead?.name || "Unknown Lead",
            members,
          };
        });

        setGroupedEmployees(grouped);
        setEmployees(allEmployees);
        const loggedInEmployee = allEmployees.find(
          (emp) => emp.id === user.uid
        );
        setSelectedEmployee(loggedInEmployee);

        const taskSnap = await getDocs(collection(db, "tasks"));
        const tasksData = taskSnap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setTasks(tasksData);
      } catch (error) {
        console.error("❌ Error loading data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user?.uid]);

  useEffect(() => {
    if (!selectedEmployee || tasks.length === 0) return;

    const empTasks = tasks.filter(
      (task) => task.assigned_to === selectedEmployee.id
    );

    const perf = {
      total: empTasks.length,
      completed: 0,
      onTime: 0,
      reassigned: 0,
    };

    const dateMap = {};
    const monthMap = {};

    empTasks.forEach((task) => {
      const {
        progress_status,
        due_date,
        progress_updated_at,
        reassign_history = [],
      } = task;

      const completeDate = progress_updated_at?.toDate?.() || new Date();
      const dateKey = completeDate.toISOString().split("T")[0];
      const monthKey = completeDate.toISOString().slice(0, 7);

      if (!monthMap[monthKey])
        monthMap[monthKey] = { Completed: 0, Reassigned: 0 };
      if (!dateMap[dateKey]) dateMap[dateKey] = { Completed: 0, Reassigned: 0 };

      if (progress_status === "completed") {
        perf.completed++;

        const due = new Date(due_date);
        if (completeDate <= due) {
          perf.onTime++;
        }

        dateMap[dateKey].Completed++;
        monthMap[monthKey].Completed++;
      }

      if (reassign_history.length > 0) {
        const count = reassign_history.length;
        perf.reassigned += count;
        dateMap[dateKey].Reassigned += count;
        monthMap[monthKey].Reassigned += count;
      }
    });

    const completionRate = (perf.completed / perf.total) * 100 || 0;
    const onTimeRate =
      perf.completed > 0 ? (perf.onTime / perf.completed) * 100 : 0;

    const team = groupedEmployees.find((g) =>
      g.members.some((m) => m.id === selectedEmployee.id)
    );

    const peerMembers =
      team?.members?.filter((m) => m.id !== selectedEmployee.id) || [];
    const peerTasks = tasks.filter((t) =>
      peerMembers.some((m) => m.id === t.assigned_to)
    );

    const avgWorkload =
      peerMembers.length > 0 ? peerTasks.length / peerMembers.length : 0;

    const empReviews = empTasks
      .map((t) => t.reviewpoints)
      .filter((p) => typeof p === "number");

    const avgReviewScore =
      empReviews.length > 0
        ? empReviews.reduce((a, b) => a + b, 0) / empReviews.length
        : 0;

    const empProductivity = empTasks
      .map((task) => {
        const assignedAt = task.created_at?.toDate?.();
        const dueAt = new Date(task.due_date);
        const completedAt = task.progress_updated_at?.toDate?.();

        if (!assignedAt || !dueAt || !completedAt) return null;

        const totalTime = dueAt.getTime() - assignedAt.getTime();
        const timeLeft = dueAt.getTime() - completedAt.getTime();
        const timeOverdue = completedAt.getTime() - dueAt.getTime();

        if (completedAt <= dueAt) {
          const leftRatio = timeLeft / totalTime;
          if (leftRatio >= 0.5) return 100;
          if (leftRatio >= 0 && leftRatio < 0.1) return 70;
          return 60;
        } else {
          const overdueRatio = timeOverdue / totalTime;
          if (overdueRatio <= 0.1) return 50;
          if (overdueRatio <= 0.5) return 30;
          return 10;
        }
      })
      .filter((s) => s !== null);

    const avgProductivityScore =
      empProductivity.length > 0
        ? empProductivity.reduce((a, b) => a + b, 0) / empProductivity.length
        : 0;

    const fetchHRFeedbackAndCalculate = async () => {
      const empId = selectedEmployee.id;
      const today = new Date();
      const dateKey = today.toISOString().split("T")[0];
      const feedbackDocId = `${empId}_${dateKey}`;

      let hrFeedbackScore = 0;

      try {
        const hrDocRef = doc(db, "HR_feedback", feedbackDocId);
        const hrDocSnap = await getDoc(hrDocRef);
        if (hrDocSnap.exists()) {
          const data = hrDocSnap.data();
          if (typeof data.score === "number") {
            hrFeedbackScore = data.score;
          }
        }
      } catch (error) {
        console.error("Failed to fetch HR feedback:", error);
      }

      const hrWeighted = hrFeedbackScore * 0.1;

      const totalPerformanceScore = Math.max(
        (
          avgProductivityScore * 0.2 +
          completionRate * 0.25 +
          onTimeRate * 0.25 +
          avgReviewScore * 0.2 +
          hrWeighted
        ).toFixed(2),
        0
      );

      setPerformanceData({
        ...perf,
        completionRate,
        onTimeRate,
        workloadComparison: {
          employee: perf.total,
          average: avgWorkload.toFixed(1),
        },
        reviewScore: avgReviewScore.toFixed(1),
        productivityScore: avgProductivityScore.toFixed(1),
        hrFeedbackScore: hrFeedbackScore.toFixed(1),
        totalPerformanceScore,
      });

      const dateData = Object.entries(dateMap).map(([date, val]) => ({
        date,
        ...val,
      }));

      const monthData = Object.entries(monthMap).map(([month, val]) => ({
        month,
        ...val,
      }));

      setDateChartData(dateData);
      setMonthChartData(monthData);
    };

    fetchHRFeedbackAndCalculate();
  }, [selectedEmployee, tasks, groupedEmployees]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 bg-blue-600 dark:bg-blue-500 rounded-full animate-pulse"></div>
            <div className="absolute inset-0 w-20 h-20 bg-blue-600 dark:bg-blue-500 rounded-full animate-ping opacity-75"></div>
            <div className="absolute inset-2 w-16 h-16 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center">
              <Activity className="w-8 h-8 text-blue-600 dark:text-blue-400 animate-bounce" />
            </div>
          </div>
          <p className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">
            Loading your performance data...
          </p>
          <div className="mt-2 flex items-center justify-center gap-1">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-blue-700 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (noTeam) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="w-24 h-24 bg-gray-500 dark:bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="w-12 h-12 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">No Team Access</h2>
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            You are not currently assigned to any team. Please contact your administrator for team access.
          </p>
        </div>
      </div>
    );
  }

  const StatCard = ({ label, value, color = "blue", tooltip, icon: Icon, trend, change }) => {
    const colorSchemes = {
      blue: {
        bg: "bg-blue-50 dark:bg-blue-900/20",
        border: "border-blue-200 dark:border-blue-800",
        text: "text-blue-700 dark:text-blue-300",
        icon: "bg-blue-600 dark:bg-blue-500",
        accent: "text-blue-600 dark:text-blue-400"
      },
      green: {
        bg: "bg-green-50 dark:bg-green-900/20",
        border: "border-green-200 dark:border-green-800",
        text: "text-green-700 dark:text-green-300",
        icon: "bg-green-600 dark:bg-green-500",
        accent: "text-green-600 dark:text-green-400"
      },
      yellow: {
        bg: "bg-amber-50 dark:bg-amber-900/20",
        border: "border-amber-200 dark:border-amber-800",
        text: "text-amber-700 dark:text-amber-300",
        icon: "bg-amber-600 dark:bg-amber-500",
        accent: "text-amber-600 dark:text-amber-400"
      },
      purple: {
        bg: "bg-purple-50 dark:bg-purple-900/20",
        border: "border-purple-200 dark:border-purple-800",
        text: "text-purple-700 dark:text-purple-300",
        icon: "bg-purple-600 dark:bg-purple-500",
        accent: "text-purple-600 dark:text-purple-400"
      }
    };

    const scheme = colorSchemes[color];

    return (
      <div className="group relative">
        <div className={`${scheme.bg} ${scheme.border} border-2 rounded-2xl p-6 cursor-default transition-all duration-300 hover:shadow-lg hover:scale-105 hover:-translate-y-1 bg-white dark:bg-gray-800`}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <div className={`${scheme.icon} p-2 rounded-xl shadow-lg`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <p className={`text-sm font-medium ${scheme.text}`}>{label}</p>
              </div>
              <p className={`text-2xl font-bold ${scheme.accent} mb-2`}>{value}</p>
              {trend && change && (
                <div className="flex items-center gap-1">
                  {trend === "up" ? (
                    <ArrowUp className="w-4 h-4 text-green-500" />
                  ) : (
                    <ArrowDown className="w-4 h-4 text-red-500" />
                  )}
                  <span className={`text-sm font-medium ${trend === "up" ? "text-green-500" : "text-red-500"}`}>
                    {change}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">vs last month</span>
                </div>
              )}
            </div>
          </div>
        </div>
        {tooltip && (
          <div className="absolute z-20 invisible group-hover:visible bg-gray-900 dark:bg-gray-800 text-white text-sm rounded-lg p-3 bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 shadow-xl">
            {tooltip}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900 dark:border-t-gray-800"></div>
          </div>
        )}
      </div>
    );
  };

  const getPerformanceLevel = (score) => {
    if (score >= 90) return { label: "Exceptional", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/20" };
    if (score >= 80) return { label: "Excellent", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/20" };
    if (score >= 70) return { label: "Good", color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-900/20" };
    if (score >= 60) return { label: "Fair", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/20" };
    return { label: "Needs Improvement", color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/20" };
  };

  const performanceLevel = getPerformanceLevel(performanceData.totalPerformanceScore || 0);

  const pieData = [
    { name: 'Completed', value: performanceData.completed || 0, color: '#059669' },
    { name: 'Pending', value: (performanceData.total - performanceData.completed) || 0, color: '#6B7280' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="w-20 h-20 bg-blue-600 dark:bg-blue-500 rounded-2xl flex items-center justify-center shadow-2xl">
                  <span className="text-2xl font-bold text-white">
                    {selectedEmployee?.name?.charAt(0) || "U"}
                  </span>
                </div>
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white dark:border-gray-800 flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">
                  {selectedEmployee?.name || "Employee"}
                </h1>
                <p className="text-lg text-gray-600 dark:text-gray-400 mt-1">
                  {selectedEmployee?.department || "Department"}
                </p>
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium mt-2 ${performanceLevel.bg} ${performanceLevel.color}`}>
                  <Medal className="w-4 h-4" />
                  {performanceLevel.label}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Overall Performance</div>
              <div className="text-4xl font-bold text-blue-600 dark:text-blue-400">
                {performanceData.totalPerformanceScore || 0}%
              </div>
              <div className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400 mt-1">
                <TrendingUp className="w-4 h-4" />
                <span>+5.2% this month</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            label="Tasks Assigned"
            value={performanceData.total || 0}
            icon={Target}
            color="blue"
            tooltip="Total number of tasks assigned to you"
            trend="up"
            change="+12%"
          />
          <StatCard
            label="Tasks Completed"
            value={performanceData.completed || 0}
            icon={CheckCircle}
            color="green"
            tooltip="Total tasks you have completed"
            trend="up"
            change="+8%"
          />
          <StatCard
            label="Reassigned Tasks"
            value={performanceData.reassigned || 0}
            icon={RefreshCw}
            color="yellow"
            tooltip="Number of tasks that were reassigned"
            trend="down"
            change="-3%"
          />
          <CustomTooltip performanceData={performanceData}>
            <StatCard
              label="Performance Score"
              value={`${performanceData.totalPerformanceScore || 0}%`}
              icon={Trophy}
              color="purple"
              tooltip="Your overall performance rating"
              trend="up"
              change="+5%"
            />
          </CustomTooltip>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Completion Overview */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-xl border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-green-600 dark:bg-green-500 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-white">Task Overview</h3>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Monthly Progress */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-xl border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-600 dark:bg-blue-500 rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-white">Monthly Task Summary</h3>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthChartData}>
                  <defs>
                    <linearGradient id="completedGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#059669" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="reassignedGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D97706" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#D97706" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" className="dark:stroke-gray-600" />
                  <XAxis dataKey="month" stroke="#6B7280" className="dark:stroke-gray-400" />
                  <YAxis stroke="#6B7280" className="dark:stroke-gray-400" />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      border: 'none',
                      borderRadius: '12px',
                      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)'
                    }}
                    labelStyle={{ color: '#374151' }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="Completed" stroke="#059669" fill="url(#completedGradient)" strokeWidth={3} />
                  <Area type="monotone" dataKey="Reassigned" stroke="#D97706" fill="url(#reassignedGradient)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Performance Trends */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-indigo-600 dark:bg-indigo-500 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 dark:text-white">Daily Performance Trends</h3>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dateChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" className="dark:stroke-gray-600" />
                <XAxis dataKey="date" stroke="#6B7280" className="dark:stroke-gray-400" />
                <YAxis stroke="#6B7280" className="dark:stroke-gray-400" />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)'
                  }}
                  labelStyle={{ color: '#374151' }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="Completed" 
                  stroke="#2563EB" 
                  strokeWidth={4}
                  dot={{ r: 6, fill: '#2563EB' }}
                  activeDot={{ r: 8, stroke: '#2563EB', strokeWidth: 2, fill: '#fff' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="Reassigned" 
                  stroke="#D97706" 
                  strokeWidth={4}
                  dot={{ r: 6, fill: '#D97706' }}
                  activeDot={{ r: 8, stroke: '#D97706', strokeWidth: 2, fill: '#fff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Details */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-700 dark:bg-gray-600 rounded-xl flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-white">Task Details</h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300">Task</th>
                  <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300">Status</th>
                  <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300">Due Date</th>
                  <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300">Progress</th>
                  <th className="text-left p-4 font-semibold text-gray-700 dark:text-gray-300">Review</th>
                </tr>
              </thead>
              <tbody>
                {tasks
                  .filter((t) => t.assigned_to === selectedEmployee?.id)
                  .slice(0, 5)
                  .map((task, index) => (
                    <tr key={task.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="p-4">
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{task.title || "Untitled"}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{task.ticket_id || "No ID"}</div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          task.progress_status === "completed"
                            ? "bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400"
                            : task.progress_status === "in_progress"
                            ? "bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-400"
                            : "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300"
                        }`}>
                          {task.progress_status || "pending"}
                        </span>
                      </td>
                      <td className="p-4 text-gray-600 dark:text-gray-400">
                        {task.due_date ? new Date(task.due_date).toLocaleDateString() : "No due date"}
                      </td>
                      <td className="p-4">
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${
                              task.progress_status === "completed" 
                                ? "bg-green-500" 
                                : task.progress_status === "in_progress"
                                ? "bg-blue-500"
                                : "bg-gray-400"
                            }`}
                            style={{ 
                              width: task.progress_status === "completed" 
                                ? "100%" 
                                : task.progress_status === "in_progress"
                                ? "60%"
                                : "0%"
                            }}
                          ></div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              className={`w-4 h-4 ${
                                i < (task.reviewpoints || 0) / 20 
                                  ? "text-yellow-400 fill-current" 
                                  : "text-gray-300 dark:text-gray-600"
                              }`} 
                            />
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
