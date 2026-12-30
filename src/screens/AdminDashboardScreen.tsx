import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  RefreshControl,
  ScrollView,
  Animated,
} from "react-native";
import {
  Search,
  Calendar,
  FileText,
  CheckCircle,
  AlertTriangle,
  User,
  Bell,
  X,
  RefreshCw,
} from "lucide-react-native";
import {
  useNavigation,
  NavigationProp,
  useFocusEffect,
} from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";

interface SectionItem {
  type: string;
  data?: any[];
}

const API_URL = "https://employ-trac.onrender.com";
const HIDDEN_NOTIFICATIONS_KEY = "admin_hidden_notifications";
const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D";

const isAttendanceNotification = (item: any): boolean => {
  const type = (item?.type || "").toLowerCase();
  const title = (item?.title || "").toLowerCase();
  const message = (item?.message || "").toLowerCase();

  return (
    type.includes("attendance") ||
    title.includes("check-in") ||
    title.includes("check in") ||
    title.includes("check-out") ||
    title.includes("check out") ||
    title.includes("attendance") ||
    message.includes("checked in") ||
    message.includes("checked out")
  );
};

const isNotificationRead = (item: any, userId?: string | null): boolean => {
  if (typeof item?.isRead === "boolean") return item.isRead;
  if (typeof item?.read === "boolean") return item.read;
  if (typeof item?.is_read === "boolean") return item.is_read;
  if (Array.isArray(item?.readBy) && userId) {
    return item.readBy.some((id: any) => String(id) === String(userId));
  }
  return false;
};

const getStatusStyles = (status?: string) => {
  const normalized = (status || "pending").toLowerCase();
  if (normalized === "approved") {
    return { bg: "bg-green-50", text: "text-green-600", label: "Approved" };
  }
  if (normalized === "rejected") {
    return { bg: "bg-red-50", text: "text-red-600", label: "Rejected" };
  }
  return { bg: "bg-yellow-50", text: "text-yellow-700", label: "Pending" };
};

const SkeletonBlock = ({
  className = "",
  style = {},
}: {
  className?: string;
  style?: any;
}) => {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ opacity }, style]}
      className={`bg-gray-200 rounded-md ${className}`}
    />
  );
};

const SkeletonCard = () => (
  <View className="bg-white rounded-xl p-4 mb-3 shadow-sm">
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center flex-1">
        <SkeletonBlock className="w-10 h-10 rounded-full" />
        <View className="ml-3 flex-1">
          <SkeletonBlock className="h-3.5 w-32 mb-2" />
          <SkeletonBlock className="h-3 w-24" />
        </View>
      </View>
      <SkeletonBlock className="h-6 w-16 rounded-full" />
    </View>
    <View className="mt-3 pt-3 border-t border-gray-100">
      <SkeletonBlock className="h-3 w-40" />
    </View>
  </View>
);

const AdminDashboard = () => {
  const navigation = useNavigation();
  const parentNavigation =
    navigation.getParent<NavigationProp<RootStackParamList>>();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [employeeStats, setEmployeeStats] = useState<any | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [loadingLeaves, setLoadingLeaves] = useState(true);
  const [leavesError, setLeavesError] = useState<string | null>(null);

  const [reimbursements, setReimbursements] = useState<any[]>([]);
  const [loadingReimbursements, setLoadingReimbursements] = useState(true);
  const [reimbursementsError, setReimbursementsError] = useState<string | null>(
    null
  );

  const [attendances, setAttendances] = useState<any[]>([]);
  const [loadingAttendances, setLoadingAttendances] = useState(true);
  const [attendancesError, setAttendancesError] = useState<string | null>(null);

  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const navigateSafe = useCallback(
    (routeName: string, params?: any) => {
      const targetNav: any = parentNavigation ?? navigation;
      if (targetNav?.navigate) {
        if (params) targetNav.navigate(routeName, params);
        else targetNav.navigate(routeName);
      }
    },
    [parentNavigation, navigation]
  );

  const fetchOverview = async () => {
    setLoadingStats(true);
    setStatsError(null);
    try {
      const res = await fetch(`${API_URL}/admin/overview`);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.data) {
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
      const res = await fetch(`${API_URL}/admin/recent-leaves`);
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
            employeeName: leave.employee?.name || "Employee",
            profilePicture: leave.employee?.profilePicture
              ? `${API_URL}/${leave.employee.profilePicture}`
              : DEFAULT_AVATAR,
            type: leave.leaveType,
            startDate: String(leave.startDate || "").split("T")[0],
            endDate: String(leave.endDate || "").split("T")[0],
            days,
            status: leave.status,
          };
        });
        setLeaveRequests(formattedLeaves);
      } else {
        setLeavesError("Unable to load leaves");
      }
    } catch {
      setLeavesError("Failed to load recent leaves");
    } finally {
      setLoadingLeaves(false);
    }
  };

  const fetchRecentReimbursements = async () => {
    setLoadingReimbursements(true);
    setReimbursementsError(null);
    try {
      const res = await fetch(`${API_URL}/admin/recent-reimbursements`);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success && body.data) {
        const formattedReimbursements = body.data.map((reimburse: any) => ({
          id: reimburse._id,
          employeeName: reimburse.employee?.name || "Employee",
          profilePicture: reimburse.employee?.profilePicture
            ? `${API_URL}/${reimburse.employee.profilePicture}`
            : DEFAULT_AVATAR,
          category: reimburse.reimburseType,
          amount: ` ₹${reimburse.totalAmount}`,
          date: String(reimburse.createdAt || "").split("T")[0],
          status: reimburse.status,
        }));
        setReimbursements(formattedReimbursements);
      } else {
        setReimbursementsError("Unable to load reimbursements");
      }
    } catch {
      setReimbursementsError("Failed to load recent reimbursements");
    } finally {
      setLoadingReimbursements(false);
    }
  };

  const fetchRecentAttendances = async () => {
    setLoadingAttendances(true);
    setAttendancesError(null);
    try {
      const res = await fetch(`${API_URL}/admin/recent-attendance`);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success && body.data) {
        const formattedAttendances = body.data.map((attendance: any) => ({
          id: attendance._id,
          employeeId: attendance.employee?._id || attendance.employee,
          employeeName: attendance.employee?.name || "Employee",
          profilePicture: attendance.employee?.profilePicture
            ? `${API_URL}/${attendance.employee.profilePicture}`
            : DEFAULT_AVATAR,
          date: String(attendance.date || "").split("T")[0],
          checkInTime: attendance.checkInTime,
          checkOutTime: attendance.checkOutTime,
          totalHours: attendance.totalHours,
          status: attendance.status,
        }));
        setAttendances(formattedAttendances);
      } else {
        setAttendancesError("Unable to load attendances");
      }
    } catch {
      setAttendancesError("Failed to load recent attendances");
    } finally {
      setLoadingAttendances(false);
    }
  };

  const fetchUnreadNotifications = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const userId = await AsyncStorage.getItem("userId");
      if (!token) return;

      const response = await fetch(`${API_URL}/notifications/admin`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) return;

      const data = await response.json();
      const allNotifications =
        data?.notifications || data?.data || (Array.isArray(data) ? data : []);

      const hiddenKey = userId ? `${HIDDEN_NOTIFICATIONS_KEY}_${userId}` : HIDDEN_NOTIFICATIONS_KEY;
      const savedHidden = await AsyncStorage.getItem(hiddenKey);
      const hiddenIds: string[] = savedHidden ? JSON.parse(savedHidden).map(String) : [];

      const unreadCount = allNotifications.filter(
       (n: any) => n?._id && !isNotificationRead(n, userId) && !hiddenIds.includes(String(n._id))).length;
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
    useCallback(() => {
      fetchUnreadNotifications();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchOverview();
    fetchRecentLeaves();
    fetchRecentReimbursements();
    fetchRecentAttendances();
    fetchUnreadNotifications();
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  const filteredLeaveRequests = useMemo(() => {
    if (!searchQuery) return leaveRequests;
    const q = searchQuery.toLowerCase();
    return leaveRequests.filter(
      (leave) =>
        leave.employeeName.toLowerCase().includes(q) ||
        leave.type.toLowerCase().includes(q)
    );
  }, [leaveRequests, searchQuery]);

  const filteredReimbursements = useMemo(() => {
    if (!searchQuery) return reimbursements;
    const q = searchQuery.toLowerCase();
    return reimbursements.filter(
      (reimburse) =>
        reimburse.employeeName.toLowerCase().includes(q) ||
        reimburse.category.toLowerCase().includes(q)
    );
  }, [reimbursements, searchQuery]);

  const filteredAttendances = useMemo(() => {
    if (!searchQuery) return attendances;
    const q = searchQuery.toLowerCase();
    return attendances.filter((attendance) =>
      attendance.employeeName.toLowerCase().includes(q)
    );
  }, [attendances, searchQuery]);

  const pendingLeaveCount = useMemo(
    () =>
      leaveRequests.filter(
        (l) => !l.status || l.status.toLowerCase() === "pending"
      ).length,
    [leaveRequests]
  );

  const pendingReimbursementCount = useMemo(
    () =>
      reimbursements.filter(
        (r) => !r.status || r.status.toLowerCase() === "pending"
      ).length,
    [reimbursements]
  );

  const renderStatCard = (
    title: string,
    value: number | string,
    icon: React.ReactNode,
    onPress?: () => void
  ) => (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      className="bg-white rounded-xl p-3 shadow-sm"
      style={{ width: "100%", minHeight: 115, justifyContent: "center" }}
    >
      <View className="flex-col items-center mb-2">
        {icon}
        <Text className="mt-1 text-gray-500 text-sm text-center">{title}</Text>
      </View>
      {loadingStats && !refreshing ? (
        <SkeletonBlock className="h-7 w-12 self-center mt-1" />
      ) : (
        <Text className="text-2xl font-bold text-gray-800 text-center">
          {value}
        </Text>
      )}
    </TouchableOpacity>
  );

  const renderEmptyCard = (message: string) => (
    <View className="bg-white rounded-xl p-5 mb-3 shadow-sm items-center justify-center">
      <Text className="text-gray-400 text-sm">{message}</Text>
    </View>
  );

  const renderErrorCard = (message: string, onRetry: () => void) => (
    <View className="bg-white rounded-xl p-4 mb-3 shadow-sm flex-row items-center justify-between border-l-4 border-red-400">
      <Text className="text-gray-600 text-sm flex-1 mr-3">{message}</Text>
      <TouchableOpacity
        onPress={onRetry}
        className="flex-row items-center bg-red-50 px-3 py-1.5 rounded-full"
      >
        <RefreshCw size={13} color="#DC2626" />
        <Text className="text-red-600 text-xs font-semibold ml-1">Retry</Text>
      </TouchableOpacity>
    </View>
  );

const renderPendingItem = ({ item }: { item: any }) => {
    const badge = getStatusStyles(item.status);
    const isLeave = Boolean(item.type);

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          if (isLeave) {
            navigateSafe("AdminLeave", { leaveId: item.id });
          } else {
            navigateSafe("AdminReimburse", { reimburseId: item.id });
          }
        }}
        className="bg-white rounded-xl p-4 mb-3 shadow-sm"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-2">
            <Image
              source={{ uri: item.profilePicture }}
              className="w-10 h-10 rounded-full"
            />
            <View className="ml-3 flex-1">
              <Text
                className="font-semibold text-gray-800"
                numberOfLines={1}
              >
                {item.employeeName}
              </Text>
              <Text className="text-gray-500 text-sm" numberOfLines={1}>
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

        <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-gray-100">
          <View className="flex-row items-center mr-4">
            <Calendar size={16} color="#9CA3AF" />
            <Text className="text-gray-500 text-sm ml-1">
              {item.startDate ? `${item.startDate} - ${item.endDate}` : item.date}
            </Text>
          </View>
          <View className={`px-2.5 py-0.5 rounded-full ${badge.bg}`}>
            <Text className={`text-xs font-medium ${badge.text}`}>
              {badge.label}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderRecentAttendance = ({ item }: { item: any }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        navigateSafe("AdminAttendance", {
          employeeId: item.employeeId,
          focusDate: item.date,
        });
      }}
      className="bg-white rounded-xl p-4 mb-3 shadow-sm"
    >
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
    </TouchableOpacity>
  );

  const sections = useMemo(() => {
    const data: SectionItem[] = [{ type: "filters" }];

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
      data.push({ type: "attendances", data: filteredAttendances.slice(0, 3) });
    }

    return data;
  }, [
    activeFilter,
    filteredLeaveRequests,
    filteredReimbursements,
    filteredAttendances,
  ]);

  const renderSection = ({ item }: { item: SectionItem }) => {
    if (item.type === "filters") {
      return (
        <View className="mb-4">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingRight: 10 }}
          >
            <TouchableOpacity
              className={`mr-2 px-4 py-2 rounded-full ${
                activeFilter === "all" ? "bg-blue-500" : "bg-gray-200"
              }`}
              onPress={() => setActiveFilter("all")}
            >
              <Text
                className={
                  activeFilter === "all" ? "text-white" : "text-gray-700"
                }
              >
                All
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`mr-2 px-4 py-2 rounded-full ${
                activeFilter === "leave" ? "bg-blue-500" : "bg-gray-200"
              }`}
              onPress={() => setActiveFilter("leave")}
            >
              <Text
                className={
                  activeFilter === "leave" ? "text-white" : "text-gray-700"
                }
              >
                Leave Requests ({filteredLeaveRequests.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`mr-2 px-4 py-2 rounded-full ${
                activeFilter === "reimbursement" ? "bg-blue-500" : "bg-gray-200"
              }`}
              onPress={() => setActiveFilter("reimbursement")}
            >
              <Text
                className={
                  activeFilter === "reimbursement"
                    ? "text-white"
                    : "text-gray-700"
                }
              >
                Reimbursements ({filteredReimbursements.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`px-4 py-2 rounded-full ${
                activeFilter === "attendance" ? "bg-blue-500" : "bg-gray-200"
              }`}
              onPress={() => setActiveFilter("attendance")}
            >
              <Text
                className={
                  activeFilter === "attendance" ? "text-white" : "text-gray-700"
                }
              >
                Attendances ({filteredAttendances.length})
              </Text>
            </TouchableOpacity>
          </ScrollView>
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
              onPress={() => navigateSafe("AdminLeave")}
            >
              <Text className="text-blue-500 mr-1">View All</Text>
            </TouchableOpacity>
          </View>
          {loadingLeaves && !refreshing ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : leavesError ? (
            renderErrorCard(leavesError, fetchRecentLeaves)
          ) : item.data && item.data.length > 0 ? (
            item.data.map((leave: any) => (
              <View key={leave.id}>{renderPendingItem({ item: leave })}</View>
            ))
          ) : (
            renderEmptyCard(
              searchQuery
                ? "No matching leave requests found"
                : "No recent leave requests"
            )
          )}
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
              onPress={() => navigateSafe("AdminReimburse")}
            >
              <Text className="text-blue-500 mr-1">View All</Text>
            </TouchableOpacity>
          </View>
          {loadingReimbursements && !refreshing ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : reimbursementsError ? (
            renderErrorCard(reimbursementsError, fetchRecentReimbursements)
          ) : item.data && item.data.length > 0 ? (
            item.data.map((reimburse: any) => (
              <View key={reimburse.id}>
                {renderPendingItem({ item: reimburse })}
              </View>
            ))
          ) : (
            renderEmptyCard(
              searchQuery
                ? "No matching reimbursements found"
                : "No recent reimbursements"
            )
          )}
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
              onPress={() => navigateSafe("AdminAttendance")}
            >
              <Text className="text-blue-500 mr-1">View All</Text>
            </TouchableOpacity>
          </View>
          {loadingAttendances && !refreshing ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : attendancesError ? (
            renderErrorCard(attendancesError, fetchRecentAttendances)
          ) : item.data && item.data.length > 0 ? (
            item.data.map((attendance: any) => (
              <View key={attendance.id}>
                {renderRecentAttendance({ item: attendance })}
              </View>
            ))
          ) : (
            renderEmptyCard(
              searchQuery
                ? "No matching attendance records found"
                : "No recent attendance records"
            )
          )}
        </View>
      );
    }

    return null;
  };

  const pendingParts: string[] = [];
  if (pendingLeaveCount > 0) pendingParts.push(`${pendingLeaveCount} Leave`);
  if (pendingReimbursementCount > 0) {
    pendingParts.push(`${pendingReimbursementCount} Reimbursement`);
  }

  return (
    <View className="flex-1 bg-gray-50">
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
              onPress={() => navigateSafe("AdminNotificationScreen")}
            >
              <Bell size={20} color="#7B61FF" />
              {unreadNotifications > 0 && (
                <View
                  pointerEvents="none"
                  className="absolute -top-1 -right-1 bg-red-500 rounded-full w-5 h-5 items-center justify-center"
                >
                  <Text className="text-white text-xs font-bold">
                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View className="relative">
          <TextInput
            className="bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-11 py-4 text-gray-700 text-base"
            placeholder="Search employees, requests..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <View className="absolute left-4 top-4">
            <Search size={20} color="#9CA3AF" />
          </View>
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery("")}
              className="absolute right-3 top-3.5 p-1 rounded-full bg-gray-200"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={16} color="#4B5563" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        className="flex-1 px-4"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 20 }}
        data={sections}
        renderItem={renderSection}
        keyExtractor={(item, index) => `${item.type}-${index}`}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View className="mb-6">
            <Text className="text-lg font-bold text-gray-800 mb-4">
              Employee Overview
            </Text>

            <View className="flex-row justify-between">
              <View className="flex-1 mr-2">
                {renderStatCard(
                  "Total Employees",
                  statsError ? "!" : employeeStats?.totalEmployees ?? 0,
                  <User size={20} color="#2196F3" />,
                  () => {
                    Haptics.selectionAsync().catch(() => {});
                    navigateSafe("UserManagement");
                  }
                )}
              </View>

              <View className="flex-1 mr-2">
                {renderStatCard(
                  "Present Today",
                  statsError ? "!" : employeeStats?.presentToday ?? 0,
                  <CheckCircle size={20} color="#10B981" />,
                  () => {
                    Haptics.selectionAsync().catch(() => {});
                    navigateSafe("AdminAttendance");
                  }
                )}
              </View>

              <View className="flex-1">
                {renderStatCard(
                  "On Leave Today",
                  statsError ? "!" : employeeStats?.onLeave ?? 0,
                  <FileText size={20} color="#F59E0B" />,
                  () => {
                    Haptics.selectionAsync().catch(() => {});
                    navigateSafe("AdminLeave");
                  }
                )}
              </View>
            </View>

            {pendingParts.length > 0 && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  setActiveFilter(
                    pendingLeaveCount > 0 ? "leave" : "reimbursement"
                  )
                }
                className="mt-4 bg-white rounded-xl px-4 py-3 shadow-sm border-l-4 border-orange-400 flex-row items-center justify-between"
              >
                <View className="flex-row items-center flex-1 mr-2">
                  <AlertTriangle size={16} color="#F59E0B" />
                  <Text className="text-gray-700 text-sm font-medium ml-2">
                    {pendingParts.join(" & ")} request
                    {pendingLeaveCount + pendingReimbursementCount > 1
                      ? "s"
                      : ""}{" "}
                    pending
                  </Text>
                </View>
                <Text className="text-blue-500 text-xs font-semibold">
                  View
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </View>
  );
};

export default AdminDashboard;