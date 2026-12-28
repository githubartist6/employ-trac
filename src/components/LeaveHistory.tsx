
import React, { useState, useEffect, useCallback, useRef } from "react";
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
  Calendar,
} from "lucide-react-native";
import {
  useNavigation,
  useFocusEffect,
} from "@react-navigation/native";
import DateTimePicker from "@react-native-community/datetimepicker";

interface Leave {
  _id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  createdAt: string;
}

interface LeaveHistoryProps {
  employeeId?: string | null;
  activeTab?: string;
  refresh?: boolean;
}

const LeaveHistory: React.FC<LeaveHistoryProps> = ({
  employeeId,
  activeTab,
  refresh,
}) => {
  const navigation = useNavigation();

  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [fromDate, setFromDate] = useState(
    new Date(new Date().getFullYear(), 0, 1)
  );

  // Current year ke end tak future leaves bhi filter ho sakengi.
  const [toDate, setToDate] = useState(
    new Date(new Date().getFullYear() +1, 11, 31)
  );

  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  const requestRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchLeaves = useCallback(
    async (isRefreshing = false) => {
      if (requestRef.current) return;

      requestRef.current = true;

      try {
        if (isRefreshing) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const token = await AsyncStorage.getItem("token");

        if (!token) {
          throw new Error("Session expired. Please login again.");
        }


        const response = await fetch(
          "https://employ-trac.onrender.com/leave",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();


        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch leave history"
          );
        }

        const leaveData = Array.isArray(data.data)
          ? data.data
          : Array.isArray(data.leaves)
          ? data.leaves
          : [];

        if (isMountedRef.current) {
          setLeaves(leaveData);
        }
      } catch (error) {
        console.error("Error fetching leaves:", error);

        if (isMountedRef.current) {
          Alert.alert(
            "Error",
            (error as Error).message || "Failed to load leave history"
          );
        }
      } finally {
        requestRef.current = false;

        if (isMountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [employeeId]
  );

  // Initial fetch and refresh prop change
  useEffect(() => {
    fetchLeaves(false);
  }, [fetchLeaves, refresh]);

  // Fetch again whenever screen becomes active
  useFocusEffect(
    useCallback(() => {
      fetchLeaves(false);
    }, [fetchLeaves])
  );

  const onRefresh = useCallback(() => {
    fetchLeaves(true);
  }, [fetchLeaves]);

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

    if (isNaN(date.getTime())) {
      return "N/A";
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const normalizeStatus = (status?: string) => {
    const value = (status || "pending").toLowerCase().trim();

    if (value === "approved") return "approved";
    if (value === "rejected") return "rejected";

    return "pending";
  };

  const getStatusColor = (status: string) => {
    switch (normalizeStatus(status)) {
      case "approved":
        return "#4CAF50";
      case "rejected":
        return "#F44336";
      default:
        return "#FF9800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (normalizeStatus(status)) {
      case "approved":
        return <CheckCircle size={16} color="#4CAF50" />;
      case "rejected":
        return <XCircle size={16} color="#F44336" />;
      default:
        return <Clock size={16} color="#FF9800" />;
    }
  };

  const getFilteredLeaves = () => {
    let filtered = [...leaves];

    // Date range filtering: overlapping leave dates are included.
    const start = new Date(fromDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(toDate);
    end.setHours(23, 59, 59, 999);

    filtered = filtered.filter((leave) => {
      const leaveStart = new Date(leave.startDate);
      const leaveEnd = new Date(leave.endDate);

      return (
        !isNaN(leaveStart.getTime()) &&
        !isNaN(leaveEnd.getTime()) &&
        leaveStart <= end &&
        leaveEnd >= start
      );
    });

    // Status filtering
    let statusFilter = "";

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

    return filtered.filter(
      (leave) => normalizeStatus(leave.status) === statusFilter
    );
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center py-8">
        <ActivityIndicator size="large" color="#2196F3" />
        <Text className="mt-4 text-[#757575]">
          Loading leave history...
        </Text>
      </View>
    );
  }

  const filteredLeaves = getFilteredLeaves();

  return (
    <View className="flex-1">
      {/* Date Filter */}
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
            maximumDate={toDate}
            onChange={onFromDateChange}
          />
        )}

        {showToPicker && (
          <DateTimePicker
            value={toDate}
            mode="date"
            display="default"
            minimumDate={fromDate}
            onChange={onToDateChange}
          />
        )}
      </View>

      {/* Leave List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
      >
        {filteredLeaves.length === 0 ? (
          <View className="bg-white rounded-2xl p-8 items-center shadow-sm">
            <FileText size={48} color="#CBD5E1" />

            <Text className="text-[#757575] text-center mt-4">
              No leave applications found
            </Text>

            <Text className="text-gray-400 text-xs text-center mt-2">
              Try changing the date range or selecting another status.
            </Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl shadow-sm">
            {filteredLeaves.map((leave) => {
              const status = normalizeStatus(leave.status);

              return (
                <TouchableOpacity
                  key={leave._id}
                  onPress={() =>
                    (navigation as any).navigate("LeaveDetail", {
                      leaveId: leave._id,
                    })
                  }
                  className="flex-row items-center p-4 border-b border-gray-100"
                >
                  <View className="bg-[#E3F2FD] p-2 rounded-lg">
                    <FileText size={24} color="#2196F3" />
                  </View>

                  <View className="ml-4 flex-1">
                    <Text className="font-semibold text-[#212121]">
                      {(leave.leaveType || "Leave")
                        .replace(/([A-Z])/g, " $1")
                        .trim()}
                    </Text>

                    <Text className="text-[#757575] text-sm">
                      {formatDate(leave.startDate)} -{" "}
                      {formatDate(leave.endDate)}
                    </Text>

                    <Text
                      className="text-[#757575] text-xs mt-1"
                      numberOfLines={2}
                    >
                      {leave.reason || "No reason provided"}
                    </Text>
                  </View>

                  <View className="items-end">
                    <View
                      className="px-3 py-1 rounded-full flex-row items-center"
                      style={{
                        backgroundColor: getStatusColor(status) + "20",
                      }}
                    >
                      {getStatusIcon(status)}

                      <Text
                        className="text-sm ml-1 font-medium"
                        style={{
                          color: getStatusColor(status),
                        }}
                      >
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </Text>
                    </View>

                    <Text className="text-[#757575] text-xs mt-1">
                      {formatDate(leave.createdAt)}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

export default LeaveHistory;
