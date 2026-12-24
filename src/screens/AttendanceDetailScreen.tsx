import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Minus,
} from "lucide-react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface AttendanceRecord {
  _id: string;
  employee: {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  date: string;
  checkInTime: string;
  checkOutTime: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  totalHours: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

const AttendanceDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, "AttendanceDetail">>();
  const params = route.params as { attendanceId?: string };
  const { attendanceId } = params || {};
  const [attendance, setAttendance] = useState<AttendanceRecord | null>(null);
  const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isListView, setIsListView] = useState(false);

  useEffect(() => {
    if (attendanceId) {
      fetchAttendanceDetail();
    } else {
      fetchAttendanceList();
    }
  }, [attendanceId]);

  const fetchAttendanceDetail = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "Authentication token not found. Please log in again."
        );
        return;
      }

      const res = await fetch(
        `https://employ-trac.onrender.com/attendance/${attendanceId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }
      const body = await res.json();
      if (body && body.success && body.data) {
        setAttendance(body.data);
      } else {
        throw new Error("Invalid response data");
      }
    } catch (error) {
      console.error("Error fetching attendance detail:", error);
      Alert.alert("Error", "Failed to fetch attendance details");
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceList = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "Authentication token not found. Please log in again."
        );
        return;
      }

      const res = await fetch(`https://employ-trac.onrender.com/attendance`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }
      const body = await res.json();
      if (body && body.success && body.data) {
        setAttendanceList(body.data);
        setIsListView(true);
      } else {
        throw new Error("Invalid response data");
      }
    } catch (error) {
      console.error("Error fetching attendance list:", error);
      Alert.alert("Error", "Failed to fetch attendance records");
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "present":
        return <CheckCircle size={24} color="#10B981" />;
      case "absent":
        return <XCircle size={24} color="#EF4444" />;
      case "late":
        return <AlertTriangle size={24} color="#F59E0B" />;
      case "half-day":
        return <Minus size={24} color="#8B5CF6" />;
      default:
        return <Clock size={24} color="#6B7280" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "present":
        return "#10B981";
      case "absent":
        return "#EF4444";
      case "late":
        return "#F59E0B";
      case "half-day":
        return "#8B5CF6";
      default:
        return "#6B7280";
    }
  };

  const formatTime = (timeString: string) => {
    if (!timeString || timeString === "") return "N/A";
    if (typeof timeString === "string" && timeString.includes(":")) {
      const [hours, minutes] = timeString.split(":").map(Number);
      if (!isNaN(hours) && !isNaN(minutes)) {
        const date = new Date();
        date.setHours(hours, minutes, 0, 0);
        return date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    }
    const date = new Date(timeString);
    if (isNaN(date.getTime())) return "N/A";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 justify-center items-center">
        <ActivityIndicator size="large" color="#2196F3" />
        <Text className="text-gray-500 mt-4">
          {isListView
            ? "Loading attendance records..."
            : "Loading attendance details..."}
        </Text>
      </View>
    );
  }

  if (isListView) {
    return (
      <ScrollView className="flex-1 bg-gray-50">
        {/* Header */}
        <View className="bg-white pt-12 pb-4 px-4 shadow-sm">
          <View className="flex-row items-center mb-4">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="mr-3"
            >
              <ArrowLeft size={24} color="#2196F3" />
            </TouchableOpacity>
            <Text className="text-2xl font-bold text-gray-800">
              All Attendance Records
            </Text>
          </View>
        </View>

        <View className="px-4 py-4">
          {attendanceList.length === 0 ? (
            <View className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100">
              <Text className="text-gray-500 text-center">
                No attendance records found
              </Text>
            </View>
          ) : (
            attendanceList.map((attendance) => (
              <View
                key={attendance._id}
                className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100"
              >
                <View className="flex-row items-center mb-4">
                  <Image
                    source={{
                      uri: attendance.employee.profilePicture
                        ? `https://employ-trac.onrender.com/${attendance.employee.profilePicture}`
                        : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
                    }}
                    className="w-12 h-12 rounded-full mr-4"
                  />
                  <View className="flex-1">
                    <Text className="font-semibold text-gray-900 text-lg">
                      {attendance.employee.name}
                    </Text>
                    <Text className="text-gray-500 text-sm">
                      {attendance.employee.email}
                    </Text>
                  </View>
                  <View className="flex-row items-center">
                    {getStatusIcon(attendance.status)}
                    <Text
                      className="ml-2 text-sm font-semibold"
                      style={{ color: getStatusColor(attendance.status) }}
                    >
                      {attendance.status.charAt(0).toUpperCase() +
                        attendance.status.slice(1)}
                    </Text>
                  </View>
                </View>

                <View className="mb-4">
                  <View className="flex-row items-center mb-2">
                    <Calendar size={18} color="#2196F3" />
                    <Text className="text-gray-700 font-semibold text-md ml-2">
                      Date: {new Date(attendance.date).toDateString()}
                    </Text>
                  </View>

                  <View className="flex-row items-center mb-2">
                    <Clock size={18} color="#2196F3" />
                    <Text className="text-gray-700 text-sm ml-2 font-semibold">
                      Check-in: {formatTime(attendance.checkInTime)}
                    </Text>
                  </View>

                  <View className="flex-row items-center mb-2">
                    <Clock size={18} color="#2196F3" />
                    <Text className="text-gray-700 text-sm ml-2 font-semibold">
                      Check-out: {formatTime(attendance.checkOutTime)}
                    </Text>
                  </View>

                  {attendance.totalHours && (
                    <View className="flex-row items-center mb-2">
                      <Clock size={18} color="#2196F3" />
                      <Text className="text-gray-700 text-sm ml-2 font-semibold">
                        Total Hours: {attendance.totalHours.toFixed(2)}h
                      </Text>
                    </View>
                  )}

                  {attendance.location?.address && (
                    <View className="flex-row items-start mb-2">
                      <MapPin size={18} color="#2196F3" />
                      <Text className="text-gray-700 text-sm ml-2 flex-1 font-semibold">
                        Location: {attendance.location.address}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    );
  }

  if (!attendance) {
    return (
      <View className="flex-1 bg-gray-50 justify-center items-center">
        <Text className="text-gray-500">Attendance record not found</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white pt-12 pb-4 px-4 shadow-sm">
        <View className="flex-row items-center mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-3"
          >
            <ArrowLeft size={24} color="#2196F3" />
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-800">
            Attendance Details
          </Text>
        </View>
      </View>

      <View className="px-4 py-4">
        {/* Employee Info */}
        <View className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100">
          <View className="flex-row items-center mb-4">
            <Image
              source={{
                uri: attendance.employee.profilePicture
                  ? `https://employ-trac.onrender.com/${attendance.employee.profilePicture}`
                  : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
              }}
              className="w-16 h-16 rounded-full mr-4"
            />
            <View>
              <Text className="font-semibold text-gray-900 text-xl">
                {attendance.employee.name}
              </Text>
              <Text className="text-gray-500 text-sm">
                {attendance.employee.email}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center">
            {getStatusIcon(attendance.status)}
            <Text
              className="ml-2 text-lg font-semibold"
              style={{ color: getStatusColor(attendance.status) }}
            >
              {attendance.status.charAt(0).toUpperCase() +
                attendance.status.slice(1)}
            </Text>
          </View>
        </View>

        {/* Attendance Details */}
        <View className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100">
          <Text className="text-xl font-bold text-gray-800 mb-4">
            Attendance Information
          </Text>

          <View className="mb-4">
            <View className="flex-row items-center mb-2">
              <Calendar size={20} color="#2196F3" />
              <Text className="text-gray-700 font-semibold text-base ml-2">
                Date: {new Date(attendance.date).toDateString()}
              </Text>
            </View>

            <View className="flex-row items-center mb-2">
              <Clock size={20} color="#2196F3" />
              <Text className="text-gray-700 text-base ml-2">
                Check-in: {formatTime(attendance.checkInTime)}
              </Text>
            </View>

            <View className="flex-row items-center mb-2">
              <Clock size={20} color="#2196F3" />
              <Text className="text-gray-700 text-base ml-2">
                Check-out: {formatTime(attendance.checkOutTime)}
              </Text>
            </View>

            {attendance.totalHours && (
              <View className="flex-row items-center mb-2">
                <Clock size={20} color="#2196F3" />
                <Text className="text-gray-700 text-base ml-2">
                  Total Hours: {attendance.totalHours.toFixed(2)}h
                </Text>
              </View>
            )}

            {attendance.location?.address && (
              <View className="flex-row items-start mb-2">
                <MapPin size={20} color="#2196F3" />
                <Text className="text-gray-700 text-base ml-2 flex-1">
                  Location: {attendance.location.address}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

export default AttendanceDetailScreen;
