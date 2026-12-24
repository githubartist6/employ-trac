import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  FileText,
  Wallet,
  Clock,
  CheckCircle,
  XCircle,
  Bell,
} from "lucide-react-native";
import AttendanceCheckIn from "../components/AttendanceCheckIn";

interface UserProfile {
  name: string;
  email: string;
  position?: string;
  phone?: string;
  address?: string;
  _id: string;
  avatar?: string;
  profilePicture?: string;
  department?: string;
  employeeId?: string;
}

interface AttendanceSummary {
  present: number;
  absent: number;
  leave: number;
  total: number;
}

interface Leave {
  id: string;
  type: string;
  dates: string;
  status: string;
}

interface Reimbursement {
  id: string;
  title: string;
  totalAmount: string;
  date: string;
  status: string;
}

interface AttendanceRecord {
  id: string;
  date: string;
  checkInTime: string;
  checkOutTime: string;
  totalHours: number;
  status: string;
}

const EmployeeDashboardScreen = () => {
  const navigation = useNavigation();
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState("09:00 AM");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [attendanceSummary, setAttendanceSummary] =
    useState<AttendanceSummary | null>(null);
  const [recentLeaves, setRecentLeaves] = useState<Leave[]>([]);
  const [pendingReimbursements, setPendingReimbursements] = useState<
    Reimbursement[]
  >([]);
  const [recentAttendance, setRecentAttendance] = useState<AttendanceRecord[]>(
    []
  );
  const [unreadNotifications, setUnreadNotifications] = useState(0);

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

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchUnreadNotifications();
    }, [])
  );

  const fetchDashboardData = async (isRefreshing = false) => {
    try {
      if (isRefreshing) {
        setRefreshing(true);
      }

      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "No authentication token found. Please login again."
        );
        (navigation as any).navigate("EmployeeLogin");
        return;
      }

      const response = await fetch(
        `https://employ-trac.onrender.com/employee/dashboard`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch dashboard data");
      }

      const data = await response.json();
      if (data.success) {
        setUserProfile(data.data.profile);
        setAttendanceSummary(data.data.attendanceSummary);
        setRecentLeaves(data.data.recentLeaves);
        setPendingReimbursements(data.data.pendingReimbursements);
        setRecentAttendance(data.data.recentAttendance || []);
      } else {
        throw new Error(data.message || "Failed to load dashboard data");
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      Alert.alert(
        "Error",
        (error as Error).message || "Failed to load dashboard data"
      );
    } finally {
      if (isRefreshing) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  const handleCheckInOut = () => {
    setIsCheckedIn(!isCheckedIn);
    const now = new Date();
    setCheckInTime(
      now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  };

  const handleNotification = () => {
    (navigation as any).navigate("NotificationScreen");
  };



  const fetchUnreadNotifications = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const userId = await AsyncStorage.getItem("userId");
      if (!token || !userId) return;

      const response = await fetch(
        `https://employ-trac.onrender.com/notifications/user/${userId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) throw new Error("Failed to fetch notifications");
      const data = await response.json();
      const unreadCount = data.notifications.filter(
        (n: any) => !n.isRead
      ).length;
      setUnreadNotifications(unreadCount);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
    }
  };

  const onRefresh = () => {
    fetchDashboardData(true);
    fetchUnreadNotifications();
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-[#F7F7F7]">
        <ActivityIndicator size="large" color="#2196F3" />
        <Text className="mt-4 text-[#757575]">Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      className="flex-1 bg-[#F7F7F7]"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View
        style={{ backgroundColor: "#7B61FF" }}
        className="pt-12 pb-6 px-4 rounded-b-3xl"
      >
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-white text-2xl font-bold">
              {getGreeting()}!
            </Text>
            <Text className="text-white text-opacity-80">
              {userProfile?.name}
            </Text>
          </View>
          <View className="flex flex-row">
            <TouchableOpacity
              className="bg-opacity-20 p-2 rounded-full relative"
              onPress={handleNotification}
            >
              <Bell size={24} color="white" />
              {unreadNotifications > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile Card */}
        <View className="bg-white rounded-2xl p-4 flex-row items-center shadow-md">
          <Image
            source={{
              uri: userProfile?.profilePicture
                ? `https://employ-trac.onrender.com/${userProfile.profilePicture}`
                : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
            }}
            className="w-16 h-16 rounded-full"
          />
          <View className="ml-4 flex-1">
            <Text className="text-[#212121] font-bold text-lg">
              {userProfile?.name}
            </Text>
            <Text className="text-[#757575]">{userProfile?.position}</Text>
            <Text className="text-[#757575] text-sm">
              {userProfile?.department}
              {/* {userProfile?.employeeId || "ID"} */}
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View className="px-4 mt-6">
        <Text className="text-[#212121] font-bold text-lg mb-4">
          Quick Actions
        </Text>
        <View className="flex-row gap-4">
          <AttendanceCheckIn employeeId={userProfile?._id} />
        </View>
      </View>

      {/* Stats Overview */}
      <View className="px-4 mt-6">
        <Text className="text-[#212121] font-bold text-lg mb-4">
          Attendance Summary
        </Text>
        <View className="bg-white rounded-2xl p-4 shadow-sm">
          <View className="flex-row justify-center mb-4">
            <View className="items-center mx-10">
              <Text className="text-2xl font-bold text-[#2196F3]">
                {attendanceSummary?.present || 0}
              </Text>
              <Text className="text-[#757575] text-sm">Present</Text>
            </View>
            <View className="w-0.5 bg-gray-400 h-15 opacity-20"></View>
            <View className="items-center mx-10">
              <Text className="text-2xl font-bold text-[#03A9F4]">
                {attendanceSummary?.leave}
              </Text>
              <Text className="text-[#757575] text-sm">On Leave</Text>
            </View>
            <View className="w-0.5 bg-gray-400 h-15 opacity-20"></View>
            <View className="items-center mx-10">
              <Text className="text-2xl font-bold text-[#212121]">
                {attendanceSummary?.total}
              </Text>
              <Text className="text-[#757575] text-sm">Total</Text>
            </View>
          </View>

          <View className="h-2 bg-[#E0E0E0] rounded-full overflow-hidden">
            <View
              className="h-full bg-[#2196F3] rounded-full"
              style={{
                width: `${attendanceSummary?.total ? (attendanceSummary.present / attendanceSummary.total) * 100 : 0}%`,
              }}
            />
          </View>
        </View>
      </View>

      {/* Recent Leaves */}
      <View className="px-4 mt-6">
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-[#212121] font-bold text-lg">
            Recent Leaves
          </Text>
          <TouchableOpacity
            onPress={() => (navigation as any).navigate("Leave")}
          >
            <Text className="text-[#2196F3]">View All</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-white rounded-2xl shadow-sm">
          {recentLeaves.map((leave) => (
            <TouchableOpacity
              key={leave.id}
              onPress={() =>
                (navigation as any).navigate("LeaveDetail", {
                  leaveId: leave.id,
                })
              }
            >
              <View
                key={leave.id}
                className="flex-row items-center p-4 border-b border-gray-100 last:border-b-0"
              >
                <View className="bg-[#E3F2FD] p-2 rounded-lg">
                  <FileText size={24} color="#2196F3" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="font-semibold text-[#212121]">
                    {leave.type}
                  </Text>
                  <Text className="text-[#757575] text-sm">{leave.dates}</Text>
                </View>
                <View
                  className={`px-3 py-1 rounded-full ${
                    leave.status === "Approved"
                      ? "bg-green-100"
                      : leave.status === "Pending"
                        ? "bg-yellow-100"
                        : "bg-red-100"
                  }`}
                >
                  {leave.status === "Approved" ? (
                    <View className="flex-row items-center">
                      <CheckCircle size={16} color="#4CAF50" />
                      <Text className="text-green-800 text-sm ml-1">
                        Approved
                      </Text>
                    </View>
                  ) : leave.status === "Pending" ? (
                    <View className="flex-row items-center">
                      <Clock size={16} color="#FF9800" />
                      <Text className="text-yellow-800 text-sm ml-1">
                        Pending
                      </Text>
                    </View>
                  ) : (
                    <View className="flex-row items-center">
                      <XCircle size={16} color="#F44336" />
                      <Text className="text-red-800 text-sm ml-1">
                        Rejected
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recent Reimbursements */}
      <View className="px-4 mt-6">
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-[#212121] font-bold text-lg">
            Recent Reimbursements
          </Text>
          <TouchableOpacity
            onPress={() => (navigation as any).navigate("Reimburse")}
          >
            <Text className="text-[#2196F3]">View All</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-white rounded-2xl shadow-sm">
          {pendingReimbursements.map((reimbursement) => (
            <TouchableOpacity
              key={reimbursement.id}
              onPress={() =>
                (navigation as any).navigate("ReimburseDetail", {
                  reimburseId: reimbursement.id,
                })
              }
            >
              <View
                key={reimbursement.id}
                className="flex-row items-center p-4 border-b border-gray-100 last:border-b-0"
              >
                <View className="bg-[#E3F2FD] p-2 rounded-lg">
                  <Wallet size={24} color="#2196F3" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="font-semibold text-[#212121]">
                    {reimbursement.title}
                  </Text>
                  <Text className="text-[#757575] text-sm">
                    {reimbursement.date}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="font-bold text-[#212121]">
                    {reimbursement.totalAmount}
                  </Text>
                  <View
                    className={`px-2 py-1 rounded-full mt-1 ${
                      reimbursement.status === "Approved"
                        ? "bg-green-100"
                        : "bg-yellow-100"
                    }`}
                  >
                    <Text
                      className={`text-xs ${
                        reimbursement.status === "Approved"
                          ? "text-green-800"
                          : "text-yellow-800"
                      }`}
                    >
                      {reimbursement.status}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recent Attendance */}
      <View className="px-4 mt-6 mb-6">
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-[#212121] font-bold text-lg">
            Recent Attendance
          </Text>
          <TouchableOpacity
            onPress={() => (navigation as any).navigate("AttendanceDetail")}
          >
            <Text className="text-[#2196F3]">View All</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-white rounded-2xl shadow-sm">
          {recentAttendance.map((attendance) => (
            <TouchableOpacity
              key={attendance.id}
              onPress={() =>
                (navigation as any).navigate("AttendanceDetail", {
                  attendanceId: attendance.id,
                })
              }
            >
              <View
                key={attendance.id}
                className="flex-row items-center p-4 border-b border-gray-100 last:border-b-0"
              >
                <View className="bg-[#E3F2FD] p-2 rounded-lg">
                  <Clock size={24} color="#2196F3" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="font-semibold text-[#212121]">
                    {new Date(attendance.date).toDateString()}
                  </Text>
                  <Text className="text-green-500 text-sm font-semibold">
                    Check-in: {attendance.checkInTime}
                  </Text>
                  <Text className="text-red-500 text-sm font-semibold">
                    Check-out: {attendance.checkOutTime}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="font-bold text-[#212121]">
                    {(attendance.totalHours || 0).toFixed(2)}h
                  </Text>
                  <View
                    className={`px-2 py-1 rounded-full mt-1 ${
                      attendance.status === "present"
                        ? "bg-green-100"
                        : attendance.status === "late"
                          ? "bg-yellow-100"
                          : "bg-red-100"
                    }`}
                  >
                    <Text
                      className={`text-xs capitalize ${
                        attendance.status === "present"
                          ? "text-green-800"
                          : attendance.status === "late"
                            ? "text-yellow-800"
                            : "text-red-800"
                      }`}
                    >
                      {attendance.status}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  badge: {
    position: "absolute",
    right: 4,
    top: 1,
    backgroundColor: "red",
    borderRadius: 10,
    minWidth: 12,
    height: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeText: {
    color: "white",
    fontSize: 8,
    fontWeight: "bold",
  },
});

export default EmployeeDashboardScreen;
