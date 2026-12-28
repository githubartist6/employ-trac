import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  FileText,
  CheckCircle,
  Clock,
  XCircle,
  ChevronDown,
  Calendar,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import DateTimePicker from "@react-native-community/datetimepicker";

interface Leave {
  _id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  createdAt: string;
}

interface LeaveHistoryProps {
  employeeId?: string | null;
  activeTab?: string;
}

const LeaveHistory: React.FC<LeaveHistoryProps> = ({
  employeeId,
  activeTab,
}) => {
  const navigation = useNavigation();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fromDate, setFromDate] = useState(
    new Date(new Date().getFullYear(), 0, 1)
  );
  const [toDate, setToDate] = useState(new Date());
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  useEffect(() => {
    if (employeeId) {
      fetchLeaves();
    }
  }, [employeeId]);

  const fetchLeaves = async (isRefreshing = false) => {
    if (!employeeId) return;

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
        return;
      }

      const response = await fetch("https://employ-trac.onrender.com/leave", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch leave history");
      }

      const data = await response.json();
      if (data.success) {
        setLeaves(data.data || []);
      } else {
        throw new Error(data.message || "Failed to load leave history");
      }
    } catch (error) {
      console.error("Error fetching leaves:", error);
      Alert.alert(
        "Error",
        (error as Error).message || "Failed to load leave history"
      );
    } finally {
      if (isRefreshing) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  const onRefresh = () => {
    fetchLeaves(true);
  };

  const onFromDateChange = (event: any, selectedDate?: Date) => {
    setShowFromPicker(false);
    if (selectedDate) {
      setFromDate(selectedDate);
    }
  };

  const onToDateChange = (event: any, selectedDate?: Date) => {
    setShowToPicker(false);
    if (selectedDate) {
      setToDate(selectedDate);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return "#4CAF50";
      case "rejected":
        return "#F44336";
      default:
        return "#FF9800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return <CheckCircle size={16} color="#4CAF50" />;
      case "rejected":
        return <XCircle size={16} color="#F44336" />;
      default:
        return <Clock size={16} color="#FF9800" />;
    }
  };

  const getFilteredLeaves = () => {
    let filtered = leaves;

    // Filter by date range
    filtered = filtered.filter((leave) => {
  const leaveStartDate = new Date(leave.startDate);

  const start = new Date(fromDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(toDate);
  end.setHours(23, 59, 59, 999);

  return leaveStartDate >= start && leaveStartDate <= end;
});

    // Filter by status if activeTab is set
    if (!activeTab) return filtered;
    let statusFilter: string;
    switch (activeTab) {
      case "Review":
        statusFilter = "pending";
        break;
      case "Approved":
        statusFilter = "approved";
        break;
      case "Rejected":
        statusFilter = "rejected";
        break;
      default:
        return filtered;
    }
    return filtered.filter( (leave) => leave.status?.toLowerCase() === statusFilter);
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center py-8">
        <ActivityIndicator size="large" color="#2196F3" />
        <Text className="mt-4 text-[#757575]">Loading leave history...</Text>
      </View>
    );
  }

  const filteredLeaves = getFilteredLeaves();

  return (
    <View className="flex-1">
      <View className="bg-white p-4 mb-2 rounded-2xl shadow-sm">
        <View className="flex-row justify-between">
          <TouchableOpacity
            onPress={() => setShowFromPicker(true)}
            className="flex-row items-center justify-between p-3 bg-gray-50 rounded-lg flex-1 mr-2"
          >
            <Text className="text-[#212121] font-medium">
              From: {formatDate(fromDate.toISOString())}
            </Text>
            <Calendar size={20} color="#757575" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowToPicker(true)}
            className="flex-row items-center justify-between p-3 bg-gray-50 rounded-lg flex-1 ml-2"
          >
            <Text className="text-[#212121] font-medium">
              To: {formatDate(toDate.toISOString())}
            </Text>
            <Calendar size={20} color="#757575" />
          </TouchableOpacity>
        </View>
        {showFromPicker && (
          <DateTimePicker
            value={fromDate}
            mode="date"
            display="default"
            onChange={onFromDateChange}
          />
        )}
        {showToPicker && (
          <DateTimePicker
            value={toDate}
            mode="date"
            display="default"
            onChange={onToDateChange}
          />
        )}
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredLeaves.length === 0 ? (
          <View className="bg-white rounded-2xl p-8 items-center shadow-sm">
            <FileText size={48} color="#CBD5E1" />
            <Text className="text-[#757575] text-center mt-4">
              No leave applications found
            </Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl shadow-sm">
            {filteredLeaves.map((leave) => (
              <TouchableOpacity
                key={leave._id}
                onPress={() =>
                  (navigation as any).navigate("LeaveDetail", {
                    leaveId: leave._id,
                  })
                }
                className="flex-row items-center p-4 border-b border-gray-100 last:border-b-0"
              >
                <View className="bg-[#E3F2FD] p-2 rounded-lg">
                  <FileText size={24} color="#2196F3" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="font-semibold text-[#212121]">
                    {leave.leaveType.replace(/([A-Z])/g, " $1").trim()}
                  </Text>
                  <Text className="text-[#757575] text-sm">
                    {formatDate(leave.startDate)} - {formatDate(leave.endDate)}
                  </Text>
                  <Text className="text-[#757575] text-xs mt-1">
                    {leave.reason}
                  </Text>
                </View>
                <View className="items-end">
                  <View
                    className="px-3 py-1 rounded-full flex-row items-center"
                    style={{
                      backgroundColor: getStatusColor(leave.status) + "20",
                    }}
                  >
                    {getStatusIcon(leave.status)}
                    <Text
                      className="text-sm ml-1 font-medium"
                      style={{ color: getStatusColor(leave.status) }}
                    >
                      {leave.status.charAt(0).toUpperCase() +
                        leave.status.slice(1)}
                    </Text>
                  </View>
                  <Text className="text-[#757575] text-xs mt-1">
                    {formatDate(leave.createdAt)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

export default LeaveHistory;
