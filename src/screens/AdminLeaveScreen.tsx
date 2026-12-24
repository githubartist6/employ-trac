import React, { useState, useEffect } from "react";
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
} from "react-native";
import {
  ArrowLeft,
  Calendar,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  Search,
} from "lucide-react-native";
import { useNavigation, NavigationProp } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";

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
  const [filteredRequests, setFilteredRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchAllLeaveRequests = async () => {
    try {
      const res = await fetch(`https://employ-trac.onrender.com/admin/all-leaves`);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success && body.data) {
        setLeaveRequests(body.data);
        setFilteredRequests(body.data);
      } else {
        Alert.alert("Error", "Failed to fetch leave requests");
      }
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to fetch leave requests");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllLeaveRequests();
  }, []);

  useEffect(() => {
    let filtered = leaveRequests;

    // Filter by status
    if (activeFilter !== "all") {
      filtered = filtered.filter((request) => request.status === activeFilter);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(
        (request) =>
          request.employee.name
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          request.leaveType.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredRequests(filtered);
  }, [leaveRequests, activeFilter, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAllLeaveRequests();
  };

  const handleApprove = async (leaveId: string) => {
    try {
      const res = await fetch(
        `https://employ-trac.onrender.com/leave/${leaveId}/approve`,
        {
          method: "PUT",
        }
      );
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success) {
        Alert.alert("Success", "Leave request approved");
        fetchAllLeaveRequests();
      } else {
        Alert.alert("Error", "Failed to approve leave request");
      }
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to approve leave request");
    }
  };

  const handleReject = async (leaveId: string) => {
    try {
      const res = await fetch(
        `https://employ-trac.onrender.com/leave/${leaveId}/reject`,
        {
          method: "PUT",
        }
      );
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success) {
        Alert.alert("Success", "Leave request rejected");
        fetchAllLeaveRequests();
      } else {
        Alert.alert("Error", "Failed to reject leave request");
      }
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to reject leave request");
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle size={16} color="#10B981" />;
      case "rejected":
        return <XCircle size={16} color="#EF4444" />;
      default:
        return <Clock size={16} color="#F59E0B" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "#10B981";
      case "rejected":
        return "#EF4444";
      default:
        return "#F59E0B";
    }
  };

  const calculateLeaveDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  const renderLeaveItem = ({ item }: { item: LeaveRequest }) => (
    <View className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100">
      <View className="flex-row items-center justify-between mb-4">
        <View className="flex-row items-center">
          <Image
            source={{
              uri: item.employee.profilePicture
                ? `https://employ-trac.onrender.com${item.employee.profilePicture}`
                : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
            }}
            className="w-12 h-12 rounded-full"
          />
          <View className="ml-3">
            <Text className="font-semibold text-gray-900 text-lg">
              {item.employee.name}
            </Text>
            <Text className="text-gray-500 text-sm">{item.employee.email}</Text>
          </View>
        </View>
        <View className="flex-row items-center">
          {getStatusIcon(item.status)}
          <Text
            className="ml-1 text-sm font-semibold"
            style={{ color: getStatusColor(item.status) }}
          >
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
      </View>

      <View className="mb-4">
        <Text className="text-gray-700 font-semibold text-base">
          {item.leaveType.replace(/([A-Z])/g, " $1").trim()} •{" "}
          {calculateLeaveDays(item.startDate, item.endDate)} days
        </Text>
        <Text className="text-gray-500 text-sm mt-1">
          <Calendar size={14} color="#6B7280" className="mr-1" />{" "}
          {new Date(item.startDate).toDateString()} -{" "}
          {new Date(item.endDate).toDateString()}
        </Text>
        <Text className="text-gray-500 text-sm mt-2">{item.reason}</Text>
      </View>

      <View className="flex-row justify-between items-center">
        <TouchableOpacity
          className="flex-1 mr-2 border border-blue-100 bg-blue-50 px-4 py-3 rounded-2xl"
          onPress={() =>
            navigation.navigate("LeaveDetail", { leaveId: item._id })
          }
        >
          <Text className="text-blue-600 text-center font-semibold">
            View Details
          </Text>
        </TouchableOpacity>

        {item.status === "pending" && (
          <View className="flex-row">
            <TouchableOpacity
              className="bg-green-50 px-4 py-3 rounded-2xl mr-2 border border-green-100"
              onPress={() => handleApprove(item._id)}
            >
              <Text className="text-green-600 font-semibold">Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="bg-red-50 px-4 py-3 rounded-2xl border border-red-100"
              onPress={() => handleReject(item._id)}
            >
              <Text className="text-red-600 font-semibold">Reject</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );

  const filterButtons = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
  ];

  return (
    <View className="flex-1 bg-gray-50">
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
            Leave Requests
          </Text>
        </View>

        {/* Search Bar */}
        <View className="relative mb-4">
          <TextInput
            className="bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-gray-700 text-base"
            placeholder="Search by employee or leave type..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <View className="absolute left-4 top-3.5">
            <Search size={20} color="#9CA3AF" />
          </View>
        </View>

        {/* Filters */}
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
                  activeFilter === filter.key ? "bg-blue-500" : "bg-gray-200"
                }`}
                onPress={() => setActiveFilter(filter.key)}
              >
                <Text
                  className={`${
                    activeFilter === filter.key ? "text-white" : "text-gray-700"
                  }`}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      <ScrollView
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading ? (
          <View className="flex-1 justify-center items-center py-10">
            <Text className="text-gray-500">Loading leave requests...</Text>
          </View>
        ) : filteredRequests.length === 0 ? (
          <View className="flex-1 justify-center items-center py-10">
            <Text className="text-gray-500">No leave requests found</Text>
          </View>
        ) : (
          <FlatList
            data={filteredRequests}
            renderItem={renderLeaveItem}
            keyExtractor={(item) => item._id}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
          />
        )}
      </ScrollView>
    </View>
  );
};

export default AdminLeaveScreen;
