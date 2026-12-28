
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
  SafeAreaView,
  StatusBar,
  TextInput,
  useWindowDimensions,
} from "react-native";

import {
  ArrowLeft,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Calendar,
  User,
  FileText,
  Search,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ClipboardList,
} from "lucide-react-native";

import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";

interface Task {
  _id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string;
  createdAt: string;
  assignedTo?: {
    _id: string;
    name: string;
  };
  createdBy?: {
    _id: string;
    name: string;
  };
}

const API = "https://employ-trac.onrender.com";

const FILTERS = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "In Progress", value: "in_progress" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

const EmployeeTaskScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const route = useRoute();
  const { width } = useWindowDimensions();

  const employeeId = (route.params as any)?.employeeId;
  const isTablet = width >= 600;

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [employeeName, setEmployeeName] = useState("");
  const [userProfile, setUserProfile] = useState<any>(null);
  const [searchText, setSearchText] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [expandedTasks, setExpandedTasks] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");

  // Fetch employee tasks
  const fetchEmployeeTasks = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Authentication token not found");
      }

      if (!employeeId) {
        throw new Error("Employee ID not found");
      }

      const response = await fetch(
        `${API}/tasks/employee/${employeeId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load tasks");
      }

      setTasks(Array.isArray(data.data) ? data.data : []);
      setErrorMessage("");
    } catch (error) {
      console.error("Task Error:", error);

      setErrorMessage(
        error instanceof Error ? error.message : "Failed to load tasks"
      );
    }
  };

  // Fetch employee profile
  const fetchEmployeeData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token || !employeeId) return;

      const response = await fetch(
        `${API}/employee/${employeeId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setEmployeeName(data.data.name || "");
        setUserProfile(data.data);
      }
    } catch (error) {
      console.error("Employee Error:", error);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchEmployeeData(),
        fetchEmployeeTasks(),
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      await Promise.all([
        fetchEmployeeData(),
        fetchEmployeeTasks(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [employeeId]);

  // Task counts
  const pendingTasks = tasks.filter(
    (task) => task.status === "pending"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "in_progress"
  ).length;

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const cancelledTasks = tasks.filter(
    (task) => task.status === "cancelled"
  ).length;

  const isOverdue = (task: Task) => {
    if (
      !task.dueDate ||
      task.status === "completed" ||
      task.status === "cancelled"
    ) {
      return false;
    }

    const due = new Date(task.dueDate);

    if (Number.isNaN(due.getTime())) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);

    return due < today;
  };

  const overdueTasks = tasks.filter(isOverdue).length;

  // Status colors - No green
  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "#7B61FF";
      case "in_progress":
        return "#3B82F6";
      case "pending":
        return "#F59E0B";
      case "cancelled":
        return "#EF4444";
      default:
        return "#6B7280";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle size={15} color="#7B61FF" />;
      case "in_progress":
        return <Clock size={15} color="#3B82F6" />;
      case "pending":
        return <AlertCircle size={15} color="#F59E0B" />;
      case "cancelled":
        return <XCircle size={15} color="#EF4444" />;
      default:
        return <Clock size={15} color="#6B7280" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "completed":
        return "Completed";
      case "in_progress":
        return "In Progress";
      case "pending":
        return "Pending";
      case "cancelled":
        return "Cancelled";
      default:
        return status || "Unknown";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "#EF4444";
      case "medium":
        return "#F59E0B";
      case "low":
        return "#3B82F6";
      default:
        return "#7B61FF";
    }
  };

  const formatDate = (date: string) => {
    if (!date) return "No due date";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "No due date";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Search and filters
  const filteredTasks = tasks.filter((task) => {
    const matchesFilter =
      selectedFilter === "all" || task.status === selectedFilter;

    const search = searchText.trim().toLowerCase();

    const matchesSearch =
      !search ||
      task.title?.toLowerCase().includes(search) ||
      task.description?.toLowerCase().includes(search) ||
      task.createdBy?.name?.toLowerCase().includes(search) ||
      task.priority?.toLowerCase().includes(search);

    return matchesFilter && matchesSearch;
  });

  const toggleDescription = (id: string) => {
    setExpandedTasks((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );
  };

  // Summary card
  const SummaryCard = ({
    title,
    count,
    color,
    icon,
  }: {
    title: string;
    count: number;
    color: string;
    icon: React.ReactNode;
  }) => (
    <View className="flex-1 min-w-[44%] bg-white rounded-2xl p-3.5 border border-gray-100 shadow-sm">
      <View
        className="w-10 h-10 rounded-xl items-center justify-center mb-2"
        style={{ backgroundColor: `${color}18` }}
      >
        {icon}
      </View>

      <Text className="text-2xl font-extrabold text-gray-900">
        {count}
      </Text>

      <Text className="text-xs font-semibold text-gray-500 mt-1">
        {title}
      </Text>
    </View>
  );

  // Task card
  const renderTaskItem = (item: Task) => {
    const statusColor = getStatusColor(item.status);
    const priorityColor = getPriorityColor(item.priority);
    const expanded = expandedTasks.includes(item._id);
    const overdue = isOverdue(item);

    return (
      <TouchableOpacity
        key={item._id}
        activeOpacity={0.9}
        onPress={() =>
          navigation.navigate("EmployeeTaskDetailScreen", {
            taskId: item._id,
          })
        }
        className="bg-white rounded-2xl p-4 mb-3 border border-gray-100 shadow-sm"
      >
        {/* Title and status */}
        <View className="flex-row justify-between items-start mb-3">
          <View className="flex-1 mr-2">
            <Text
              className="text-base font-bold text-gray-900 leading-6"
              numberOfLines={2}
            >
              {item.title}
            </Text>
          </View>

          <View
            className="flex-row items-center px-2.5 py-1.5 rounded-full"
            style={{ backgroundColor: `${statusColor}15` }}
          >
            {getStatusIcon(item.status)}

            <Text
              className="text-[10px] font-bold ml-1"
              style={{ color: statusColor }}
            >
              {getStatusLabel(item.status)}
            </Text>
          </View>
        </View>

        {/* Description */}
        {!!item.description && (
          <View className="mb-3">
            <Text
              className="text-sm text-gray-500 leading-5"
              numberOfLines={expanded ? undefined : 2}
            >
              {item.description}
            </Text>

            {item.description.length > 90 && (
              <TouchableOpacity
                onPress={() => toggleDescription(item._id)}
                className="flex-row items-center self-start mt-2"
              >
                <Text className="text-xs font-bold text-violet-600 mr-1">
                  {expanded ? "Show less" : "Read more"}
                </Text>

                {expanded ? (
                  <ChevronUp size={14} color="#7B61FF" />
                ) : (
                  <ChevronDown size={14} color="#7B61FF" />
                )}
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Date and priority */}
        <View className="flex-row justify-between items-center flex-wrap gap-2">
          <View className="flex-row items-center flex-1">
            <Calendar
              size={15}
              color={overdue ? "#EF4444" : "#6B7280"}
            />

            <Text
              className={`text-xs ml-1.5 flex-shrink ${
                overdue ? "text-red-500 font-bold" : "text-gray-500"
              }`}
            >
              {overdue ? "Overdue: " : "Due: "}
              {formatDate(item.dueDate)}
            </Text>
          </View>

          <View
            className="px-3 py-1.5 rounded-full"
            style={{ backgroundColor: `${priorityColor}18` }}
          >
            <Text
              className="text-xs font-bold capitalize"
              style={{ color: priorityColor }}
            >
              {item.priority || "Normal"}
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View className="flex-row justify-between items-center flex-wrap gap-2 mt-3 pt-3 border-t border-gray-100">
          <View className="flex-row items-center flex-1">
            <User size={14} color="#6B7280" />

            <Text
              className="text-xs text-gray-500 ml-1.5 flex-1"
              numberOfLines={1}
            >
              By: {item.createdBy?.name || "Unknown"}
            </Text>
          </View>

          <Text className="text-[11px] text-gray-400">
            {formatDate(item.createdAt)}
          </Text>
        </View>

        {/* Overdue notice */}
        {overdue && (
          <View className="flex-row items-center bg-red-50 rounded-lg p-2 mt-3">
            <AlertCircle size={14} color="#EF4444" />

            <Text className="text-xs font-semibold text-red-500 ml-2">
              This task is past its due date
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // Loading
  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F7FB] items-center justify-center">
        <StatusBar
          barStyle="light-content"
          backgroundColor="#6D4AFF"
        />

        <ActivityIndicator size="large" color="#7B61FF" />

        <Text className="text-gray-500 mt-4 text-sm font-medium">
          Loading employee tasks...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F5F7FB]">
      <StatusBar
        barStyle="light-content"
        backgroundColor="#6D4AFF"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#7B61FF"]}
            tintColor="#7B61FF"
          />
        }
      >
        <View
          className="w-full self-center"
          style={{ maxWidth: isTablet ? 760 : undefined }}
        >
          {/* Purple Header */}
          <View className="bg-[#7B61FF] px-4 pt-3 pb-5 rounded-b-[22px]">
            <View className="flex-row items-center justify-between mb-5">
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                className="flex-row items-center py-2"
              >
                <ArrowLeft size={25} color="white" />

                <Text className="text-white font-semibold ml-1.5 text-base">
                  Back
                </Text>
              </TouchableOpacity>

              <View className="flex-1 px-2">
                <Text
                  className="text-white text-lg font-bold text-center"
                  numberOfLines={1}
                >
                  {employeeName
                    ? `${employeeName}'s Tasks`
                    : "Employee Tasks"}
                </Text>
              </View>

              <View className="w-[60px]" />
            </View>

            {/* Employee Profile */}
            <View className="bg-white rounded-2xl p-3 flex-row items-center shadow-md">
              <Image
                source={{
                  uri: userProfile?.profilePicture
                    ? `${API}/${userProfile.profilePicture}`
                    : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300",
                }}
                className="w-14 h-14 rounded-full bg-gray-200"
              />

              <View className="ml-3 flex-1">
                <Text className="text-base font-bold text-gray-900" numberOfLines={1}>
                  {userProfile?.name || employeeName || "Employee"}
                </Text>

                <Text className="text-xs text-gray-500 mt-1" numberOfLines={2}>
                  {[userProfile?.position, userProfile?.department]
                    .filter(Boolean)
                    .join(" • ") || "Employee"}
                </Text>
              </View>
            </View>
          </View>

          {/* Main Content */}
          <View className="px-4 pt-5 pb-8">
            {/* Overview */}
            <View className="flex-row justify-between items-center mb-4">
              <View>
                <Text className="text-lg font-bold text-gray-900">
                  Task Overview
                </Text>

                <Text className="text-xs text-gray-500 mt-1">
                  Track employee task progress
                </Text>
              </View>

              <View className="bg-violet-100 px-3 py-2 rounded-full flex-row items-center">
                <ClipboardList size={15} color="#7B61FF" />

                <Text className="text-xs font-bold text-violet-700 ml-1.5">
                  {tasks.length} Total
                </Text>
              </View>
            </View>

            {/* Summary Cards */}
            <View className="flex-row flex-wrap gap-2.5 mb-5">
              <SummaryCard
                title="Total Tasks"
                count={tasks.length}
                color="#7B61FF"
                icon={<FileText size={20} color="#7B61FF" />}
              />

              <SummaryCard
                title="Pending"
                count={pendingTasks}
                color="#F59E0B"
                icon={<AlertCircle size={20} color="#F59E0B" />}
              />

              <SummaryCard
                title="In Progress"
                count={inProgressTasks}
                color="#3B82F6"
                icon={<Clock size={20} color="#3B82F6" />}
              />

              <SummaryCard
                title="Completed"
                count={completedTasks}
                color="#7B61FF"
                icon={<CheckCircle size={20} color="#7B61FF" />}
              />
            </View>

            {/* Overdue */}
            {overdueTasks > 0 && (
              <View className="bg-red-50 border border-red-100 rounded-xl p-3 flex-row items-center mb-5">
                <AlertCircle size={19} color="#EF4444" />

                <Text className="text-red-500 text-sm font-semibold ml-2">
                  {overdueTasks} {overdueTasks === 1 ? "task is" : "tasks are"} overdue
                </Text>
              </View>
            )}

            {/* Task heading */}
            <View className="mb-4">
              <Text className="text-lg font-bold text-gray-900">
                All Tasks ({filteredTasks.length})
              </Text>

              <Text className="text-xs text-gray-500 mt-1">
                View and track assigned tasks
              </Text>
            </View>

            {/* Search */}
            <View className="bg-white border border-gray-100 rounded-xl px-3.5 h-12 flex-row items-center mb-3 shadow-sm">
              <Search size={19} color="#9CA3AF" />

              <TextInput
                className="flex-1 ml-2.5 text-sm text-gray-800"
                placeholder="Search tasks..."
                placeholderTextColor="#9CA3AF"
                value={searchText}
                onChangeText={setSearchText}
              />

              {searchText.length > 0 && (
                <TouchableOpacity onPress={() => setSearchText("")}>
                  <XCircle size={18} color="#6B7280" />
                </TouchableOpacity>
              )}
            </View>

            {/* Filters */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 15, gap: 8 }}
            >
              {FILTERS.map((filter) => {
                const active = selectedFilter === filter.value;

                return (
                  <TouchableOpacity
                    key={filter.value}
                    onPress={() => setSelectedFilter(filter.value)}
                    className={`px-4 py-2.5 rounded-full border ${
                      active
                        ? "bg-[#6D4AFF] border-[#6D4AFF]"
                        : "bg-white border-gray-200"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        active ? "text-white" : "text-gray-500"
                      }`}
                    >
                      {filter.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Task List */}
            <View className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100">
              {errorMessage ? (
                <View className="items-center justify-center py-12 px-4">
                  <AlertCircle size={42} color="#EF4444" />

                  <Text className="text-gray-900 font-bold text-base mt-4">
                    Unable to load tasks
                  </Text>

                  <Text className="text-gray-500 text-xs text-center mt-2">
                    {errorMessage}
                  </Text>

                  <TouchableOpacity
                    onPress={loadData}
                    className="bg-[#6D4AFF] rounded-xl px-5 py-3 flex-row items-center mt-5"
                  >
                    <RotateCcw size={16} color="white" />

                    <Text className="text-white font-bold text-sm ml-2">
                      Try Again
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : filteredTasks.length > 0 ? (
                filteredTasks.map(renderTaskItem)
              ) : (
                <View className="items-center justify-center py-12 px-4">
                  <View className="w-20 h-20 rounded-full bg-violet-50 items-center justify-center mb-3">
                    <FileText size={38} color="#A99BEF" />
                  </View>

                  <Text className="text-gray-900 text-base font-bold">
                    {tasks.length === 0
                      ? "No Tasks Found"
                      : "No Matching Tasks"}
                  </Text>

                  <Text className="text-gray-500 text-sm text-center mt-2 leading-5">
                    {tasks.length === 0
                      ? "There are no tasks assigned to this employee yet."
                      : "Try changing your search or selected filter."}
                  </Text>

                  {(searchText || selectedFilter !== "all") && (
                    <TouchableOpacity
                      onPress={() => {
                        setSearchText("");
                        setSelectedFilter("all");
                      }}
                      className="bg-violet-100 px-5 py-2.5 rounded-xl mt-4"
                    >
                      <Text className="text-violet-700 text-xs font-bold">
                        Clear Filters
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>

            {/* Footer */}
            {tasks.length > 0 && !errorMessage && (
              <Text className="text-center text-gray-400 text-xs mt-4">
                Showing {filteredTasks.length} of {tasks.length} tasks
              </Text>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default EmployeeTaskScreen;
