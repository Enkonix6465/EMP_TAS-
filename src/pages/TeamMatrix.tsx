import React, { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  where,
  // ... other imports if needed
} from "firebase/firestore";

import { db } from "../lib/firebase";
import { safeGetCollection, safeFirebaseOperation } from "../lib/firebaseUtils";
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

// Mock data functions for fallback when Firebase is unavailable
const getMockEmployees = () => [
  {
    id: "emp-1",
    name: "John Doe",
    email: "john.doe@company.com",
    department: "Engineering",
    role: "Senior Developer"
  },
  {
    id: "emp-2",
    name: "Jane Smith",
    email: "jane.smith@company.com",
    department: "Design",
    role: "UI/UX Designer"
  },
  {
    id: "emp-3",
    name: "Mike Johnson",
    email: "mike.johnson@company.com",
    department: "Engineering",
    role: "Frontend Developer"
  }
];

const getMockTeams = () => [
  {
    teamId: "team-1",
    teamName: "Development Team Alpha",
    teamLead: "John Doe",
    members: getMockEmployees()
  }
];

const getMockTasks = () => [
  {
    id: "task-1",
    title: "Homepage Design Mockup",
    description: "Create wireframes and high-fidelity mockups for the new homepage",
    assigned_to: "emp-1",
    due_date: "2024-02-15",
    created_at: { toDate: () => new Date('2024-01-15') },
    progress_status: "completed",
    status: "completed",
    reviewpoints: 85,
    comments: [{ text: "Great work on the design!", timestamp: Date.now() }],
    progress_updated_at: { toDate: () => new Date('2024-02-10') },
    reassign_history: []
  },
  {
    id: "task-2",
    title: "API Integration Setup",
    description: "Set up backend API endpoints for user authentication",
    assigned_to: "emp-2",
    due_date: "2024-02-20",
    created_at: { toDate: () => new Date('2024-01-20') },
    progress_status: "in_progress",
    status: "in_progress",
    reviewpoints: 70,
    comments: [],
    progress_updated_at: { toDate: () => new Date('2024-02-05') },
    reassign_history: []
  }
];
const CustomTooltip = ({ performanceData, children }) => {
  const [show, setShow] = useState(false);

  console.log("Tooltip performanceData:", performanceData); // Debugging

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <div className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-2 w-[320px] whitespace-pre-line text-sm p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-purple-400 rounded-xl shadow-xl">
          <div className="font-semibold mb-2">
            ⭐️ Performance Score Breakdown
          </div>
          <div className="space-y-1 text-gray-800 dark:text-gray-200">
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
              ���� <strong>Review Score:</strong>{" "}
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
  const { user } = useAuthStore(); // ✅ Move this here

  const [tasks, setTasks] = useState([]);
  //const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [groupedEmployees, setGroupedEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noTeam, setNoTeam] = useState(false);
  const [teamTasks, setTeamTasks] = useState({});

  //const [selectedEmployee, setSelectedEmployee] = useState(null);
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
          console.warn("⚠️ User UID not available yet");
          setLoading(false);
          return;
        }

        // Add connection timeout and retry logic
        const fetchWithTimeout = (promise: Promise<any>, timeout: number = 10000) => {
          return Promise.race([
            promise,
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Connection timeout')), timeout)
            )
          ]);
        };

        let teamsSnap;
        try {
          teamsSnap = await fetchWithTimeout(
            getDocs(query(collection(db, "teams"), where("created_by", "==", user.uid)))
          );
        } catch (fetchError: any) {
          console.error("❌ Firebase connection failed:", fetchError);
          // Use mock data as fallback
          setEmployees(getMockEmployees());
          setGroupedEmployees(getMockTeams());
          setLoading(false);
          return;
        }

        if (teamsSnap.empty) {
          console.warn("❌ No teams found for this user");
          setEmployees([]);
          setGroupedEmployees([]);
          setNoTeam(true);
          setLoading(false);
          return;
        }

        let empSnap;
        try {
          empSnap = await fetchWithTimeout(getDocs(collection(db, "employees")));
        } catch (fetchError: any) {
          console.error("❌ Failed to fetch employees:", fetchError);
          // Use mock employees as fallback
          setEmployees(getMockEmployees());
          setGroupedEmployees(getMockTeams());
          setLoading(false);
          return;
        }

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
        // 🔢 Fetch task count per team
        const tasksSnap = await getDocs(collection(db, "tasks"));
        const allTasks = tasksSnap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const taskCounts = {};

        grouped.forEach((team) => {
          const taskCount = allTasks.filter(
            (task) => task.teamId === team.teamId
          ).length;
          taskCounts[team.teamId] = taskCount;
        });

        setTeamTasks(taskCounts);

        const flatEmployees = grouped.flatMap((g) => g.members);
        setEmployees(allEmployees); // 🔁 Use full list for lookups

        let taskSnap;
        try {
          taskSnap = await fetchWithTimeout(getDocs(collection(db, "tasks")));
          const tasksData = taskSnap.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setTasks(tasksData);
        } catch (fetchError: any) {
          console.error("❌ Failed to fetch tasks:", fetchError);
          // Use mock tasks as fallback
          setTasks(getMockTasks());
        }
      } catch (error: any) {
        console.error("❌ Error loading data:", error);
        // Use mock data as final fallback
        setEmployees(getMockEmployees());
        setGroupedEmployees(getMockTeams());
        setTasks(getMockTasks());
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

    let penalty = perf.reassigned * 0.5; // 🔁 Each reassigned task deducts 0.5%

    // 👇 Move reviewScore calculation here
    const empReviews = empTasks
      .map((t) => t.reviewpoints)
      .filter((p) => typeof p === "number");

    const avgReviewScore =
      empReviews.length > 0
        ? empReviews.reduce((a, b) => a + b, 0) / empReviews.length
        : 0;

    // 👇 Move productivity calculation here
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

    // ✅ Now safe to use these in score calculation
    const fetchHRFeedbackAndCalculate = async () => {
      const empId = selectedEmployee.id;
      const today = new Date();
      const dateKey = today.toISOString().split("T")[0]; // YYYY-MM-DD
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
        hrFeedbackScore: hrFeedbackScore.toFixed(1), // important for tooltip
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
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <svg
            className="animate-spin h-10 w-10 text-blue-500 mx-auto mb-4"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8H4z"
            />
          </svg>
          <p className="text-gray-600 font-medium">Loading data...</p>
        </div>
      </div>
    );
  }

  if (noTeam) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-gray-600 text-lg font-semibold">
          You are not a team leader.
        </p>
      </div>
    );
  }
  const SummaryCard = ({ label, value, color = "blue", tooltip }) => {
    const colorMap = {
      blue: "text-blue-600",
      green: "text-green-600",
      yellow: "text-yellow-600",
    };

    return (
      <div className="relative group">
        <div className="bg-gray-50 dark:bg-gray-700 rounded-xl shadow-md p-4 border border-gray-200 dark:border-purple-400 cursor-default hover:shadow-lg transition-all duration-300">
          <p className="text-sm text-gray-700 dark:text-gray-300">{label}</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
        {tooltip && (
          <div className="absolute z-10 hidden group-hover:block bg-white dark:bg-gray-800 border border-gray-200 dark:border-purple-400 shadow-xl rounded-lg p-3 text-xs text-gray-800 dark:text-gray-200 w-64 mt-2">
            {tooltip}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 p-6 min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Enhanced Employee List */}
        <div className="col-span-1 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-purple-500 shadow-lg p-6 overflow-y-auto h-[85vh]">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            👥 Team Members
          </h2>
          <div className="space-y-4">
            {groupedEmployees.map((team) => (
              <div key={team.teamId} className="mb-6">
                <div className="mb-3 p-4 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-purple-400 shadow-md">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                    🏢 Team: {team.teamName}
                  </h3>
                  <p className="text-xs text-gray-700 dark:text-gray-300 mb-1">
                    👤 Lead: {team.teamLead}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-300">
                    📋 {teamTasks[team.teamId] || 0} tasks
                  </p>
                </div>

                <ul className="space-y-2">
                  {team.members.map((emp) => (
                    <li
                      key={emp.id}
                      onClick={() => setSelectedEmployee(emp)}
                      className={`p-3 rounded-xl cursor-pointer border transition-all duration-200 ${
                        selectedEmployee?.id === emp.id
                          ? "bg-blue-50 dark:bg-purple-900/20 border-blue-200 dark:border-purple-400 shadow-md"
                          : "bg-white dark:bg-gray-700 border-gray-200 dark:border-purple-300 hover:bg-gray-50 dark:hover:bg-gray-600"
                      }`}
                    >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                            selectedEmployee?.id === emp.id
                              ? "bg-blue-500 dark:bg-purple-600"
                              : "bg-gray-400 dark:bg-gray-600"
                          }`}>
                            {emp.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold text-sm text-gray-900 dark:text-white">
                              {emp.name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{emp.department}</p>
                          </div>
                          {selectedEmployee?.id === emp.id && (
                            <div className="w-2 h-2 bg-blue-500 dark:bg-purple-400 rounded-full animate-pulse"></div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
      </div>

          {/* Enhanced Main Dashboard */}
          <div className="col-span-1 md:col-span-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-purple-500 shadow-lg p-6 space-y-6">
        {selectedEmployee ? (
          <>
            <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-purple-400 shadow-md">
              <div className="w-16 h-16 bg-blue-500 dark:bg-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                {selectedEmployee.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {selectedEmployee.name}
                </h2>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  🏢 {selectedEmployee.department}
                </p>
              </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <SummaryCard
                label="Tasks Assigned"
                value={performanceData.total}
                tooltip="Total number of tasks assigned to this employee."
              />
              <SummaryCard
                label="Tasks Completed"
                value={performanceData.completed}
                color="green"
                tooltip="Total tasks marked as completed by the employee."
              />
              <SummaryCard
                label="Reassigned"
                value={performanceData.reassigned}
                color="yellow"
                tooltip="Total times tasks were reassigned from or to this employee."
              />
              <SummaryCard
                label="On-Time"
                value={`${
                  performanceData.onTime
                } (${performanceData.onTimeRate?.toFixed(1)}%)`}
                color="blue"
                tooltip="Number and percentage of tasks completed before or on the due date."
              />
              <CustomTooltip performanceData={performanceData}>
                <SummaryCard
                  label="Total Performance Score"
                  value={`${performanceData.totalPerformanceScore}%`}
                  color="blue"
                />
              </CustomTooltip>
            </div>

            {/* Completion Bars */}
            <div className="space-y-4">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-300">
                Completion Rate
              </p>
              <div className="w-full bg-gray-200 h-4 rounded-full">
                <div
                  className="bg-blue-500 h-4 rounded-full"
                  style={{ width: `${performanceData.completionRate}%` }}
                />
              </div>
              <p className="text-xs text-gray-700 dark:text-gray-400">
                {performanceData.completionRate?.toFixed(1)}%
              </p>
            </div>

            {/* Month Wise Tasks Chart */}
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-purple-400 shadow-md">
              <h3 className="font-semibold text-lg mb-4 text-gray-900 dark:text-white flex items-center gap-2">
                📊 Month-wise Task Summary
              </h3>
              <ResponsiveContainer width="100%" height={300}>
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
            </div>

            {/* Date Wise Chart */}
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-purple-400 shadow-md">
              <h3 className="font-semibold text-lg mb-4 text-gray-900 dark:text-white flex items-center gap-2">
                📈 Date-wise Performance
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dateChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="Completed" stroke="#3b82f6" />
                  <Line type="monotone" dataKey="Reassigned" stroke="#f59e0b" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Task Detail Table */}
            <div>
              <h3 className="font-semibold text-lg mb-4 text-gray-900 dark:text-white flex items-center gap-2">
                📋 Detailed Task Information
              </h3>
              <div className="overflow-x-auto max-h-[400px] border border-gray-200 dark:border-purple-400 rounded shadow-inner">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-purple-400 text-sm">
                  <thead className="bg-gray-100 dark:bg-purple-800 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Ticket ID
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Title
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Description
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Status
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Due Date
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Created At
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Updated At
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Reassigned
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Completion Status
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Created By
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Review
                      </th>
                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Productivity
                      </th>

                      <th className="px-4 py-2 text-left font-semibold text-gray-900 dark:text-white">
                        Comments
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-purple-400 bg-white dark:bg-gray-800">
                    {tasks
                      .filter((t) => t.assigned_to === selectedEmployee.id)
                      .map((task) => (
                        <tr key={task.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">
                            {task.task_id}
                          </td>

                          <td className="px-4 py-2 text-gray-800 dark:text-gray-200">
                            {task.title}
                          </td>
                          <td className="px-4 py-2 text-gray-700 dark:text-gray-300">
                            {task.description || "-"}
                          </td>
                          <td className="px-4 py-2">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                task.progress_status === "completed"
                                  ? "bg-green-100 text-green-700"
                                  : "bg-yellow-100 text-yellow-700"
                              }`}
                            >
                              {task.progress_status}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-gray-700 dark:text-white">
                            {task.due_date || "-"}
                          </td>
                          <td className="px-4 py-2 text-gray-700 dark:text-white">
                            {task.created_at?.toDate?.().toLocaleString() ||
                              "-"}
                          </td>
                          <td className="px-4 py-2 text-gray-700 dark:text-white">
                            {task.progress_updated_at
                              ?.toDate?.()
                              .toLocaleString() || "-"}
                          </td>
                          <td className="px-4 py-2 text-center text-gray-800 dark:text-white">
                            {task.reassign_history?.length || 0}
                          </td>
                          <td className="px-4 py-2 text-sm font-medium text-gray-800 dark:text-white">
                            {(() => {
                              const due = new Date(task.due_date);
                              const completed =
                                task.progress_updated_at?.toDate?.();
                              if (!completed || isNaN(due)) return "-";

                              // Strip time for date-only comparison
                              const dueDate = new Date(
                                due.getFullYear(),
                                due.getMonth(),
                                due.getDate()
                              );
                              const completeDate = new Date(
                                completed.getFullYear(),
                                completed.getMonth(),
                                completed.getDate()
                              );

                              const diffTime =
                                completeDate.getTime() - dueDate.getTime();
                              const diffDays = Math.floor(
                                diffTime / (1000 * 60 * 60 * 24)
                              );

                              if (diffDays < 0) {
                                return (
                                  <span className="text-green-600 font-medium">
                                    Early by {Math.abs(diffDays)} day
                                    {Math.abs(diffDays) !== 1 ? "s" : ""}
                                  </span>
                                );
                              } else if (diffDays === 0) {
                                return (
                                  <span className="text-gray-700 font-medium">
                                    On Time
                                  </span>
                                );
                              } else {
                                return (
                                  <span className="text-red-600 font-semibold">
                                    Delayed by {diffDays} day
                                    {diffDays !== 1 ? "s" : ""}
                                  </span>
                                );
                              }
                            })()}
                          </td>
                          <td className="px-4 py-2 text-gray-800 dark:text-white text-sm">
                            {(() => {
                              const creator = employees.find(
                                (emp) =>
                                  emp.id?.trim() === task.created_by?.trim()
                              );
                              return creator?.name || task.created_by || "-";
                            })()}
                          </td>
                          <td className="px-4 py-2">
                            <div className="flex items-center space-x-2">
                              {/* Status badge */}
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  task.status === "completed"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-yellow-100 text-yellow-700"
                                }`}
                              >
                                {task.status}
                              </span>

                              {/* Small score beside status */}
                              <span className="text-xs text-gray-500">
                                {task.reviewpoints} / 100
                              </span>
                            </div>

                            {/* Star rating below */}
                            <div className="flex mt-1">
                              {Array.from({ length: 5 }).map((_, index) => {
                                const isFilled =
                                  task.reviewpoints >= (index + 1) * 20;
                                return (
                                  <svg
                                    key={index}
                                    className={`w-4 h-4 ${
                                      isFilled
                                        ? "text-yellow-400"
                                        : "text-gray-300"
                                    }`}
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                  >
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.948a1 1 0 00.95.69h4.15c.969 0 1.371 1.24.588 1.81l-3.36 2.443a1 1 0 00-.364 1.118l1.287 3.948c.3.921-.755 1.688-1.538 1.118l-3.36-2.443a1 1 0 00-1.175 0l-3.36 2.443c-.783.57-1.838-.197-1.538-1.118l1.287-3.948a1 1 0 00-.364-1.118L2.075 9.375c-.783-.57-.38-1.81.588-1.81h4.15a1 1 0 00.95-.69l1.286-3.948z" />
                                  </svg>
                                );
                              })}
                            </div>
                          </td>

                          <td className="px-4 py-2 text-sm font-semibold">
                            {(() => {
                              const assignedAt = task.created_at?.toDate?.();
                              const dueAt = new Date(task.due_date);
                              const completedAt =
                                task.progress_updated_at?.toDate?.();

                              if (!assignedAt || !dueAt || !completedAt)
                                return "-";

                              const totalTime =
                                dueAt.getTime() - assignedAt.getTime();
                              const timeLeft =
                                dueAt.getTime() - completedAt.getTime();
                              const timeOverdue =
                                completedAt.getTime() - dueAt.getTime();

                              let score = "-";
                              let explanation = "";

                              if (completedAt <= dueAt) {
                                const leftRatio = timeLeft / totalTime;
                                if (leftRatio >= 0.5) {
                                  score = 100;
                                  explanation = `Task completed early — approximately ${(
                                    timeLeft /
                                    (1000 * 60 * 60)
                                  ).toFixed(
                                    1
                                  )} hours ahead of schedule.\nMore than 50% of the time was left unused, reflecting excellent time management.`;
                                } else if (leftRatio >= 0 && leftRatio < 0.1) {
                                  score = 70;
                                  explanation = `Task was completed just before the deadline with ~${(
                                    leftRatio * 100
                                  ).toFixed(
                                    1
                                  )}% of time remaining.\nThis shows timely execution with minimal buffer.`;
                                } else {
                                  explanation = `Task completed on time but with less than 10% of the total time remaining.\nNo penalty, but little margin left — consider earlier completion next time.`;
                                }
                              } else {
                                const overdueRatio = timeOverdue / totalTime;
                                if (overdueRatio <= 0.1) {
                                  score = 50;
                                  explanation = `Task completed slightly late — by ${(
                                    timeOverdue /
                                    (1000 * 60 * 60)
                                  ).toFixed(1)} hours (~${(
                                    overdueRatio * 100
                                  ).toFixed(
                                    1
                                  )}% past deadline).\nMinor delay, but still acceptable.`;
                                } else if (overdueRatio <= 0.5) {
                                  score = 30;
                                  explanation = `Task moderately late by ${(
                                    timeOverdue /
                                    (1000 * 60 * 60)
                                  ).toFixed(1)} hours (~${(
                                    overdueRatio * 100
                                  ).toFixed(
                                    1
                                  )}% overdue).\nShows room for improvement in time handling.`;
                                } else {
                                  score = 10;
                                  explanation = `Task completed severely late by ${(
                                    timeOverdue /
                                    (1000 * 60 * 60)
                                  ).toFixed(1)} hours (~${(
                                    overdueRatio * 100
                                  ).toFixed(
                                    1
                                  )}% beyond deadline).\nSignificant delay — strongly affects productivity score.`;
                                }
                              }

                              const colorClass =
                                score === 100
                                  ? "text-green-600"
                                  : score === 70
                                  ? "text-yellow-600"
                                  : score === 50
                                  ? "text-orange-500"
                                  : score === 30
                                  ? "text-yellow-800"
                                  : score === 10
                                  ? "text-red-600"
                                  : "text-gray-600";

                              return (
                                <div className="relative group cursor-pointer inline-block">
                                  <span className={`${colorClass}`}>
                                    {score}
                                  </span>
                                  <div className="absolute z-50 hidden group-hover:block bg-white dark:bg-gray-800 border border-gray-200 dark:border-purple-400 shadow-lg rounded-lg px-4 py-2 text-xs max-w-xs w-fit min-w-[200px] whitespace-pre-wrap left-1/2 -translate-x-1/2 top-full mt-2 transition-all duration-200">
                                    {explanation}
                                  </div>
                                </div>
                              );
                            })()}
                          </td>

                          <td className="px-4 py-2 text-gray-700 dark:text-white">
                            {task.comments?.length > 0 ? (
                              <div className="relative group cursor-pointer">
                                <span className="underline text-blue-500">
                                  {task.comments.length} comment(s)
                                </span>
                                <div className="absolute z-20 hidden group-hover:block bg-white dark:bg-gray-800 border border-gray-200 dark:border-purple-400 rounded shadow-lg p-2 text-xs w-64 mt-1">
                                  {task.comments.map((c, i) => (
                                    <div key={i} className="mb-1">
                                      <p className="text-gray-800 dark:text-gray-200">
                                        • {c.text}
                                      </p>
                                      <p className="text-gray-600 dark:text-gray-400 text-[10px]">
                                        {new Date(c.timestamp).toLocaleString()}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              "-"
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className="text-gray-600 dark:text-gray-400 text-center py-32 text-lg font-medium">
            Select an employee to view performance.
          </div>
        )}
      </div>
    </div>
  );
}

const SummaryCard = ({ label, value, color = "blue" }) => {
  const colorMap = {
    blue: "text-blue-600",
    green: "text-green-600",
    yellow: "text-yellow-600",
  };

  return (
    <div className="bg-gray-50 rounded-md shadow-inner p-4 border">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-xl font-bold ${colorMap[color]}`}>{value}</p>
    </div>
  );
};
