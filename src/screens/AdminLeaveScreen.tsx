
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  RefreshControl,
  TextInput,
  ActivityIndicator,
  Modal,
} from "react-native";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Search,
} from "lucide-react-native";
import { useNavigation, NavigationProp } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";

const API_URL = "https://employ-trac.onrender.com";

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60";

interface LeaveRequest {
  _id: string;
  employee: {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

const AdminLeaveScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [processingId, setProcessingId] = useState<string | null>(null);

  const [successModal, setSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const [errorMessage, setErrorMessage] = useState("");

  // SUCCESS POPUP
  const showSuccessPopup = (message: string) => {
    setSuccessMessage(message);
    setSuccessModal(true);

    setTimeout(() => {
      setSuccessModal(false);
    }, 1800);
  };

  // FETCH ALL LEAVES
  const fetchAllLeaveRequests = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setLoading(true);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Authentication token not found. Please login again.");
      }

      const res = await fetch(`${API_URL}/admin/all-leaves`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const responseText = await res.text();

      let body: any = {};

      try {
        body = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error("Invalid response received from server.");
      }

      if (!res.ok) {
        throw new Error(body.message || `Server error (${res.status})`);
      }

      if (body.success && Array.isArray(body.data)) {
        setLeaveRequests(body.data);
      } else {
        throw new Error(body.message || "Failed to fetch leave requests.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to fetch leave requests.");

      if (showLoader) {
        Alert.alert(
          "Error",
          err.message || "Failed to fetch leave requests."
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAllLeaveRequests(true);
  }, [fetchAllLeaveRequests]);

  // FILTER LEAVES
  const filteredRequests = leaveRequests.filter((request) => {
    const status = String(request.status || "").toLowerCase();

    const matchesStatus =
      activeFilter === "all" || status === activeFilter;

    const employeeName = request.employee?.name || "";
    const leaveType = request.leaveType || "";

    const query = searchQuery.trim().toLowerCase();

    const matchesSearch =
      !query ||
      employeeName.toLowerCase().includes(query) ||
      leaveType.toLowerCase().includes(query) ||
      (request.employee?.email || "").toLowerCase().includes(query);

    return matchesStatus && matchesSearch;
  });

  // REFRESH
  const onRefresh = () => {
    setRefreshing(true);
    fetchAllLeaveRequests();
  };

  // APPROVE LEAVE
  const handleApprove = async (leaveId: string) => {
    if (processingId) return;

    try {
      setProcessingId(leaveId);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again. Authentication token not found.");
      }

      const res = await fetch(
        `${API_URL}/leave/${leaveId}/approve`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const responseText = await res.text();

      let body: any = {};

      try {
        body = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error("Invalid response received from server.");
      }

      if (!res.ok || !body.success) {
        throw new Error(
          body.message || body.error || `Approval failed (${res.status})`
        );
      }

      showSuccessPopup("Leave request approved successfully!");

      await fetchAllLeaveRequests();
    } catch (err: any) {
      Alert.alert(
        "Approval Failed",
        err.message || "Unable to approve leave request."
      );
    } finally {
      setProcessingId(null);
    }
  };

  // REJECT LEAVE
  const handleReject = async (leaveId: string) => {
    if (processingId) return;

    try {
      setProcessingId(leaveId);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again. Authentication token not found.");
      }

      const res = await fetch(
        `${API_URL}/leave/${leaveId}/reject`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const responseText = await res.text();

      let body: any = {};

      try {
        body = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error("Invalid response received from server.");
      }

      if (!res.ok || !body.success) {
        throw new Error(
          body.message || body.error || `Rejection failed (${res.status})`
        );
      }

      showSuccessPopup("Leave request rejected successfully!");

      await fetchAllLeaveRequests();
    } catch (err: any) {
      Alert.alert(
        "Rejection Failed",
        err.message || "Unable to reject leave request."
      );
    } finally {
      setProcessingId(null);
    }
  };

  // STATUS ICON
  const getStatusIcon = (status: string) => {
    switch (String(status || "").toLowerCase()) {
      case "approved":
        return <CheckCircle size={16} color="#10B981" />;

      case "rejected":
        return <XCircle size={16} color="#EF4444" />;

      default:
        return <Clock size={16} color="#F59E0B" />;
    }
  };

  // STATUS COLOR
  const getStatusColor = (status: string) => {
    switch (String(status || "").toLowerCase()) {
      case "approved":
        return "#10B981";

      case "rejected":
        return "#EF4444";

      default:
        return "#F59E0B";
    }
  };

  // LEAVE DAYS
  const calculateLeaveDays = (startDate: string, endDate: string) => {
    if (!startDate || !endDate) return 0;

    const start = new Date(startDate);
    const end = new Date(endDate);

    const startUTC = Date.UTC(
      start.getUTCFullYear(),
      start.getUTCMonth(),
      start.getUTCDate()
    );

    const endUTC = Date.UTC(
      end.getUTCFullYear(),
      end.getUTCMonth(),
      end.getUTCDate()
    );

    return Math.max(
      0,
      Math.round((endUTC - startUTC) / 86400000) + 1
    );
  };

  // DATE FORMAT
  const formatDate = (date: string) => {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  };

  // LEAVE ITEM
  const renderLeaveItem = ({ item }: { item: LeaveRequest }) => {
    const status = String(item.status || "pending").toLowerCase();
    const isPending = status === "pending";
    const isProcessing = processingId === item._id;

    const employee = item.employee || ({} as LeaveRequest["employee"]);

    const profilePicture = employee.profilePicture
      ? employee.profilePicture.startsWith("http")
        ? employee.profilePicture
        : `${API_URL}/${employee.profilePicture.replace(/^\/+/, "")}`
      : DEFAULT_AVATAR;

    return (
      <View className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100">
        {/* EMPLOYEE DETAILS */}
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center flex-1 mr-2">
            <Image
              source={{ uri: profilePicture }}
              className="w-12 h-12 rounded-full bg-gray-100"
            />

            <View className="ml-3 flex-1">
              <Text
                className="font-semibold text-gray-900 text-lg"
                numberOfLines={1}
              >
                {employee.name || "Employee"}
              </Text>

              <Text
                className="text-gray-500 text-sm"
                numberOfLines={1}
              >
                {employee.email || "—"}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center">
            {getStatusIcon(status)}

            <Text
              className="ml-1 text-sm font-semibold"
              style={{ color: getStatusColor(status) }}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Text>
          </View>
        </View>

        {/* LEAVE DETAILS */}
        <View className="mb-4">
          <Text className="text-gray-700 font-semibold text-base">
            {(item.leaveType || "Leave")
              .replace(/([A-Z])/g, " $1")
              .trim()}{" "}
            • {calculateLeaveDays(item.startDate, item.endDate)} days
          </Text>

          <View className="flex-row items-center mt-2">
            <Calendar size={15} color="#6B7280" />

            <Text className="text-gray-500 text-sm ml-2">
              {formatDate(item.startDate)} - {formatDate(item.endDate)}
            </Text>
          </View>

          <Text className="text-gray-500 text-sm mt-3">
            {item.reason || "No reason provided"}
          </Text>
        </View>

        {/* ACTION BUTTONS */}
        <View className="flex-row justify-between items-center">
          <TouchableOpacity
            className="flex-1 mr-2 border border-blue-100 bg-blue-50 px-4 py-3 rounded-2xl"
            activeOpacity={0.7}
            disabled={!!processingId}
            onPress={() =>
              navigation.navigate("LeaveDetail", {
                leaveId: item._id,
              })
            }
          >
            <Text className="text-blue-600 text-center font-semibold">
              View Details
            </Text>
          </TouchableOpacity>

          {isPending && (
            <View className="flex-row">
              <TouchableOpacity
                className="bg-green-50 px-4 py-3 rounded-2xl mr-2 border border-green-100"
                activeOpacity={0.7}
                disabled={!!processingId}
                onPress={() => handleApprove(item._id)}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="#059669" />
                ) : (
                  <Text className="text-green-600 font-semibold">
                    Approve
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                className="bg-red-50 px-4 py-3 rounded-2xl border border-red-100"
                activeOpacity={0.7}
                disabled={!!processingId}
                onPress={() => handleReject(item._id)}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="#DC2626" />
                ) : (
                  <Text className="text-red-600 font-semibold">
                    Reject
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  const filterButtons = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
  ];

  return (
    <View className="flex-1 bg-gray-50">
      {/* SUCCESS MODAL */}
      <Modal
        visible={successModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSuccessModal(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/40 px-8">
          <View className="w-full items-center rounded-3xl bg-white px-6 py-8">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-blue-50">
              <CheckCircle size={38} color="#0056B3" />
            </View>

            <Text className="text-xl font-extrabold text-gray-900">
              Success!
            </Text>

            <Text className="mt-2 text-center text-sm text-gray-500">
              {successMessage}
            </Text>

            <ActivityIndicator
              size="small"
              color="#0056B3"
              style={{ marginTop: 20 }}
            />
          </View>
        </View>
      </Modal>

      {/* HEADER */}
      <View className="bg-white pt-12 pb-4 px-4 shadow-sm">
        <View className="flex-row items-center mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-3"
          >
            <ArrowLeft size={24} color="#2196F3" />
          </TouchableOpacity>

          <Text className="text-2xl font-bold text-gray-800">
            Leave Requests
          </Text>
        </View>

        {/* SEARCH */}
        <View className="relative mb-4">
          <TextInput
            className="bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-gray-700 text-base"
            placeholder="Search by employee or leave type..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          <View className="absolute left-4 top-3.5">
            <Search size={20} color="#9CA3AF" />
          </View>
        </View>

        {/* FILTERS */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-2"
        >
          <View className="flex-row">
            {filterButtons.map((filter) => (
              <TouchableOpacity
                key={filter.key}
                className={`mr-2 px-4 py-2 rounded-full ${
                  activeFilter === filter.key
                    ? "bg-blue-500"
                    : "bg-gray-200"
                }`}
                onPress={() => setActiveFilter(filter.key)}
              >
                <Text
                  className={`${
                    activeFilter === filter.key
                      ? "text-white"
                      : "text-gray-700"
                  }`}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* LEAVE LIST */}
      <FlatList
        data={filteredRequests}
        renderItem={renderLeaveItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 30,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
        ListEmptyComponent={
          <View className="flex-1 justify-center items-center py-12">
            {loading ? (
              <>
                <ActivityIndicator size="large" color="#0056B3" />
                <Text className="text-gray-500 mt-3">
                  Loading leave requests...
                </Text>
              </>
            ) : (
              <Text className="text-gray-500">
                {errorMessage || "No leave requests found"}
              </Text>
            )}
          </View>
        }
      />
    </View>
  );
};

export default AdminLeaveScreen;
