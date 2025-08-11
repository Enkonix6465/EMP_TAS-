import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
} from "recharts";
import { useAuthStore } from "../store/authStore";
import {
  BarChart3,
  Target,
  CheckCircle,
  Clock,
  TrendingUp,
  Award,
  Activity,
  User,
  ArrowUp,
  RefreshCw,
} from "lucide-react";

const CustomTooltip = ({ performanceData, children }) => {
  const [show, setShow] = useState(false);

  console.log("Tooltip performanceData:", performanceData);

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <div className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-2 w-[280px] whitespace-pre-line text-xs p-3 bg-white dark:bg-gray-800 shadow-xl rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="font-medium mb-2 text-gray-900 dark:text-white">
            ⭐ Performance Score Breakdown
          </div>
          <div className="space-y-1 text-gray-800 dark:text-gray-300">
            <p>
              🟦 <strong>Productivity Score:</strong>{" "}
              {performanceData?.productivityScore ?? "0"} / 100
            </p>
            <p>
              🟩 <strong>Completion Rate:</strong>{" "}
              {performanceData?.completionRate?.toFixed(1) ?? "0.0"}% / 100%
            </p>
            <p>
              🟨 <strong>On-Time Delivery:</strong>{" "}
              {performanceData?.onTimeRate?.toFixed(1) ?? "0.0"}% / 100%
            </p>
            <p>
              🟪 <strong>Review Score:</strong>{" "}
              {performanceData?.reviewScore ?? "0"} / 100
            </p>
            <p>
              🔵 <strong>HR Score:</strong>{" "}
              {performanceData?.hrFeedbackScore !== undefined
                ? Number(performanceData.hrFeedbackScore).toFixed(1)
                : "0.0"}{" "}
              / 100
            </p>
          </div>
          <hr className="my-2" />
          <p className="font-bold text-gray-900 dark:text-white">
            🏁 Final Score: {performanceData?.totalPerformanceScore ?? "0"}% /
            100%
          </p>
        </div>
      )}
    </div>
  );
};

export default function EmployeePerformancePage() {
  const { user } = useAuthStore();

  const [tasks, setTasks] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isSelfOnly, setIsSelfOnly] = useState(true);

  const [employees, setEmployees] = useState([]);
  const [groupedEmployees, setGroupedEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noTeam, setNoTeam] = useState(false);

  const [performanceData, setPerformanceData] = useState({});
  const [monthChartData, setMonthChartData] = useState([]);
  const [dateChartData, setDateChartData] = useState([]);
  console.log("👤 Current user from store:", user);

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log("🔥 useEffect triggered");
        console.log("👤 Current user:", user);

        if (!user?.uid) {
          console.warn("⚠ User UID not available yet");
          setLoading(false);
          return;
        }

        const teamsSnap = await getDocs(collection(db, "teams"));

        if (teamsSnap.empty) {
          console.warn("❌ No teams found for this user");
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

        const flatEmployees = grouped.flatMap((g) => g.members);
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

    let penalty = perf.reassigned * 0.5;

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
      <div className="h-screen flex justify-center items-center bg-gradient-to-br from-cyan-50 via-orange-50 to-cyan-100 dark:bg-gradient-to-br dark:from-purple-900/20 dark:via-purple-800/30 dark:to-purple-900/20">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 dark:border-blue-400 dark:border-t-blue-300 mx-auto mb-4"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <p className="text-gray-600 dark:text-gray-300 font-medium">Loading performance data...</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Analyzing your metrics
          </p>
        </div>
      </div>
    );
  }

  if (noTeam) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-orange-50 to-cyan-100 dark:bg-gradient-to-br dark:from-purple-900/20 dark:via-purple-800/30 dark:to-purple-900/20 flex items-center justify-center">
        <div className="text-center liquid-glass-card">
          <User className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-300 text-lg font-semibold">
            You are not a team leader.
          </p>
          <p className="text-gray-500 dark:text-gray-400 mt-2">
            Performance metrics are only available for team members.
          </p>
        </div>
      </div>
    );
  }

  const SummaryCard = ({ label, value, color = "blue", tooltip, icon: Icon }) => {
    const colorMap = {
      blue: "text-cyan-600 dark:text-cyan-400",
      green: "text-green-600 dark:text-green-400",
      yellow: "text-orange-600 dark:text-orange-400",
      purple: "text-purple-600 dark:text-purple-400",
    };

    const bgColorMap = {
      blue: "bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-900/30 dark:to-blue-900/30",
      green: "bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30",
      yellow: "bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/30 dark:to-amber-900/30",
      purple: "bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/30 dark:to-indigo-900/30",
    };

    const borderColorMap = {
      blue: "border-cyan-200 dark:border-cyan-500/30",
      green: "border-green-200 dark:border-green-500/30",
      yellow: "border-orange-200 dark:border-orange-500/30",
      purple: "border-purple-200 dark:border-purple-500/30",
    };

    return (
      <motion.div
        whileHover={{ y: -5, scale: 1.02 }}
        className={`relative group ${bgColorMap[color]} rounded-xl border-2 ${borderColorMap[color]} p-4 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm cursor-default`}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</p>
            <p className={`text-2xl font-bold ${colorMap[color]} mt-1`}>{value}</p>
          </div>
          {Icon && (
            <div className="p-3 rounded-xl bg-white/50 dark:bg-black/20 border border-white/30 dark:border-gray-700/30">
              <Icon className={`h-6 w-6 ${colorMap[color]}`} />
            </div>
          )}
        </div>
        {tooltip && (
          <div className="absolute z-10 hidden group-hover:block bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl rounded-lg p-3 text-xs text-gray-600 dark:text-gray-300 w-48 mt-2 left-0">
            {tooltip}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-orange-50 to-cyan-100 dark:bg-gradient-to-br dark:from-purple-900/20 dark:via-purple-800/30 dark:to-purple-900/20 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center space-x-4">
            <motion.div
              whileHover={{ scale: 1.05, rotate: 5 }}
              className="p-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-orange-500 dark:from-purple-500 dark:to-purple-600 shadow-lg"
            >
              <BarChart3 className="h-8 w-8 text-white" />
            </motion.div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Performance Dashboard
              </h1>
              <p className="text-gray-600 dark:text-gray-400 flex items-center">
                <Activity className="h-4 w-4 mr-2" />
                Track your productivity and achievements
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center space-x-2 px-4 py-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg"
            >
              <Award className="h-5 w-5 text-green-500" />
              <span className="font-semibold text-gray-900 dark:text-white">
                {performanceData.totalPerformanceScore || 0}% Score
              </span>
            </motion.div>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => window.location.reload()}
              className="p-3 bg-gradient-to-r from-cyan-500 to-orange-500 dark:from-purple-600 dark:to-purple-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <RefreshCw className="h-5 w-5" />
            </motion.button>
          </div>
        </motion.div>

        {/* Employee Profile Section */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Employee Info */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="liquid-glass-card"
          >
            <div className="flex items-center mb-4">
              <User className="h-6 w-6 text-blue-500 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Your Profile
              </h3>
            </div>
            {selectedEmployee ? (
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="font-semibold text-gray-800 dark:text-white text-lg">
                  {selectedEmployee.name}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {selectedEmployee.department}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                  You can only view your performance metrics.
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">Loading your profile...</p>
            )}
          </motion.div>

          {/* Performance Summary Cards */}
          <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard
              label="Tasks Assigned"
              value={performanceData.total || 0}
              color="blue"
              icon={Target}
              tooltip="Total number of tasks assigned to you."
            />
            <SummaryCard
              label="Tasks Completed"
              value={performanceData.completed || 0}
              color="green"
              icon={CheckCircle}
              tooltip="Total tasks you have completed successfully."
            />
            <SummaryCard
              label="Reassigned"
              value={performanceData.reassigned || 0}
              color="yellow"
              icon={Clock}
              tooltip="Total times tasks were reassigned."
            />
            <CustomTooltip performanceData={performanceData}>
              <SummaryCard
                label="Performance Score"
                value={`${performanceData.totalPerformanceScore || 0}%`}
                color="purple"
                icon={Award}
              />
            </CustomTooltip>
          </div>
        </div>

        {/* Performance Metrics Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Completion Progress */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="liquid-glass-card"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Completion Progress
              </h3>
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-green-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Current Rate
                </span>
              </div>
            </div>
            
            <div className="space-y-6">
              {/* Completion Rate */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Task Completion
                  </span>
                  <span className="text-sm font-bold text-green-600 dark:text-green-400">
                    {performanceData.completionRate?.toFixed(1) || 0}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${performanceData.completionRate || 0}%` }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full shadow-lg"
                  />
                </div>
              </div>

              {/* On-time Delivery */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    On-time Delivery
                  </span>
                  <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                    {performanceData.onTimeRate?.toFixed(1) || 0}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${performanceData.onTimeRate || 0}%` }}
                    transition={{ duration: 1.5, ease: "easeOut", delay: 0.3 }}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full shadow-lg"
                  />
                </div>
              </div>

              {/* Productivity Score */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Productivity Score
                  </span>
                  <span className="text-sm font-bold text-orange-600 dark:text-orange-400">
                    {performanceData.productivityScore || 0}/100
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${performanceData.productivityScore || 0}%` }}
                    transition={{ duration: 1.5, ease: "easeOut", delay: 0.6 }}
                    className="bg-gradient-to-r from-orange-500 to-orange-600 h-3 rounded-full shadow-lg"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Charts Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="liquid-glass-card"
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Monthly Performance Trend
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={monthChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="Completed" fill="#10b981" />
                <Bar dataKey="Reassigned" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        {/* Daily Performance Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="liquid-glass-card"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Daily Performance Analysis
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dateChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="Completed" stroke="#3b82f6" strokeWidth={3} />
              <Line type="monotone" dataKey="Reassigned" stroke="#f59e0b" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Detailed Task Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="liquid-glass-card"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Task Performance Details
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-600 dark:text-gray-300">Ticket ID</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600 dark:text-gray-300">Title</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600 dark:text-gray-300">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600 dark:text-gray-300">Due Date</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600 dark:text-gray-300">Productivity</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600 dark:text-gray-300">Review Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-800/30">
                {tasks
                  .filter((t) => t.assigned_to === selectedEmployee?.id)
                  .map((task) => (
                    <tr key={task.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                        {task.id.slice(-6)}
                      </td>
                      <td className="px-4 py-3 text-gray-900 dark:text-white max-w-48 truncate">
                        {task.title}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-3 py-1 text-xs font-medium rounded-full ${
                          task.progress_status === "completed"
                            ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                            : task.progress_status === "in_progress"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                        }`}>
                          {task.progress_status || "pending"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {task.due_date
                          ? new Date(task.due_date).toLocaleDateString()
                          : "No due date"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                          {(() => {
                            const assignedAt = task.created_at?.toDate?.();
                            const dueAt = new Date(task.due_date);
                            const completedAt = task.progress_updated_at?.toDate?.();
                            
                            if (!assignedAt || !dueAt || !completedAt) return "N/A";
                            
                            const totalTime = dueAt.getTime() - assignedAt.getTime();
                            const timeLeft = dueAt.getTime() - completedAt.getTime();
                            const timeOverdue = completedAt.getTime() - dueAt.getTime();
                            
                            if (completedAt <= dueAt) {
                              const leftRatio = timeLeft / totalTime;
                              if (leftRatio >= 0.5) return "100%";
                              if (leftRatio >= 0 && leftRatio < 0.1) return "70%";
                              return "60%";
                            } else {
                              const overdueRatio = timeOverdue / totalTime;
                              if (overdueRatio <= 0.1) return "50%";
                              if (overdueRatio <= 0.5) return "30%";
                              return "10%";
                            }
                          })()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {task.reviewpoints || "No review"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
