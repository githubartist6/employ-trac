import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  RefreshControl,
  StyleSheet,
} from "react-native";
import {
  Search,
  Calendar,
  FileText,
  CheckCircle,
  AlertTriangle,
  User,
  Bell,
  MessageCircle,
} from "lucide-react-native";
import {
  useNavigation,
  NavigationProp,
  useFocusEffect,
} from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";

interface UserProfile {
  name: string;
}

interface SectionItem {
  type: string;
  data?: any[];
}

const AdminDashboard = () => {
  const navigation = useNavigation();
  const parentNavigation =
    navigation.getParent<NavigationProp<RootStackParamList>>();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [employeeStats, setEmployeeStats] = useState<any | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [loadingLeaves, setLoadingLeaves] = useState(false);
  const [leavesError, setLeavesError] = useState<string | null>(null);
  const [reimbursements, setReimbursements] = useState<any[]>([]);
  const [loadingReimbursements, setLoadingReimbursements] = useState(false);
  const [reimbursementsError, setReimbursementsError] = useState<string | null>(
    null
  );
  const [attendances, setAttendances] = useState<any[]>([]);
  const [loadingAttendances, setLoadingAttendances] = useState(false);
  const [attendancesError, setAttendancesError] = useState<string | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const fetchOverview = async () => {
    setLoadingStats(true);
    setStatsError(null);
    try {
      const res = await fetch(`https://employ-trac.onrender.com/admin/overview`);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success && body.data) {
        setEmployeeStats(body.data);
      } else if (body && body.data) {
        setEmployeeStats(body.data);
      } else {
        setStatsError("Invalid response from server");
      }
    } catch (err: any) {
      setStatsError(err.message || "Failed to fetch overview");
    } finally {
      setLoadingStats(false);
      setRefreshing(false);
    }
  };

  const fetchRecentLeaves = async () => {
    setLoadingLeaves(true);
    setLeavesError(null);
    try {
      const res = await fetch(`https://employ-trac.onrender.com/admin/recent-leaves`);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success && body.data) {
        const formattedLeaves = body.data.map((leave: any) => {
          const start = new Date(leave.startDate);
          const end = new Date(leave.endDate);
          const days =
            Math.ceil(
              (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
            ) + 1;
          return {
            id: leave._id,
            employeeName: leave.employee.name,
            profilePicture: leave.employee.profilePicture
              ? `https://employ-trac.onrender.com/${leave.employee.profilePicture}`
              : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
            type: leave.leaveType,
            startDate: leave.startDate.split("T")[0],
            endDate: leave.endDate.split("T")[0],
            days: days,
            status: leave.status,
          };
        });
        setLeaveRequests(formattedLeaves);
      } else {
        setLeavesError("Invalid response from server");
      }
    } catch (err: any) {
      setLeavesError(err.message || "Failed to fetch recent leaves");
    } finally {
      setLoadingLeaves(false);
    }
  };

  const fetchRecentReimbursements = async () => {
    setLoadingReimbursements(true);
    setReimbursementsError(null);
    try {
      const res = await fetch(
        `https://employ-trac.onrender.com/admin/recent-reimbursements`
      );
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success && body.data) {
        const formattedReimbursements = body.data.map((reimburse: any) => ({
          id: reimburse._id,
          employeeName: reimburse.employee.name,
          profilePicture: reimburse.employee.profilePicture
            ? `https://employ-trac.onrender.com/${reimburse.employee.profilePicture}`
            : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
          category: reimburse.reimburseType,
          amount: ` ₹${reimburse.totalAmount}`,
          date: reimburse.createdAt.split("T")[0],
          status: reimburse.status,
        }));
        setReimbursements(formattedReimbursements);
      } else {
        setReimbursementsError("Invalid response from server");
      }
    } catch (err: any) {
      setReimbursementsError(
        err.message || "Failed to fetch recent reimbursements"
      );
    } finally {
      setLoadingReimbursements(false);
    }
  };

  const fetchRecentAttendances = async () => {
    setLoadingAttendances(true);
    setAttendancesError(null);
    try {
      const res = await fetch(
        `https://employ-trac.onrender.com/admin/recent-attendance`
      );
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success && body.data) {
        // Process attendance data if needed
        const formattedAttendances = body.data.map((attendance: any) => ({
          id: attendance._id,
          employeeName: attendance.employee.name,
          profilePicture: attendance.employee.profilePicture
            ? `https://employ-trac.onrender.com/${attendance.employee.profilePicture}`
            : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
          date: attendance.date.split("T")[0],
          checkInTime: attendance.checkInTime,
          checkOutTime: attendance.checkOutTime,
          totalHours: attendance.totalHours,
          status: attendance.status,
        }));
        setAttendances(formattedAttendances);
      } else {
        setAttendancesError("Invalid response from server");
      }
    } catch (err: any) {
      setAttendancesError(err.message || "Failed to fetch recent attendances");
    } finally {
      setLoadingAttendances(false);
    }
  };

  const fetchUnreadNotifications = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;
      const response = await fetch(
        `https://employ-trac.onrender.com/notifications/admin`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      const unreadCount = data.notifications.filter(
        (n: any) => !n.isRead
      ).length;
      setUnreadNotifications(unreadCount);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
    }
  };

  useEffect(() => {
    fetchOverview();
    fetchRecentLeaves();
    fetchRecentReimbursements();
    fetchRecentAttendances();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchUnreadNotifications();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchOverview();
    fetchRecentLeaves();
    fetchRecentReimbursements();
    fetchRecentAttendances();
  };

  const getGreeting = () => {
    const now = new Date();
    const hour = now.getHours();
    if (hour < 12) {
      return "Good Morning";
    } else if (hour < 18) {
      return "Good Afternoon";
    } else {
      return "Good Evening";
    }
  };

  const handleAdminNotification = () => {
    parentNavigation?.navigate("AdminNotificationScreen");
  };

  // Filtered data based on search query
  const filteredLeaveRequests = useMemo(() => {
    if (!searchQuery) return leaveRequests;
    return leaveRequests.filter(
      (leave) =>
        leave.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        leave.type.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [leaveRequests, searchQuery]);

  const filteredReimbursements = useMemo(() => {
    if (!searchQuery) return reimbursements;
    return reimbursements.filter(
      (reimburse) =>
        reimburse.employeeName
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        reimburse.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [reimbursements, searchQuery]);

  const filteredAttendances = useMemo(() => {
    if (!searchQuery) return attendances;
    return attendances.filter((attendance) =>
      attendance.employeeName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [attendances, searchQuery]);

  // Render employee stats cards
  const renderStatCard = (
    title: string,
    value: number | string,
    icon: React.ReactNode
  ) => (
    <View className="bg-white rounded-xl p-4 shadow-sm flex-1 min-w-0">
      <View className="flex-col items-center mb-2">
        {icon}
        <Text className="mt-1 text-gray-500 text-sm text-center">{title}</Text>
      </View>
      <Text className="text-2xl font-bold text-gray-800 text-center">
        {value}
      </Text>
    </View>
  );

  // Render a pending item (leave request or reimbursement)
  const renderPendingItem = ({ item }: { item: any }) => (
    <View className="bg-white rounded-xl p-4 mb-3 shadow-sm">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Image
            source={{ uri: item.profilePicture }}
            className="w-10 h-10 rounded-full"
          />
          <View className="ml-3">
            <Text className="font-semibold text-gray-800">
              {item.employeeName}
            </Text>
            <Text className="text-gray-500 text-sm">
              {item.type
                ? `${item.type} (${item.days} days)`
                : `${item.category}: ${item.amount}`}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          className="bg-blue-50 px-3 py-1 rounded-full"
          onPress={() => {
            if (item.type) {
              parentNavigation?.navigate("LeaveDetail", { leaveId: item.id });
            } else {
              parentNavigation?.navigate("ReimburseDetail", {
                reimburseId: item.id,
              });
            }
          }}
        >
          <Text className="text-blue-600 text-sm font-medium">Review</Text>
        </TouchableOpacity>
      </View>

      <View className="flex-row mt-3 pt-3 border-t border-gray-100">
        <View className="flex-row items-center mr-4">
          <Calendar size={16} color="#9CA3AF" />
          <Text className="text-gray-500 text-sm ml-1">
            {item.startDate ? `${item.startDate} - ${item.endDate}` : item.date}
          </Text>
        </View>
      </View>
    </View>
  );

  // Render attendance anomaly
  const renderRecentAttendance = ({ item }: { item: any }) => (
    <View className="bg-white rounded-xl p-4 mb-3 shadow-sm">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Image
            source={{ uri: item.profilePicture }}
            className="w-10 h-10 rounded-full"
          />
          <View className="ml-3">
            <Text className="font-semibold text-gray-800">
              {item.employeeName}
            </Text>
            <Text className="text-gray-500 text-sm">{item.date}</Text>
          </View>
        </View>
        {/* Status badge (Present / Late / Absent) */}
        <View
          className={`px-3 py-1 rounded-full ${
            item.status === "Late"
              ? "bg-yellow-50"
              : item.status === "Absent"
                ? "bg-red-50"
                : "bg-green-50"
          }`}
        >
          <Text
            className={`text-sm font-medium ${
              item.status === "Late"
                ? "text-yellow-600"
                : item.status === "Absent"
                  ? "text-red-600"
                  : "text-green-600"
            }`}
          >
            {item.status ?? "Present"}
          </Text>
        </View>
      </View>

      <View className="flex-row mt-3 pt-3 border-t border-gray-100 items-center">
        <View className="flex-row items-center mr-4">
          <Calendar size={16} color="#9CA3AF" />
          <Text className="text-gray-500 text-sm ml-1">{item.date}</Text>
        </View>

        <View className="flex-row items-center mr-4">
          <CheckCircle size={16} color="#10B981" />
          <Text className="text-gray-500 text-sm ml-1">
            {item.checkInTime ?? "—"}
          </Text>
        </View>

        <View className="flex-row items-center mr-4">
          <FileText size={16} color="#6B7280" />
          <Text className="text-gray-500 text-sm ml-1">
            {item.checkOutTime ?? "—"}
          </Text>
        </View>

        <View className="flex-row items-center">
          <AlertTriangle size={16} color="#F59E0B" />
          <Text className="text-gray-500 text-sm ml-1">
            {item.totalHours ? `${item.totalHours} hrs` : "—"}
          </Text>
        </View>
      </View>
    </View>
  );

  // Data for FlatList sections
  const sections = useMemo(() => {
    const data: SectionItem[] = [{ type: "stats" }, { type: "filters" }];

    if (activeFilter === "all" || activeFilter === "leave") {
      data.push({ type: "leaves", data: filteredLeaveRequests.slice(0, 3) });
    }

    if (activeFilter === "all" || activeFilter === "reimbursement") {
      data.push({
        type: "reimbursements",
        data: filteredReimbursements.slice(0, 3),
      });
    }

    if (activeFilter === "all" || activeFilter === "attendance") {
      data.push({ type: "attendances", data: attendances.slice(0, 3) });
    }

    return data;
  }, [
    activeFilter,
    filteredLeaveRequests,
    filteredReimbursements,
    attendances,
    employeeStats,
  ]);

  // Render section
  const renderSection = ({ item }: { item: any }) => {
    if (item.type === "stats") {
      return (
        <View className="mb-6">
          <Text className="text-lg font-bold text-gray-800 mb-4">
            Employee Overview
          </Text>
          <View className="flex-row justify-between">
            <View className="flex-1 mr-2">
              {renderStatCard(
                "Total Employees",
                loadingStats
                  ? "..."
                  : statsError
                    ? "!"
                    : (employeeStats?.totalEmployees ?? 0),
                <User size={20} color="#2196F3" />
              )}
            </View>
            <View className="flex-1 mr-2">
              {renderStatCard(
                "Present Today",
                loadingStats
                  ? "..."
                  : statsError
                    ? "!"
                    : (employeeStats?.presentToday ?? 0),
                <CheckCircle size={20} color="#10B981" />
              )}
            </View>
            <View className="flex-1">
              {renderStatCard(
                "On Leave Today",
                loadingStats
                  ? "..."
                  : statsError
                    ? "!"
                    : (employeeStats?.onLeave ?? 0),
                <FileText size={20} color="#F59E0B" />
              )}
            </View>
          </View>
        </View>
      );
    }

    if (item.type === "filters") {
      return (
        <View className="mb-4">
          <View className="flex-row">
            <TouchableOpacity
              className={`mr-2 px-4 py-2 rounded-full ${activeFilter === "all" ? "bg-blue-500" : "bg-gray-200"}`}
              onPress={() => setActiveFilter("all")}
            >
              <Text
                className={`${activeFilter === "all" ? "text-white" : "text-gray-700"}`}
              >
                All
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`mr-2 px-4 py-2 rounded-full ${activeFilter === "leave" ? "bg-blue-500" : "bg-gray-200"}`}
              onPress={() => setActiveFilter("leave")}
            >
              <Text
                className={`${activeFilter === "leave" ? "text-white" : "text-gray-700"}`}
              >
                Leave Requests
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`mr-2 px-4 py-2 rounded-full ${activeFilter === "reimbursement" ? "bg-blue-500" : "bg-gray-200"}`}
              onPress={() => setActiveFilter("reimbursement")}
            >
              <Text
                className={`${activeFilter === "reimbursement" ? "text-white" : "text-gray-700"}`}
              >
                Reimbursements
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`px-4 py-2 rounded-full ${activeFilter === "attendance" ? "bg-blue-500" : "bg-gray-200"}`}
              onPress={() => setActiveFilter("attendance")}
            >
              <Text
                className={`${activeFilter === "attendance" ? "text-white" : "text-gray-700"}`}
              >
                Attendances
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (item.type === "leaves") {
      return (
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-bold text-gray-800">
              Recent Leaves
            </Text>
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => parentNavigation?.navigate("AdminLeave")}
            >
              <Text className="text-blue-500 mr-1">View All</Text>
            </TouchableOpacity>
          </View>
          {item.data.map((leave: any) => (
            <View key={leave.id}>{renderPendingItem({ item: leave })}</View>
          ))}
        </View>
      );
    }

    if (item.type === "reimbursements") {
      return (
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-bold text-gray-800">
              Recent Reimbursements
            </Text>
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => parentNavigation?.navigate("AdminReimburse")}
            >
              <Text className="text-blue-500 mr-1">View All</Text>
            </TouchableOpacity>
          </View>
          {item.data.map((reimburse: any) => (
            <View key={reimburse.id}>
              {renderPendingItem({ item: reimburse })}
            </View>
          ))}
        </View>
      );
    }

    if (item.type === "attendances") {
      return (
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-bold text-gray-800">
              Recent Attendances
            </Text>
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => parentNavigation?.navigate("AdminAttendance")}
            >
              <Text className="text-blue-500 mr-1">View All</Text>
            </TouchableOpacity>
          </View>
          {item.data.map((attendance: any) => (
            <View key={attendance.id}>
              {renderRecentAttendance({ item: attendance })}
            </View>
          ))}
        </View>
      );
    }

    return null;
  };

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View
        style={{ backgroundColor: "#7B61FF" }}
        className="pt-12 pb-6 px-4 shadow-sm"
      >
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-1">
            <Text className="text-2xl font-bold text-white">
              Admin Dashboard
            </Text>
            <Text className="text-white text-sm">
              {getGreeting()}, Administrator
            </Text>
          </View>
          <View className="flex-row">
            <TouchableOpacity
              className="w-10 h-10 rounded-full bg-blue-100 items-center justify-center"
              onPress={handleAdminNotification}
            >
              <Bell size={20} color="#7B61FF" />
              {unreadNotifications > 0 && (
                <View className="absolute -top-1 -right-1 bg-red-500 rounded-full w-5 h-5 items-center justify-center">
                  <Text className="text-white text-xs font-bold">
                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <View className="relative">
          <TextInput
            className="bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-4 text-gray-700 text-base"
            placeholder="Search employees, requests..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <View className="absolute left-4 top-4">
            <Search size={20} color="#9CA3AF" />
          </View>
        </View>
      </View>

      <FlatList
        className="flex-1 px-4 py-4"
        data={sections as SectionItem[]}
        renderItem={renderSection}
        keyExtractor={(item, index) => `${item.type}-${index}`}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </View>
  );
};

export default AdminDashboard;
