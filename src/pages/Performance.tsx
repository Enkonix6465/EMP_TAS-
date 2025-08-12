import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  collection,
  getDocs,
  query,
  where,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "../lib/firebase";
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
  Calendar as CalendarIcon,
  Star,
  ArrowUp,
  ArrowDown,
  Users,
  Briefcase,
  Zap,
  RefreshCw,
  Sparkles,
  Trophy,
  Flame,
  Rocket,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import dayjs from "dayjs";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

export default function Performance() {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);

  useEffect(() => {
    if (!user?.uid) return;
    fetchData();
  }, [user?.uid]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch tasks assigned to the user
      const tasksQuery = query(
        collection(db, "tasks"),
        where("assigned_to", "==", user?.uid)
      );
      const tasksSnapshot = await getDocs(tasksQuery);
      const tasksList = tasksSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Fetch projects
      const projectsSnapshot = await getDocs(collection(db, "projects"));
      const projectsList = projectsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Fetch teams
      const teamsSnapshot = await getDocs(collection(db, "teams"));
      const teamsList = teamsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Fetch employees
      const employeesSnapshot = await getDocs(collection(db, "employees"));
      const employeesList = employeesSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setTasks(tasksList);
      setProjects(projectsList);
      setTeams(teamsList);
      setEmployees(employeesList);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate metrics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.progress_status === "completed").length;
  const inProgressTasks = tasks.filter((t) => t.progress_status === "in_progress").length;
  const pendingTasks = tasks.filter((t) => t.progress_status === "pending" || !t.progress_status).length;
  const overdueTasks = tasks.filter((t) => {
    if (!t.due_date) return false;
    const dueDate = t.due_date.toDate ? t.due_date.toDate() : new Date(t.due_date);
    return new Date() > dueDate && t.progress_status !== "completed";
  }).length;

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const onTimeRate = totalTasks > 0 ? Math.round(((totalTasks - overdueTasks) / totalTasks) * 100) : 100;

  const statCards = [
    {
      title: "Total Tasks",
      value: totalTasks,
      icon: Target,
      gradient: "from-purple-600 to-indigo-600",
      bgGradient: "from-purple-50 to-indigo-50 dark:from-purple-900/30 dark:to-indigo-900/30",
      textColor: "text-purple-600 dark:text-purple-400",
      change: "+12%",
      trend: "up",
    },
    {
      title: "Completed",
      value: completedTasks,
      icon: CheckCircle,
      gradient: "from-emerald-600 to-green-600",
      bgGradient: "from-emerald-50 to-green-50 dark:from-emerald-900/30 dark:to-green-900/30",
      textColor: "text-emerald-600 dark:text-emerald-400",
      change: "+8%",
      trend: "up",
    },
    {
      title: "In Progress",
      value: inProgressTasks,
      icon: Clock,
      gradient: "from-amber-600 to-orange-600",
      bgGradient: "from-amber-50 to-orange-50 dark:from-amber-900/30 dark:to-orange-900/30",
      textColor: "text-amber-600 dark:text-amber-400",
      change: "+3%",
      trend: "up",
    },
    {
      title: "Overdue",
      value: overdueTasks,
      icon: AlertTriangle,
      gradient: "from-red-600 to-rose-600",
      bgGradient: "from-red-50 to-rose-50 dark:from-red-900/30 dark:to-rose-900/30",
      textColor: "text-red-600 dark:text-red-400",
      change: "-5%",
      trend: "down",
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-purple-100 dark:from-indigo-950 dark:via-purple-950 dark:to-indigo-950 flex items-center justify-center">
        <motion.div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-20 h-20 border-4 border-purple-500 dark:border-purple-400 border-t-transparent rounded-full mx-auto mb-4"
          />
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <p className="text-xl font-semibold text-purple-600 dark:text-purple-400 mb-2">
              Loading Performance Data
            </p>
            <p className="text-gray-600 dark:text-gray-400">
              Analyzing your productivity metrics...
            </p>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-purple-100 dark:from-indigo-950 dark:via-purple-950 dark:to-indigo-950 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center space-x-6">
            <motion.div
              whileHover={{ scale: 1.05, rotate: 5 }}
              className="p-4 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 shadow-xl"
            >
              <BarChart3 className="h-10 w-10 text-white" />
            </motion.div>
            <div>
              <motion.h1 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 dark:from-purple-400 dark:to-indigo-400 bg-clip-text text-transparent mb-2"
              >
                Performance Dashboard
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="text-gray-600 dark:text-gray-400 flex items-center text-lg"
              >
                <Activity className="h-5 w-5 mr-2" />
                Track your productivity and achievements
              </motion.p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <motion.div
              whileHover={{ scale: 1.02 }}
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex items-center space-x-3 px-6 py-3 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-purple-200 dark:border-purple-700 shadow-xl"
            >
              <div className="p-2 bg-gradient-to-r from-emerald-600 to-green-600 rounded-xl">
                <Trophy className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Completion Rate</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {completionRate}%
                </p>
              </div>
            </motion.div>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              onClick={fetchData}
              className="p-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300"
            >
              <RefreshCw className="h-6 w-6" />
            </motion.button>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8, scale: 1.02 }}
                className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${stat.bgGradient} p-6 shadow-xl hover:shadow-2xl transition-all duration-300 border border-white/20 dark:border-gray-700/50`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {stat.title}
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
                      {stat.value}
                    </p>
                    <div className="flex items-center">
                      {stat.trend === "up" ? (
                        <ArrowUp className="h-4 w-4 text-emerald-500 mr-1" />
                      ) : (
                        <ArrowDown className="h-4 w-4 text-red-500 mr-1" />
                      )}
                      <span className={`text-sm font-medium ${
                        stat.trend === "up" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                      }`}>
                        {stat.change}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">
                        from last month
                      </span>
                    </div>
                  </div>
                  <div className={`p-4 rounded-xl bg-gradient-to-r ${stat.gradient} shadow-lg`}>
                    <Icon className="h-8 w-8 text-white" />
                  </div>
                </div>
                
                {/* Animated background gradient */}
                <motion.div 
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 -translate-x-full"
                  animate={{ x: ["0%", "200%"] }}
                  transition={{ 
                    duration: 3,
                    repeat: Infinity,
                    repeatDelay: 2,
                    ease: "linear"
                  }}
                />
              </motion.div>
            );
          })}
        </div>

        {/* Performance Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Completion Rate Chart */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm rounded-2xl border border-purple-200/50 dark:border-purple-800/50 p-8 shadow-xl"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Task Status Distribution
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Overall Performance Overview
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Star className="h-5 w-5 text-yellow-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                  Excellence
                </span>
              </div>
            </div>
            <div className="h-80 flex items-center justify-center">
              <Doughnut
                data={{
                  labels: ['Completed', 'In Progress', 'Pending', 'Overdue'],
                  datasets: [
                    {
                      data: [completedTasks, inProgressTasks, pendingTasks, overdueTasks],
                      backgroundColor: [
                        'rgba(16, 185, 129, 0.9)', // Emerald
                        'rgba(245, 158, 11, 0.9)', // Amber
                        'rgba(99, 102, 241, 0.9)', // Indigo
                        'rgba(239, 68, 68, 0.9)', // Red
                      ],
                      borderColor: [
                        'rgba(16, 185, 129, 1)',
                        'rgba(245, 158, 11, 1)',
                        'rgba(99, 102, 241, 1)',
                        'rgba(239, 68, 68, 1)',
                      ],
                      borderWidth: 4,
                      hoverBorderWidth: 6,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        color: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#374151',
                        padding: 25,
                        font: {
                          size: 14,
                          weight: '600'
                        },
                        usePointStyle: true,
                        pointStyle: 'circle'
                      },
                    },
                    tooltip: {
                      backgroundColor: 'rgba(17, 24, 39, 0.95)',
                      titleColor: '#ffffff',
                      bodyColor: '#ffffff',
                      borderColor: 'rgba(147, 51, 234, 1)',
                      borderWidth: 2,
                      cornerRadius: 16,
                      displayColors: true,
                      boxPadding: 8,
                      titleFont: {
                        size: 16,
                        weight: 'bold'
                      },
                      bodyFont: {
                        size: 14
                      }
                    }
                  },
                  animation: {
                    animateRotate: true,
                    animateScale: true,
                    duration: 2000,
                    easing: 'easeInOutQuart'
                  },
                  cutout: '50%',
                  radius: '85%',
                }}
              />
            </div>
          </motion.div>

          {/* Performance Metrics */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm rounded-2xl border border-purple-200/50 dark:border-purple-800/50 p-8 shadow-xl"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-gradient-to-r from-emerald-600 to-green-600 rounded-xl">
                  <TrendingUp className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Performance Metrics
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Key Performance Indicators
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Flame className="h-5 w-5 text-orange-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                  Hot Metrics
                </span>
              </div>
            </div>
            
            <div className="space-y-8">
              {/* Completion Rate */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Completion Rate
                  </span>
                  <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                    {completionRate}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${completionRate}%` }}
                    transition={{ duration: 2, ease: "easeOut" }}
                    className="bg-gradient-to-r from-emerald-500 to-green-500 h-4 rounded-full shadow-lg relative overflow-hidden"
                  >
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12"
                      animate={{ x: ["-100%", "200%"] }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        repeatDelay: 1,
                        ease: "linear"
                      }}
                    />
                  </motion.div>
                </div>
              </div>

              {/* On-time Delivery */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    On-time Delivery
                  </span>
                  <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                    {onTimeRate}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${onTimeRate}%` }}
                    transition={{ duration: 2, ease: "easeOut", delay: 0.3 }}
                    className="bg-gradient-to-r from-blue-500 to-indigo-500 h-4 rounded-full shadow-lg relative overflow-hidden"
                  >
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12"
                      animate={{ x: ["-100%", "200%"] }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        repeatDelay: 1,
                        ease: "linear",
                        delay: 0.5
                      }}
                    />
                  </motion.div>
                </div>
              </div>

              {/* Productivity Score */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Productivity Score
                  </span>
                  <span className="text-lg font-bold text-amber-600 dark:text-amber-400">
                    {Math.round((completionRate + onTimeRate) / 2)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.round((completionRate + onTimeRate) / 2)}%` }}
                    transition={{ duration: 2, ease: "easeOut", delay: 0.6 }}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 h-4 rounded-full shadow-lg relative overflow-hidden"
                  >
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12"
                      animate={{ x: ["-100%", "200%"] }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        repeatDelay: 1,
                        ease: "linear",
                        delay: 1
                      }}
                    />
                  </motion.div>
                </div>
              </div>

              {/* Quality Score */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Quality Score
                  </span>
                  <span className="text-lg font-bold text-purple-600 dark:text-purple-400">
                    95%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: "95%" }}
                    transition={{ duration: 2, ease: "easeOut", delay: 0.9 }}
                    className="bg-gradient-to-r from-purple-500 to-indigo-500 h-4 rounded-full shadow-lg relative overflow-hidden"
                  >
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12"
                      animate={{ x: ["-100%", "200%"] }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        repeatDelay: 1,
                        ease: "linear",
                        delay: 1.5
                      }}
                    />
                  </motion.div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Task Completion Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm rounded-2xl border border-purple-200/50 dark:border-purple-800/50 p-8 shadow-xl"
        >
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-xl">
                <CalendarIcon className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-white">
                  Task Completion Trend
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Weekly Performance Overview
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Rocket className="h-6 w-6 text-purple-500" />
              <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                Last 7 Days
              </span>
            </div>
          </div>
          <div className="h-96">
            <Line
              data={{
                labels: ['7 days ago', '6 days ago', '5 days ago', '4 days ago', '3 days ago', '2 days ago', 'Yesterday'],
                datasets: [
                  {
                    label: 'Tasks Completed',
                    data: [3, 5, 2, 8, 6, 4, 7],
                    borderColor: 'rgba(147, 51, 234, 1)',
                    backgroundColor: 'rgba(147, 51, 234, 0.1)',
                    borderWidth: 4,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: 'rgba(147, 51, 234, 1)',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 4,
                    pointRadius: 8,
                    pointHoverRadius: 12,
                  },
                  {
                    label: 'Tasks Created',
                    data: [6, 4, 7, 5, 9, 8, 6],
                    borderColor: 'rgba(79, 70, 229, 1)',
                    backgroundColor: 'rgba(79, 70, 229, 0.1)',
                    borderWidth: 4,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: 'rgba(79, 70, 229, 1)',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 4,
                    pointRadius: 8,
                    pointHoverRadius: 12,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'top',
                    labels: {
                      color: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#374151',
                      padding: 25,
                      usePointStyle: true,
                      font: {
                        size: 14,
                        weight: '600'
                      }
                    },
                  },
                  tooltip: {
                    backgroundColor: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
                    titleColor: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#374151',
                    bodyColor: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#6b7280',
                    borderColor: document.documentElement.classList.contains('dark') ? '#7c3aed' : '#e5e7eb',
                    borderWidth: 2,
                    cornerRadius: 12,
                    titleFont: {
                      size: 16,
                      weight: 'bold'
                    },
                    bodyFont: {
                      size: 14
                    }
                  },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: {
                      color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280',
                      font: {
                        size: 12,
                        weight: '600'
                      }
                    },
                    grid: {
                      color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb',
                      lineWidth: 2
                    },
                  },
                  x: {
                    ticks: {
                      color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280',
                      font: {
                        size: 12,
                        weight: '600'
                      }
                    },
                    grid: {
                      color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb',
                      lineWidth: 2
                    },
                  },
                },
                interaction: {
                  intersect: false,
                  mode: 'index',
                },
              }}
            />
          </div>
        </motion.div>

      </div>
    </div>
  );
}
