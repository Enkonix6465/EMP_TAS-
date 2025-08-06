import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
  ChevronDown,
  Calendar,
  MessageCircle,
  CheckCircle,
  Clock,
  Circle,
  X,
  Save,
  User,
  Flag,
  ArrowRight,
  AlertCircle,
  Star,
  Edit,
  Trash2,
  Eye,
  Users,
  Layers,
  Target,
  Zap,
  TrendingUp,
  Activity,
  Timer,
  Award,
  BarChart3,
} from "lucide-react";
import { collection, getDocs, addDoc, updateDoc, doc, Timestamp, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuthStore } from "../store/authStore";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isToday, addMonths, subMonths, startOfWeek, endOfWeek, addDays, startOfDay } from "date-fns";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

export default function Dashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState("month"); // month, week, day, timeline
  const [selectedProject, setSelectedProject] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cleanup = setupRealtimeListeners();
    return cleanup;
  }, []);

  const setupRealtimeListeners = () => {
    const unsubscribers: any[] = [];
    let mounted = true;
    let connectionTimeout: NodeJS.Timeout;
    let hasConnected = false;

    // Enhanced mock data for better testing - Only user's tasks
    const getMockTasks = () => [
      {
        id: "mock-task-1",
        title: "Design System Enhancement",
        description: "Update the design system components with new branding guidelines and color schemes",
        date: new Date(),
        type: "task",
        status: "pending",
        priority: "high",
        project_id: "proj-1",
        assigned_to: user?.uid || "mock-user",
        created_by: "admin",
        due_date: new Date(Date.now() + 86400000),
      },
      {
        id: "mock-task-2",
        title: "API Integration Testing",
        description: "Test and validate all API endpoints for the new payment system",
        date: new Date(Date.now() + 86400000),
        type: "task",
        status: "in_progress",
        priority: "high",
        project_id: "proj-1",
        assigned_to: user?.uid || "mock-user",
        created_by: "admin",
        due_date: new Date(Date.now() + 172800000),
      },
      {
        id: "mock-task-3",
        title: "Code Review & Documentation",
        description: "Review code changes and update project documentation",
        date: new Date(Date.now() + 172800000),
        type: "task",
        status: "completed",
        priority: "medium",
        project_id: "proj-2",
        assigned_to: user?.uid || "mock-user",
        created_by: "admin",
        due_date: new Date(Date.now() - 86400000),
      }
    ];

    const getMockProjects = () => [
      { id: "proj-1", name: "Mobile app design", color: "#00D4FF" },
      { id: "proj-2", name: "Process", color: "#FF6600" },
      { id: "proj-3", name: "Creative group", color: "#f59e0b" },
      { id: "proj-4", name: "HR", color: "#ef4444" },
      { id: "proj-5", name: "Landing (empty)", color: "#6366f1" },
      { id: "proj-6", name: "Upgrade Defnox", color: "#8b5cf6" },
    ];

    const setupFirebaseWithTimeout = async () => {
      try {
        connectionTimeout = setTimeout(() => {
          if (!hasConnected && mounted) {
            console.warn("Firebase connection timeout - switching to offline mode");
            toast.error("Connection timeout - using offline mode");
            loadMockData();
          }
        }, 3000); // 3 second timeout

        const testConnection = async () => {
          try {
            await collection(db, "tasks");
            hasConnected = true;
            clearTimeout(connectionTimeout);

            if (mounted) {
              setupRealtimeListeners();
            }
          } catch (error) {
            throw error;
          }
        };

        await testConnection();

      } catch (error) {
        console.error("Firebase connection failed:", error);
        if (mounted) {
          toast.error("Firebase connection failed - using offline mode");
          loadMockData();
        }
      }
    };

    const loadMockData = () => {
      if (mounted) {
        setEvents(getMockTasks());
        setProjects(getMockProjects());
        setLoading(false);
      }
    };

    const setupRealtimeListeners = () => {
      try {
        // Query tasks assigned to the current user only
        const tasksQuery = query(
          collection(db, "tasks"),
          where("assigned_to", "==", user?.uid || "")
        );

        const tasksUnsub = onSnapshot(
          tasksQuery,
          (snapshot) => {
            if (mounted) {
              hasConnected = true;
              const taskEvents = snapshot.docs.map((doc) => ({
                id: doc.id,
                title: doc.data().title,
                description: doc.data().description,
                date: new Date(doc.data().due_date || Date.now()),
                type: "task",
                status: doc.data().status,
                priority: doc.data().priority,
                project_id: doc.data().project_id,
                assigned_to: doc.data().assigned_to,
                ...doc.data(),
              }));
              setEvents(taskEvents);
              setLoading(false);
            }
          },
          (error) => {
            console.warn("Tasks listener error:", error);
            toast.error("Tasks data connection lost - using cached data");
            if (mounted) {
              setEvents(getMockTasks());
              setLoading(false);
            }
          }
        );

        const projectsUnsub = onSnapshot(
          collection(db, "projects"),
          (snapshot) => {
            if (mounted) {
              const projectsData = snapshot.docs.map((doc) => ({
                id: doc.id,
                name: doc.data().name,
                color: doc.data().color || "#00D4FF",
                ...doc.data(),
              }));
              setProjects(projectsData);
            }
          },
          (error) => {
            console.warn("Projects listener error:", error);
            if (mounted) {
              setProjects(getMockProjects());
            }
          }
        );

        unsubscribers.push(tasksUnsub, projectsUnsub);
      } catch (error) {
        console.error("Failed to setup Firebase listeners:", error);
        if (mounted) {
          toast.error("Connection error - using offline mode");
          loadMockData();
        }
      }
    };

    // Start the connection process
    setupFirebaseWithTimeout();

    return () => {
      mounted = false;

      // Clear connection timeout
      if (connectionTimeout) {
        clearTimeout(connectionTimeout);
      }

      // Unsubscribe from Firebase listeners
      unsubscribers.forEach(unsub => {
        try {
          unsub();
        } catch (error) {
          console.warn("Error unsubscribing:", error);
        }
      });
    };
  };

  // Calendar date calculations based on view mode
  const getCalendarDays = () => {
    if (viewMode === "day") {
      return [currentDate];
    } else if (viewMode === "week") {
      const weekStart = startOfWeek(currentDate);
      return eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) });
    } else {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const calendarStart = startOfWeek(monthStart);
      const calendarEnd = endOfWeek(monthEnd);
      return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
    }
  };

  const calendarDays = getCalendarDays();

  const getEventsForDate = (date: Date) => {
    return events.filter(event => {
      const eventMatches = isSameDay(event.date, date);
      const projectMatches = selectedProject === "all" || event.project_id === selectedProject;
      const searchMatches = !searchTerm || event.title.toLowerCase().includes(searchTerm.toLowerCase());

      return eventMatches && projectMatches && searchMatches;
    });
  };

  const nextPeriod = () => {
    if (viewMode === "day") {
      setCurrentDate(addDays(currentDate, 1));
    } else if (viewMode === "week") {
      setCurrentDate(addDays(currentDate, 7));
    } else {
      setCurrentDate(addMonths(currentDate, 1));
    }
  };

  const prevPeriod = () => {
    if (viewMode === "day") {
      setCurrentDate(addDays(currentDate, -1));
    } else if (viewMode === "week") {
      setCurrentDate(addDays(currentDate, -7));
    } else {
      setCurrentDate(subMonths(currentDate, 1));
    }
  };

  const getEventColor = (event: any) => {
    const project = projects.find(p => p.id === event.project_id);
    if (project) return project.color;
    
    switch (event.priority) {
      case "high": return "#ef4444";
      case "medium": return "#f59e0b";
      case "low": return "#FF6600";
      default: return "#6b7280";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-700 border-green-200";
      case "in_progress": return "bg-blue-100 text-blue-700 border-blue-200";
      case "review": return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "pending": return "bg-gray-100 text-gray-700 border-gray-200";
      default: return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getDateLabel = () => {
    if (viewMode === "day") {
      return format(currentDate, "EEEE, MMMM d, yyyy");
    } else if (viewMode === "week") {
      const weekStart = startOfWeek(currentDate);
      const weekEnd = addDays(weekStart, 6);
      return `${format(weekStart, "MMM d")} - ${format(weekEnd, "MMM d, yyyy")}`;
    } else {
      return format(currentDate, "MMMM yyyy");
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex justify-center items-center bg-gradient-to-br from-blue-50 via-orange-50 to-blue-100 dark:bg-gradient-to-br dark:from-purple-900/20 dark:via-purple-800/30 dark:to-purple-900/20">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 dark:border-blue-400 dark:border-t-blue-300 mx-auto mb-4"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Layers className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <p className="text-gray-600 dark:text-gray-300 font-medium">Loading your workspace...</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Preparing your dashboard
          </p>
        </div>
      </div>
    );
  }

  // Updated stats cards with specific content and themes
  const statCards = [
    {
      title: "Total Projects",
      value: 4,
      icon: Target,
      color: "text-blue-500 dark:text-blue-400",
      bgColor: "bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/30 dark:to-cyan-900/30",
      borderColor: "border-blue-200 dark:border-blue-500/30",
      change: null,
    },
    {
      title: "Active Teams",
      value: "100%",
      icon: Users,
      color: "text-green-500 dark:text-green-400",
      bgColor: "bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30",
      borderColor: "border-green-200 dark:border-green-500/30",
      change: null,
    },
    {
      title: "Total Tasks",
      value: 3,
      icon: CheckCircle,
      color: "text-purple-500 dark:text-purple-400",
      bgColor: "bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/30 dark:to-indigo-900/30",
      borderColor: "border-purple-200 dark:border-purple-500/30",
      change: "+12% from last month",
    },
    {
      title: "Efficiency Score",
      value: Math.round((events.filter(e => e.status === "completed").length / Math.max(events.length, 1)) * 100) + "%",
      icon: Award,
      color: "text-orange-500 dark:text-orange-400",
      bgColor: "bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/30 dark:to-amber-900/30",
      borderColor: "border-orange-200 dark:border-orange-500/30",
      change: null,
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-orange-50 to-cyan-100 dark:bg-gradient-to-br dark:from-purple-900/20 dark:via-purple-800/30 dark:to-purple-900/20 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Welcome back, {user?.email?.split('@')[0]}! 👋
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Here's your project overview for today
            </p>
          </div>
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl shadow-lg"
          >
            <Award className="h-5 w-5" />
            <span className="font-semibold">Dashboard</span>
          </motion.div>
        </motion.div>

        {/* Enhanced Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5, scale: 1.02 }}
                className={`${stat.bgColor} relative overflow-hidden rounded-xl border-2 ${stat.borderColor} p-6 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      {stat.title}
                    </p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                      {stat.value}
                    </p>
                    {stat.change && (
                      <div className="flex items-center mt-2">
                        <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                        <span className="text-sm text-green-500 font-medium">
                          {stat.change}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className={`p-3 rounded-xl bg-white/50 dark:bg-black/20 border border-white/30 dark:border-gray-700/30`}>
                    <Icon className={`h-8 w-8 ${stat.color}`} />
                  </div>
                </div>
                
                {/* Animated background gradient */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              </motion.div>
            );
          })}
        </div>

        {/* Quick Actions & Upcoming Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="liquid-glass-card"
          >
            <div className="flex items-center mb-4">
              <Zap className="h-6 w-6 text-blue-500 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Quick Actions
              </h3>
            </div>
            <div className="space-y-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/mytasks')}
                className="w-full p-3 text-left bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-800 transition-all cursor-pointer"
              >
                <div className="flex items-center">
                  <Target className="h-5 w-5 text-blue-500 mr-3" />
                  <span className="font-medium text-gray-900 dark:text-white">
                    View My Tasks
                  </span>
                </div>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/calendar')}
                className="w-full p-3 text-left bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800 transition-all cursor-pointer"
              >
                <div className="flex items-center">
                  <Calendar className="h-5 w-5 text-green-500 mr-3" />
                  <span className="font-medium text-gray-900 dark:text-white">
                    Check Calendar
                  </span>
                </div>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/Performance')}
                className="w-full p-3 text-left bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/30 rounded-lg border border-purple-200 dark:border-purple-800 transition-all cursor-pointer"
              >
                <div className="flex items-center">
                  <BarChart3 className="h-5 w-5 text-purple-500 mr-3" />
                  <span className="font-medium text-gray-900 dark:text-white">
                    View Performance
                  </span>
                </div>
              </motion.button>
            </div>
          </motion.div>

          {/* Upcoming Tasks */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-2 liquid-glass-card"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <Activity className="h-6 w-6 text-orange-500 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Recent Activity
                </h3>
              </div>
              <span className="px-3 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-full text-sm font-medium">
                {events.length} events
              </span>
            </div>
            {events.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {events.slice(0, 5).map((event, index) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border-l-4 border-orange-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-gray-900 dark:text-white">
                          {event.title}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {event.description || "No description"}
                        </p>
                      </div>
                      <div className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(event.status)}`}>
                        {event.status || "pending"}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="text-gray-600 dark:text-gray-400">
                  No recent activity. Start working on tasks! 🚀
                </p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Task Calendar Board */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="liquid-glass-card"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <motion.div
                whileHover={{ scale: 1.1, rotate: 10 }}
                className="p-2 bg-gradient-to-r from-cyan-500 to-orange-500 dark:from-purple-500 dark:to-purple-600 rounded-xl mr-3"
              >
                <Calendar className="h-6 w-6 text-white" />
              </motion.div>
              <div>
                <h3 className="text-xl font-bold bg-gradient-to-r from-cyan-600 via-orange-500 to-cyan-600 dark:from-purple-400 dark:via-purple-500 dark:to-purple-600 bg-clip-text text-transparent">
                  Task Calendar Board
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Track your deadlines and schedule
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={prevPeriod}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                </button>
                <button
                  onClick={nextPeriod}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                </button>
              </div>
              <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm font-medium">
                {events.length} tasks
              </span>
            </div>
          </div>

          <div className="mb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
              {getDateLabel()}
            </h4>
          </div>

          {/* Week Headers */}
          <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700 mb-4">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <div
                key={day}
                className="p-3 text-center text-sm font-medium text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, index) => {
              const dayEvents = getEventsForDate(day);
              const isToday_ = isToday(day);
              const isCurrentMonth = viewMode === "week" || isSameMonth(day, currentDate);

              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.01 }}
                  className={`p-2 min-h-[100px] border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors cursor-pointer relative ${
                    !isCurrentMonth ? "text-gray-400 bg-gray-100/50 dark:bg-gray-800/50" : ""
                  } ${isToday_ ? "bg-blue-100 dark:bg-blue-900/20" : ""}`}
                  onClick={() => setSelectedDate(day)}
                >
                  <div className={`text-sm font-medium mb-2 ${
                    isToday_
                      ? "w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs"
                      : ""
                  }`}>
                    {format(day, "d")}
                  </div>

                  <div className="space-y-1 overflow-hidden">
                    {dayEvents.slice(0, 2).map((event, eventIndex) => (
                      <motion.div
                        key={eventIndex}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: eventIndex * 0.1 }}
                        className={`text-xs px-2 py-1 rounded border text-left cursor-pointer hover:shadow-sm transition-all ${getStatusColor(event.status)}`}
                        style={{
                          borderLeftWidth: "3px",
                          borderLeftColor: getEventColor(event)
                        }}
                        title={`${event.title} - ${event.status}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          // Show task description modal
                          toast.success(`Task: ${event.title}\n\nDescription: ${event.description || "No description provided"}`);
                        }}
                      >
                        <div className="font-medium truncate">{event.title}</div>
                        {event.description && (
                          <div className="text-gray-600 dark:text-gray-400 truncate text-xs mt-1">
                            {event.description.substring(0, 30)}...
                          </div>
                        )}
                      </motion.div>
                    ))}

                    {dayEvents.length > 2 && (
                      <div className="text-xs text-gray-500 px-2 py-1">
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Calendar Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="text-center p-4 bg-gradient-to-r from-cyan-50 to-cyan-100 dark:from-purple-900/20 dark:to-purple-800/30 rounded-xl border border-cyan-200 dark:border-purple-500/30"
            >
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">
                {events.filter(t => t.status === "completed").length}
              </div>
              <div className="text-sm text-cyan-700 dark:text-cyan-300">Completed</div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.02 }}
              className="text-center p-4 bg-gradient-to-r from-orange-50 to-orange-100 dark:from-purple-900/20 dark:to-purple-800/30 rounded-xl border border-orange-200 dark:border-purple-500/30"
            >
              <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                {events.filter(t => t.status === "in_progress").length}
              </div>
              <div className="text-sm text-orange-700 dark:text-orange-300">In Progress</div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.02 }}
              className="text-center p-4 bg-gradient-to-r from-red-50 to-red-100 dark:from-purple-900/20 dark:to-purple-800/30 rounded-xl border border-red-200 dark:border-purple-500/30"
            >
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {events.filter(t => {
                  if (!t.date) return false;
                  return new Date() > t.date && t.status !== "completed";
                }).length}
              </div>
              <div className="text-sm text-red-700 dark:text-red-300">Overdue</div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
